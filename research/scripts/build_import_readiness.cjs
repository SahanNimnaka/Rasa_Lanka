#!/usr/bin/env node
// RasaLanka 2.0 — recipe import-readiness and reconciliation (read-only on all inputs).
//
// Usage:
//   node research/scripts/build_import_readiness.cjs <extracted-authoritative-xlsx-dir> <output-dir>
//
// <extracted-authoritative-xlsx-dir> is an unzipped COPY of
//   data/recipes/source-copies/Sri_Lankan_Recipes_Master_Final.xlsx
// (SHA-256 8c563c75…d6ff4). Historical sources are the existing JSON exports in
// research/datasets/workbook-exports. No workbook is modified, no value is converted, no
// quantity is parsed or invented, and nothing is written to any database.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { readSheet } = require('./lib/xlsx_sheet_reader.cjs')

const REPO = path.resolve(__dirname, '..', '..')
const [, , AUTH_DIR, OUT_DIR] = process.argv
if (!AUTH_DIR || !OUT_DIR) {
  console.error('usage: build_import_readiness.cjs <extracted-xlsx-dir> <output-dir>')
  process.exit(2)
}
const EXPORTS = path.join(REPO, 'research', 'datasets', 'workbook-exports')
const REPORTS = path.join(REPO, 'data', 'recipes', 'reports')
const AUTH_WORKBOOK = 'Sri_Lankan_Recipes_Master_Final.xlsx (source-copies, SHA-256 8c563c75…d6ff4)'

// ---------------------------------------------------------------- helpers

function readExport(file) {
  const j = JSON.parse(fs.readFileSync(path.join(EXPORTS, file), 'utf8').replace(/^﻿/, ''))
  const [header, ...rows] = j.data
  return {
    workbook: j.workbookFile,
    sheet: j.sheet,
    rows: rows.map((cells, i) => ({
      rowNumber: (j.firstRow ?? 1) + 1 + i,
      values: Object.fromEntries(header.map((h, k) => [h, cells[k] === null || cells[k] === undefined ? '' : String(cells[k])])),
    })),
  }
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  text = text.replace(/^﻿/, '')
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ } else if (c === '"') quoted = false
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field); rows.push(row); row = []; field = ''
    } else field += c
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  const [header, ...body] = rows.filter((r) => r.length > 1 || r[0] !== '')
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

function csvCell(v) {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
function writeCsv(file, columns, records) {
  const lines = [columns.join(',')]
  for (const r of records) lines.push(columns.map((c) => csvCell(r[c])).join(','))
  fs.writeFileSync(file, '﻿' + lines.join('\r\n') + '\r\n', 'utf8')
}

const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[–—-]/g, '-').replace(/\s+/g, ' ').trim()

// Approved customer taxonomy (six categories). Jack/Polos -> Jackfruit, Dhal -> Parippu.
// Anything else is outside the approved six and is never auto-mapped.
function canonicalCategory(label) {
  // Qualifiers such as 'Jackfruit (incl. Polos)' are ignored for matching but kept in the note.
  const l = norm(label).replace(/\s*\(.*\)\s*$/, '')
  if (!l) return { category: '', note: 'No category label in source' }
  if (/^(brinjal|wambatu|eggplant|aubergine)$/.test(l)) return { category: 'Brinjal', note: '' }
  if (/^chicken$/.test(l)) return { category: 'Chicken', note: '' }
  if (/^(jackfruit|jack|polos|kos)$/.test(l)) return { category: 'Jackfruit', note: norm(label) === 'jackfruit' ? '' : `Source label "${label}" mapped to Jackfruit (approved rule)` }
  if (/^(parippu|dhal|dal|lentil|lentils)$/.test(l)) return { category: 'Parippu', note: l === 'parippu' ? '' : `Source label "${label}" mapped to Parippu (approved rule)` }
  if (/^(potato|ala)$/.test(l)) return { category: 'Potato', note: '' }
  if (/^(pumpkin|wattakka)$/.test(l)) return { category: 'Pumpkin', note: '' }
  return { category: 'OUT_OF_TAXONOMY', note: `Source label "${label}" is not one of the six approved categories` }
}

