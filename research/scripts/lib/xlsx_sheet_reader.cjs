// Minimal read-only reader for an already-extracted .xlsx package (worksheet XML + sharedStrings).
// Returns the cached cell values exactly as stored; formulas are not evaluated.
'use strict'
const fs = require('node:fs')
const path = require('node:path')

function decodeXml(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
}

function textOf(fragment) {
  // Concatenate every <t> run (rich text has several).
  let out = ''
  for (const m of fragment.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)) out += m[1]
  return decodeXml(out)
}

function columnIndex(ref) {
  const letters = ref.replace(/\d+/g, '')
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

function loadSharedStrings(root) {
  const file = path.join(root, 'xl', 'sharedStrings.xml')
  if (!fs.existsSync(file)) return []
  const xml = fs.readFileSync(file, 'utf8')
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]))
}

function sheetFiles(root) {
  const wb = fs.readFileSync(path.join(root, 'xl', 'workbook.xml'), 'utf8')
  const rels = fs.readFileSync(path.join(root, 'xl', '_rels', 'workbook.xml.rels'), 'utf8')
  const target = {}
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) {
    const id = /Id="([^"]+)"/.exec(m[0])?.[1]
    const t = /Target="([^"]+)"/.exec(m[0])?.[1]
    if (id && t) target[id] = t.replace(/^\/?xl\//, '')
  }
  const out = {}
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = decodeXml(/name="([^"]+)"/.exec(m[0])[1])
    const rid = /r:id="([^"]+)"/.exec(m[0])[1]
    out[name] = path.join(root, 'xl', target[rid])
  }
  return out
}

/** @returns {{ header: string[], rows: { rowNumber: number, values: Record<string, string> }[] }} */
function readSheet(root, sheetName) {
  const shared = loadSharedStrings(root)
  const file = sheetFiles(root)[sheetName]
  if (!file) throw new Error(`Sheet not found: ${sheetName}`)
  const xml = fs.readFileSync(file, 'utf8')
  const grid = []
  for (const rm of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
    const rowNumber = Number(/\br="(\d+)"/.exec(rm[1])[1])
    const cells = []
    for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1]
      const body = cm[2] ?? ''
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)[1]
      const type = /\bt="([^"]+)"/.exec(attrs)?.[1]
      let value = ''
      if (type === 's') value = shared[Number(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1])] ?? ''
      else if (type === 'inlineStr') value = textOf(body)
      else value = decodeXml(/<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? '')
      cells[columnIndex(ref)] = value
    }
    grid.push({ rowNumber, cells })
  }
  const header = (grid.shift()?.cells ?? []).map((h) => (h ?? '').trim())
  const rows = grid
    .filter((r) => r.cells.some((v) => v !== undefined && String(v).trim() !== ''))
    .map((r) => ({
      rowNumber: r.rowNumber,
      values: Object.fromEntries(header.map((h, i) => [h, r.cells[i] === undefined ? '' : String(r.cells[i])])),
    }))
  return { header, rows }
}

module.exports = { readSheet, sheetFiles }