// Describes the stored quantity text only; it never converts or fills a value.
function quantityPattern(qty) {
  const q = String(qty ?? '').trim()
  if (!q) return 'blank'
  if (/to taste|as needed|as required|optional|pinch|handful|few|some|little|dash|sprig/i.test(q)) return 'qualitative_text'
  if (/\d\s*(?:-|–|—|to|or)\s*\d/i.test(q)) return 'range_text'
  if (/^\d+(?:[.,]\d+)?$/.test(q)) return 'numeric_only'
  if (/^\d+\s+\d+\/\d+$|^\d+\/\d+$/.test(q)) return 'fraction_text'
  if (/\d/.test(q)) return 'number_with_words'
  return 'text_without_number'
}

// ---------------------------------------------------------------- sources

const authoritative = readSheet(AUTH_DIR, 'All_Recipes_ML_Dataset')
const removed = readSheet(AUTH_DIR, 'Removed_Recipes')
// The sheet ends with a free-text 'Note' row; only recipe-ID rows are removed recipes.
const removedById = new Map(removed.rows.filter((r) => /^[A-Z]{3}-\d{3}$/.test(r.values.Recipe_ID)).map((r) => [r.values.Recipe_ID, r.values]))

const inventory = parseCsv(fs.readFileSync(path.join(REPORTS, 'APPROVED_RECIPE_INVENTORY.csv'), 'utf8'))
const inventoryById = new Map(inventory.map((r) => [r.recipe_id, r]))

const CATEGORY_EXPORTS = [
  'Brinjal__Brinjal_ML_Dataset.json',
  'Chicken__Chicken_ML_Dataset.json',
  'Fish__Fish_ML_Dataset.json',
  'Jackfruit__Jackfruit_ML_Dataset.json',
  'Parippu__Parippu_ML_Dataset.json',
  'Polos__Polos_ML_Dataset.json',
  'Potato__Potato_ML_Dataset.json',
  'Pumpkin__Pumpkin_ML_Dataset.json',
]
const categorySets = CATEGORY_EXPORTS.map((f) => ({ key: f.split('__')[0], ...readExport(f) }))
const allIngredients = readExport('AllIngredients__All_Recipes_ML_Dataset.json')
const masterRecipes = readExport('Master__Recipes.json')
const masterIngredients = readExport('Master__Recipe_Ingredients.json')
const masterSources = readExport('Master__Recipe_Sources.json')
const masterIssues = readExport('Master__Issues_Log.json')

// PumpkinXML__* duplicates the Pumpkin workbook export; record whether it is identical.
const pumpkinXml = readExport('PumpkinXML__Pumpkin_ML_Dataset.json')
const pumpkin = categorySets.find((s) => s.key === 'Pumpkin')
const pumpkinDuplicateIdentical = JSON.stringify(pumpkinXml.rows.map((r) => r.values)) === JSON.stringify(pumpkin.rows.map((r) => r.values))

// ---------------------------------------------------------------- authoritative recipe facts

function recipeFacts(rows, title, category, url) {
  const m = new Map()
  for (const r of rows) {
    const v = r.values
    const id = v.Recipe_ID
    if (!m.has(id)) m.set(id, { id, title: v[title] ?? '', category: v[category] ?? '', url: v[url] ?? '', rows: 0 })
    m.get(id).rows++
  }
  return m
}
const auth = recipeFacts(authoritative.rows, 'Recipe_Name', 'Main_Ingredient', 'Source_URL')

const masterSourceByRecipe = new Map(masterSources.rows.map((r) => [r.values.Recipe_ID, r.values]))
const masterIngredientCount = new Map()
for (const r of masterIngredients.rows) masterIngredientCount.set(r.values.Recipe_ID, (masterIngredientCount.get(r.values.Recipe_ID) ?? 0) + 1)
const masterRecipeById = new Map(masterRecipes.rows.map((r) => [r.values.Recipe_ID, r]))

const openIssuesByRecipe = new Map()
for (const r of masterIssues.rows) {
  if (!/open/i.test(r.values.Status)) continue
  for (const id of String(r.values.Record_IDs).match(/[A-Z]{3}-\d{3}/g) ?? []) {
    if (!openIssuesByRecipe.has(id)) openIssuesByRecipe.set(id, [])
    openIssuesByRecipe.get(id).push(r.values.Issue_ID)
  }
}

// Conflicts of a historical recipe ID against the authoritative 47.
function historicalConflicts(id, title, categoryLabel, url, rowCount) {
  const out = []
  const a = auth.get(id)
  if (removedById.has(id)) out.push(`ID_IN_AUTHORITATIVE_REMOVED_RECIPES (${removedById.get(id).Reason_Removed.split(':')[0]})`)
  if (!a) {
    out.push('ID_NOT_IN_AUTHORITATIVE_47')
    return out
  }
  if (norm(a.title) !== norm(title)) out.push('TITLE_DIFFERS_FROM_AUTHORITATIVE')
  if (canonicalCategory(a.category).category !== canonicalCategory(categoryLabel).category) out.push('CATEGORY_DIFFERS_FROM_AUTHORITATIVE')
  if (url && a.url && norm(a.url) !== norm(url)) out.push('SOURCE_URL_DIFFERS_FROM_AUTHORITATIVE')
  if (rowCount !== undefined && rowCount !== a.rows) out.push(`INGREDIENT_ROWS_${rowCount}_VS_AUTHORITATIVE_${a.rows}`)
  return out
}

// ---------------------------------------------------------------- record rows

const COLUMNS = [
  'record_set', 'dataset_status', 'workbook', 'sheet', 'row_number', 'recipe_id', 'recipe_title',
  'source_category_label', 'canonical_category', 'category_mapping_note', 'ingredient_id', 'ingredient_name',
  'original_quantity', 'original_unit', 'quantity_text_pattern', 'source_id', 'source_title', 'source_url',
  'approved_quantity_field', 'validation_status_text', 'conflicts', 'import_readiness', 'readiness_reasons',
]
const records = []

const DECISION_BLOCKERS = ['NO_OWNER_RELEASE_APPROVAL (0 of 47 approved; DATA-02 limited to preservation)', 'NO_EXPERT_QUANTITY_APPROVAL (DATA-11)']

// 1. Authoritative Phase 2 source (47 recipes / 744 rows).
const authRowCount = new Map()
for (const r of authoritative.rows) authRowCount.set(r.values.Recipe_ID, (authRowCount.get(r.values.Recipe_ID) ?? 0) + 1)
for (const r of authoritative.rows) {
  const v = r.values
  const cat = canonicalCategory(v.Main_Ingredient)
  const inv = inventoryById.get(v.Recipe_ID)
  const conflicts = []
  if (/Pending expert validation/i.test(v.Approved_Quantity_Per_Person)) conflicts.push('APPROVED_QUANTITY_IS_PLACEHOLDER')
  if (/ESTIMATED: source does not state a yield/i.test(v.Data_Quality_Status)) conflicts.push('YIELD_ESTIMATED_NOT_SOURCE_STATED')
  if (/ESTIMATED: (preparation|cooking)/i.test(v.Data_Quality_Status)) conflicts.push('TIME_ESTIMATED_NOT_SOURCE_STATED')
  const pattern = quantityPattern(v.Original_Quantity)
  if (pattern === 'range_text') conflicts.push('SOURCE_QUANTITY_IS_RANGE')
  if (pattern === 'qualitative_text' || pattern === 'blank' || pattern === 'text_without_number') conflicts.push('SOURCE_QUANTITY_NOT_NUMERIC')
  if (inv && /conflict/i.test(inv.source_classification)) conflicts.push(`SOURCE_CLASSIFICATION_${inv.source_classification.toUpperCase()}`)
  if (inv && inv.open_content_gates) conflicts.push(`OPEN_CONTENT_GATES ${inv.open_content_gates}`)
  if (!inv) conflicts.push('NOT_IN_APPROVED_RECIPE_INVENTORY_CSV')
  if (cat.category === 'OUT_OF_TAXONOMY') conflicts.push('CATEGORY_OUT_OF_TAXONOMY')
  records.push({
    record_set: 'A_AUTHORITATIVE_PHASE2',
    dataset_status: 'Authoritative (Phase 2 owner-approved preservation scope)',
    workbook: AUTH_WORKBOOK,
    sheet: 'All_Recipes_ML_Dataset',
    row_number: r.rowNumber,
    recipe_id: v.Recipe_ID,
    recipe_title: v.Recipe_Name,
    source_category_label: v.Main_Ingredient,
    canonical_category: cat.category,
    category_mapping_note: cat.note,
    ingredient_id: v.Ingredient_ID,
    ingredient_name: v.Ingredient_Name,
    original_quantity: v.Original_Quantity,
    original_unit: v.Original_Unit,
    quantity_text_pattern: pattern,
    source_id: v.Source_ID,
    source_title: v.Source_Title,
    source_url: v.Source_URL,
    approved_quantity_field: v.Approved_Quantity_Per_Person,
    validation_status_text: v.Data_Quality_Status,
    conflicts: conflicts.join('; '),
    import_readiness: 'CANDIDATE_BLOCKED_PENDING_APPROVAL',
    readiness_reasons: DECISION_BLOCKERS.join('; '),
  })
}

// 2. Historical category workbooks (20 recipes / 337 rows).
for (const set of categorySets) {
  const counts = new Map()
  for (const r of set.rows) counts.set(r.values.Recipe_ID, (counts.get(r.values.Recipe_ID) ?? 0) + 1)
  for (const r of set.rows) {
    const v = r.values
    const label = v.Main_Ingredient || set.key
    const cat = canonicalCategory(label)
    const conflicts = historicalConflicts(v.Recipe_ID, v.Recipe_Name, label, v.Source_URL, counts.get(v.Recipe_ID))
    const m = masterRecipeById.get(v.Recipe_ID)
    if (m && norm(m.values.Recipe_Name) !== norm(v.Recipe_Name)) conflicts.push('TITLE_DIFFERS_FROM_HISTORICAL_MASTER_59')
    if (!m) conflicts.push('ID_NOT_IN_HISTORICAL_MASTER_59')
    if (cat.category === 'OUT_OF_TAXONOMY') conflicts.push('CATEGORY_OUT_OF_TAXONOMY')
    records.push({
      record_set: 'C_HISTORICAL_CATEGORY_WORKBOOK',
      dataset_status: 'Historical input (superseded by Phase 2 source)',
      workbook: set.workbook,
      sheet: set.sheet,
      row_number: r.rowNumber,
      recipe_id: v.Recipe_ID,
      recipe_title: v.Recipe_Name,
      source_category_label: label,
      canonical_category: cat.category,
      category_mapping_note: cat.note,
      ingredient_id: v.Ingredient_ID,
      ingredient_name: v.Ingredient_Name,
      original_quantity: v.Original_Quantity,
      original_unit: v.Original_Unit,
      quantity_text_pattern: quantityPattern(v.Original_Quantity),
      source_id: v.Source_ID,
      source_title: v.Source_Title,
      source_url: v.Source_URL,
      approved_quantity_field: v.Approved_Quantity_Per_Person,
      validation_status_text: v.Data_Quality_Status,
      conflicts: conflicts.join('; '),
      import_readiness: cat.category === 'OUT_OF_TAXONOMY' ? 'EXCLUDED_OUT_OF_TAXONOMY' : 'EXCLUDED_NOT_AUTHORITATIVE_SOURCE',
      readiness_reasons: 'Historical workbook; not the controlled Phase 2 source; identity to the 47 not established by owner mapping',
    })
  }
}

// 3. Historical consolidated workbooks (59 recipes / 889 rows each).
const allCounts = new Map()
for (const r of allIngredients.rows) allCounts.set(r.values.Recipe_ID, (allCounts.get(r.values.Recipe_ID) ?? 0) + 1)
for (const r of allIngredients.rows) {
  const v = r.values
  const cat = canonicalCategory(v.Main_Ingredient)
  const conflicts = historicalConflicts(v.Recipe_ID, v.Recipe_Name, v.Main_Ingredient, v.Source_URL, allCounts.get(v.Recipe_ID))
  if (cat.category === 'OUT_OF_TAXONOMY') conflicts.push('CATEGORY_OUT_OF_TAXONOMY')
  records.push({
    record_set: 'B_HISTORICAL_ALL_INGREDIENTS_59',
    dataset_status: 'Historical input (superseded by Phase 2 source)',
    workbook: allIngredients.workbook,
    sheet: allIngredients.sheet,
    row_number: r.rowNumber,
    recipe_id: v.Recipe_ID,
    recipe_title: v.Recipe_Name,
    source_category_label: v.Main_Ingredient,
    canonical_category: cat.category,
    category_mapping_note: cat.note,
    ingredient_id: v.Ingredient_ID,
    ingredient_name: v.Ingredient_Name,
    original_quantity: v.Original_Quantity,
    original_unit: v.Original_Unit,
    quantity_text_pattern: quantityPattern(v.Original_Quantity),
    source_id: v.Source_ID,
    source_title: v.Source_Title,
    source_url: v.Source_URL,
    approved_quantity_field: v.Approved_Quantity_Per_Person,
    validation_status_text: v.Data_Quality_Status,
    conflicts: conflicts.join('; '),
    import_readiness: cat.category === 'OUT_OF_TAXONOMY' ? 'EXCLUDED_OUT_OF_TAXONOMY' : 'EXCLUDED_NOT_AUTHORITATIVE_SOURCE',
    readiness_reasons: 'Historical 59-recipe consolidation; not the controlled Phase 2 source',
  })
}

for (const r of masterIngredients.rows) {
  const v = r.values
  const m = masterRecipeById.get(v.Recipe_ID)?.values ?? {}
  const src = masterSourceByRecipe.get(v.Recipe_ID) ?? {}
  const label = m.Recipe_Category || m.Main_Ingredient || ''
  const cat = canonicalCategory(label)
  const conflicts = historicalConflicts(v.Recipe_ID, m.Recipe_Name, label, src.Source_URL, masterIngredientCount.get(v.Recipe_ID))
  const issues = openIssuesByRecipe.get(v.Recipe_ID)
  if (issues) conflicts.push(`OPEN_MASTER_ISSUES ${issues.join(',')}`)
  if (cat.category === 'OUT_OF_TAXONOMY') conflicts.push('CATEGORY_OUT_OF_TAXONOMY')
  records.push({
    record_set: 'B_HISTORICAL_MASTER_59',
    dataset_status: 'Historical input (superseded by Phase 2 source)',
    workbook: masterIngredients.workbook + ' (historical 59-recipe normalized master)',
    sheet: masterIngredients.sheet,
    row_number: r.rowNumber,
    recipe_id: v.Recipe_ID,
    recipe_title: m.Recipe_Name ?? '',
    source_category_label: label,
    canonical_category: cat.category,
    category_mapping_note: cat.note,
    ingredient_id: v.Recipe_Ingredient_ID,
    ingredient_name: v.Ingredient_Name_As_Written || v.Ingredient_Name,
    original_quantity: v.Original_Quantity,
    original_unit: v.Original_Unit,
    quantity_text_pattern: quantityPattern(v.Original_Quantity),
    source_id: m.Source_ID ?? '',
    source_title: src.Source_Title ?? '',
    source_url: src.Source_URL ?? '',
    approved_quantity_field: v.Approved_Quantity_Per_Person,
    validation_status_text: [v.Validation_Status, m.Expert_Verification_Status].filter(Boolean).join(' | '),
    conflicts: conflicts.join('; '),
    import_readiness: cat.category === 'OUT_OF_TAXONOMY' ? 'EXCLUDED_OUT_OF_TAXONOMY' : 'EXCLUDED_NOT_AUTHORITATIVE_SOURCE',
    readiness_reasons: 'Historical 59-recipe consolidation; not the controlled Phase 2 source',
  })
}

// ---------------------------------------------------------------- per-recipe summary

const recipeSummary = new Map()
for (const r of records) {
  const key = `${r.record_set}|${r.recipe_id}|${r.workbook}`
  if (!recipeSummary.has(key)) {
    recipeSummary.set(key, {
      record_set: r.record_set, workbook: r.workbook, sheet: r.sheet, recipe_id: r.recipe_id, recipe_title: r.recipe_title,
      source_category_label: r.source_category_label, canonical_category: r.canonical_category, ingredient_rows: 0,
      source_url: r.source_url, conflicts: new Set(), import_readiness: r.import_readiness,
      inventory_status: inventoryById.get(r.recipe_id)?.status ?? '',
      inventory_approver: inventoryById.get(r.recipe_id)?.approver ?? '',
      inventory_approval_date: inventoryById.get(r.recipe_id)?.approval_date ?? '',
    })
  }
  const s = recipeSummary.get(key)
  s.ingredient_rows++
  for (const c of r.conflicts.split('; ').filter(Boolean)) s.conflicts.add(c.replace(/ \(.*\)$/, ''))
}
const summaryRows = [...recipeSummary.values()].map((s) => ({ ...s, conflicts: [...s.conflicts].sort().join('; ') }))

// ---------------------------------------------------------------- import candidate (authoritative only)

// Field mapping to the existing Step 2 schema. Text is copied verbatim; nothing is parsed:
// quantity_kind stays 'unparsed' and numeric fields stay empty (DATA-11 / P3-10).
const candidate = []
const orderByRecipe = new Map()
for (const r of authoritative.rows) {
  const v = r.values
  const order = (orderByRecipe.get(v.Recipe_ID) ?? 0) + 1
  orderByRecipe.set(v.Recipe_ID, order)
  candidate.push({
    'recipes.source_recipe_id': v.Recipe_ID,
    'recipes.source_title': v.Recipe_Name,
    'recipes.source_category_label': v.Main_Ingredient,
    'recipes.category_slug': canonicalCategory(v.Main_Ingredient).category.toLowerCase(),
    'recipes.publication_status': 'draft',
    'recipes.validation_status': 'unreviewed',
    'recipe_sources.source_id': v.Source_ID,
    'recipe_sources.source_title': v.Source_Title,
    'recipe_sources.source_url': v.Source_URL,
    'recipe_sources.source_workbook': 'Sri_Lankan_Recipes_Master_Final.xlsx',
    'recipe_sources.source_sheet': 'All_Recipes_ML_Dataset',
    'recipe_sources.source_row': r.rowNumber,
    'recipe_sources.rights_status': 'unreviewed',
    'recipe_ingredients.source_line_id': v.Ingredient_ID,
    'recipe_ingredients.source_order': order,
    'recipe_ingredients.source_ingredient_name': v.Ingredient_Name,
    'recipe_ingredients.source_ingredient_category': v.Ingredient_Category,
    'recipe_ingredients.source_is_main_ingredient': v.Is_Main_Ingredient,
    'recipe_ingredients.original_quantity_text': v.Original_Quantity,
    'recipe_ingredients.original_unit_text': v.Original_Unit,
    'recipe_ingredients.quantity_kind': 'unparsed',
    'recipe_ingredients.preparation_note': v.Ingredient_Preparation,
    'recipe_ingredients.source_required_label': v.Required_or_Optional,
    'recipe_ingredients.source_notes': v.Ingredient_Notes,
    'review.quantity_text_pattern': quantityPattern(v.Original_Quantity),
    'review.import_readiness': 'CANDIDATE_BLOCKED_PENDING_APPROVAL',
  })
}

// ---------------------------------------------------------------- write

fs.mkdirSync(OUT_DIR, { recursive: true })
writeCsv(path.join(OUT_DIR, 'RECONCILIATION_ALL_RECORDS.csv'), COLUMNS, records)
writeCsv(path.join(OUT_DIR, 'RECIPE_READINESS_SUMMARY.csv'), [
  'record_set', 'workbook', 'sheet', 'recipe_id', 'recipe_title', 'source_category_label', 'canonical_category',
  'ingredient_rows', 'source_url', 'inventory_status', 'inventory_approver', 'inventory_approval_date', 'conflicts', 'import_readiness',
], summaryRows)
writeCsv(path.join(OUT_DIR, 'IMPORT_CANDIDATE_AUTHORITATIVE_744.csv'), Object.keys(candidate[0]), candidate)

// ---------------------------------------------------------------- statistics

const by = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] ?? 0) + 1; return m }, {})
const ids = (set) => new Set(records.filter((r) => r.record_set === set).map((r) => r.recipe_id))
const A = ids('A_AUTHORITATIVE_PHASE2')
const C = ids('C_HISTORICAL_CATEGORY_WORKBOOK')
const B = ids('B_HISTORICAL_MASTER_59')
const BI = ids('B_HISTORICAL_ALL_INGREDIENTS_59')
const authRecipeSummary = summaryRows.filter((s) => s.record_set === 'A_AUTHORITATIVE_PHASE2')
const stats = {
  inputs: {
    authoritative: { workbook: AUTH_WORKBOOK, rows: authoritative.rows.length, recipes: A.size, removed_recipes_sheet_rows: removed.rows.length },
    category_workbooks: { files: categorySets.length, rows: categorySets.reduce((n, s) => n + s.rows.length, 0), recipes: C.size },
    all_ingredients_59: { rows: allIngredients.rows.length, recipes: BI.size },
    master_59: { rows: masterIngredients.rows.length, recipes: B.size, open_issues: masterIssues.rows.filter((r) => /open/i.test(r.values.Status)).length },
    pumpkin_xml_export_identical_to_pumpkin: pumpkinDuplicateIdentical,
    approved_recipe_inventory_csv: { rows: inventory.length, status_values: by(inventory, (r) => r.status), with_approver: inventory.filter((r) => r.approver.trim()).length, with_approval_date: inventory.filter((r) => r.approval_date.trim()).length },
  },
  reconciliation: {
    category_ids_in_authoritative: [...C].filter((i) => A.has(i)).length,
    category_ids_not_in_authoritative: [...C].filter((i) => !A.has(i)).sort(),
    master59_ids_in_authoritative: [...B].filter((i) => A.has(i)).length,
    master59_ids_not_in_authoritative: [...B].filter((i) => !A.has(i)).sort(),
    authoritative_ids_not_in_master59: [...A].filter((i) => !B.has(i)).sort(),
    authoritative_ids_not_in_category_workbooks: [...A].filter((i) => !C.has(i)).length,
    master59_equals_all_ingredients_ids: B.size === BI.size && [...B].every((i) => BI.has(i)),
    authoritative_title_differs_from_master59: authRecipeSummary.filter((s) => { const m = masterRecipeById.get(s.recipe_id); return m && norm(m.values.Recipe_Name) !== norm(s.recipe_title) }).map((s) => s.recipe_id).sort(),
    removed_ids: [...removedById.keys()].sort(),
  },
  authoritative: {
    recipes_by_canonical_category: by(authRecipeSummary, (s) => s.canonical_category),
    rows_by_quantity_text_pattern: by(records.filter((r) => r.record_set === 'A_AUTHORITATIVE_PHASE2'), (r) => r.quantity_text_pattern),
    rows_with_placeholder_approved_quantity: records.filter((r) => r.record_set === 'A_AUTHORITATIVE_PHASE2' && /APPROVED_QUANTITY_IS_PLACEHOLDER/.test(r.conflicts)).length,
    recipes_with_estimated_yield: authRecipeSummary.filter((s) => /YIELD_ESTIMATED/.test(s.conflicts)).length,
    recipes_with_estimated_time: authRecipeSummary.filter((s) => /TIME_ESTIMATED/.test(s.conflicts)).length,
    recipes_with_conflicting_source_classification: authRecipeSummary.filter((s) => /SOURCE_CLASSIFICATION_CONFLICT/.test(s.conflicts)).length,
    recipes_with_open_content_gates: authRecipeSummary.filter((s) => /OPEN_CONTENT_GATES/.test(s.conflicts)).length,
    rows_import_ready: records.filter((r) => r.record_set === 'A_AUTHORITATIVE_PHASE2' && r.import_readiness === 'READY').length,
  },
  readiness_by_record_set: Object.fromEntries(Object.entries(by(records, (r) => r.record_set)).map(([k]) => [k, by(records.filter((r) => r.record_set === k), (r) => r.import_readiness)])),
  historical_out_of_taxonomy_recipes: summaryRows.filter((s) => s.canonical_category === 'OUT_OF_TAXONOMY').map((s) => `${s.record_set}:${s.recipe_id}:${s.source_category_label}`),
}
fs.writeFileSync(path.join(OUT_DIR, 'READINESS_STATISTICS.json'), JSON.stringify(stats, null, 2) + '\n')
console.log(JSON.stringify(stats, null, 2))
