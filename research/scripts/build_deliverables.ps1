$ErrorActionPreference = 'Stop'
$root = 'D:\Rasa_Lanka'
$d = Get-Content (Join-Path $root 'research\datasets\reconciliation\recon_data.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false
$xl.DisplayAlerts = $false
$xl.ScreenUpdating = $false

function New-Book([string]$path) {
  if ($path -ne '' -and (Test-Path $path)) { Remove-Item $path -Force }
  $wb = $xl.Workbooks.Add()
  while ($wb.Worksheets.Count -gt 1) { $wb.Worksheets.Item($wb.Worksheets.Count).Delete() }
  return $wb
}

function Set-Header([object]$ws, [int]$cols) {
  $rng = $ws.Range($ws.Cells(1,1), $ws.Cells(1,$cols))
  $rng.Font.Bold = $true
  $rng.Font.Color = 16777215
  $rng.Interior.Color = 6299648
  $rng.HorizontalAlignment = -4108
  $rng.VerticalAlignment = -4160
  $rng.WrapText = $true
}

function Write-Table([object]$wb, [string]$name, $headers, $rows, [int]$wrapCols = 5) {
  $ws = $wb.Worksheets.Add()
  $ws.Name = $name
  $h = @($headers)
  $nRows = @($rows).Count
  $nCols = $h.Count
  if ($nRows -eq 0) {
    $ws.Cells(1,1).Value2 = 'No rows'
    return $ws
  }
  $arr = New-Object 'object[,]' ($nRows + 1), $nCols
  for ($c=0; $c -lt $nCols; $c++) { $arr[0,$c] = [string]$h[$c] }
  for ($r=0; $r -lt $nRows; $r++) {
    $row = @($rows[$r])
    for ($c=0; $c -lt $nCols; $c++) {
      $v = $row[$c]
      if ($null -eq $v) { $arr[($r+1),$c] = '' } else { $arr[($r+1),$c] = $v }
    }
  }
  $ws.Range($ws.Cells(1,1), $ws.Cells($nRows + 1, $nCols)).Value2 = $arr
  Set-Header $ws $nCols
  $ws.Rows.Item(1).RowHeight = 30
  $data = $ws.Range($ws.Cells(2,1), $ws.Cells($nRows + 1, $nCols))
  $data.VerticalAlignment = -4160
  $data.WrapText = $false
  if ($wrapCols -gt 0) {
    for ($c=1; $c -le $nCols; $c++) {
      $hdr = [string]$h[$c-1]
      if ($hdr -match 'evidence|disposition|finding|decision|difference|note|note|comment|title|url|value|description|instruction|status|action|meaning|rule|policy|details') {
        $ws.Columns.Item($c).WrapText = $true
      }
    }
  }
  $ws.Columns.AutoFit() | Out-Null
  for ($c=1; $c -le $nCols; $c++) {
    $w = $ws.Columns.Item($c).ColumnWidth
    if ($w -gt 62) { $ws.Columns.Item($c).ColumnWidth = 62 }
    if ($w -lt 10) { $ws.Columns.Item($c).ColumnWidth = 10 }
  }
  $ws.Range($ws.Cells(1,1), $ws.Cells($nRows + 1, $nCols)).AutoFilter() | Out-Null
  try {
    $ws.Activate()
    $xl.ActiveWindow.FreezePanes = $false
    $ws.Range('A2').Select() | Out-Null
    $xl.ActiveWindow.FreezePanes = $true
    $ws.Range('A1').Select() | Out-Null
  } catch { }
  return $ws
}

function Write-KeyValue([object]$wb, [string]$name, [string]$title, $pairs) {
  $ws = $wb.Worksheets.Add()
  $ws.Name = $name
  $ws.Cells(1,1).Value2 = $title
  $ws.Range('A1:B1').Merge()
  $ws.Cells(1,1).Font.Bold = $true
  $ws.Cells(1,1).Font.Size = 14
  $ws.Cells(1,1).Interior.Color = 6299648
  $ws.Cells(1,1).Font.Color = 16777215
  $ws.Rows.Item(1).RowHeight = 24
  $r = 3
  foreach ($p in $pairs) {
    $ws.Cells($r,1).Value2 = [string]$p[0]
    $ws.Cells($r,2).Value2 = [string]$p[1]
    $ws.Cells($r,1).Font.Bold = $true
    $ws.Cells($r,1).VerticalAlignment = -4160
    $ws.Cells($r,2).VerticalAlignment = -4160
    $ws.Cells($r,2).WrapText = $true
    $r++
  }
  $ws.Columns.Item(1).ColumnWidth = 34
  $ws.Columns.Item(2).ColumnWidth = 110
  $ws.Range($ws.Cells(1,1), $ws.Cells($r,2)).VerticalAlignment = -4160
  return $ws
}

function Finish-Book([object]$wb, [string]$path, $order) {
  try {
    $stray = $wb.Worksheets.Item('Sheet1')
    if ($wb.Worksheets.Count -gt 1) { $stray.Delete() }
  } catch { }
  if ($order) {
    for ($i = @($order).Count - 1; $i -ge 0; $i--) {
      try { $wb.Worksheets.Item([string]$order[$i]).Move($wb.Worksheets.Item(1)) } catch { }
    }
  }
  try {
    $readme = $wb.Worksheets.Item('Read_Me')
    $readme.Move($wb.Worksheets.Item(1))
  } catch { }
  $wb.Worksheets.Item(1).Activate()
  $wb.SaveAs($path, 51)
  $wb.Close($false)
}

function To-Rows($items, $fields) {
  $out = New-Object System.Collections.ArrayList
  foreach ($it in $items) {
    $row = @()
    foreach ($f in $fields) { $row += ,$it.$f }
    [void]$out.Add($row)
  }
  return ,$out.ToArray()
}

$generated = [string]$d.generated
$s = $d.stats

# =====================================================================
# 1. RECIPE_IDENTITY_MAPPING.xlsx
# =====================================================================
$wb = New-Book ''
$readme = @(
  @('Deliverable','Recipe Identity Mapping'),
  @('Purpose','Maps every recipe in the eight category workbooks to a Master recipe (or records that no counterpart exists), with match classification, evidence and proposed disposition.'),
  @('Generated', $generated),
  @('Scope','All 20 category workbooks recipes (8 workbooks, 44 worksheets inspected in total). No category recipe is omitted.'),
  @('Match classes','A = exact duplicate; B = probable duplicate (same source, same quantities, wording/metadata differ); C = related variation (same dish family, different source); D = different recipe that merely shares an ID; E = no reliable counterpart (Master has no Fish category).'),
  @('Important','Classes B, C and E are proposals only. Nothing has been merged, renamed, deleted or imported.'),
  @('Source workbooks','Brinjal, Chicken, Fish, Jackfruit, Parippu, Polos, Potato, Pumpkin (C:\Users\User\Documents\FYP\Recipe - 3) plus Sri_Lankan_Recipes_Master_Final.xlsx.'),
  @('Original files','All 10 originals were opened read-only; SHA256 hashes are recorded in the Data Difference Report. None was modified.'),
  @('Decision status','Every mapping is PROPOSED - requires owner approval.'),
  @('Sheets','Identity_Mapping (20 records); Duplicate_Links (5 A/B links); Shared_IDs (14 IDs present in both category and Master); Category_Only_IDs (6); Match_Class_Summary.')
)
Write-KeyValue $wb 'Read_Me' 'RECIPE IDENTITY MAPPING - READ ME' $readme | Out-Null

$idFields = @('workbook','worksheet','source_record_id','source_title','source_url','proposed_canonical_id','best_master_candidate','best_master_title','global_top_candidate','match_class','confidence','ingredient_jaccard','title_similarity','ingredient_rows_source','ingredient_rows_master','quantity_unit_matches','exact_ingredient_rows','recipe_field_differences','ingredient_rows_with_differences','source_url_match','evidence','disposition','canonical_action','decision_status')
Write-Table $wb 'Identity_Mapping' $idFields (To-Rows $d.identity $idFields) | Out-Null

$dlFields = @('category_workbook','category_record_id','category_title','category_url','canonical_master_id','canonical_title','master_url','match_class','proposed_action','decision_status')
Write-Table $wb 'Duplicate_Links' $dlFields (To-Rows $d.duplicate_links $dlFields) | Out-Null

$shFields = @('shared_id','category_workbook','category_title','category_url','master_title','master_url','titles_identical','source_urls_identical','match_class','finding')
Write-Table $wb 'Shared_IDs' $shFields (To-Rows $d.shared_ids $shFields) | Out-Null

$coFields = @('category_workbook','category_id','title','main_ingredient','source_url','proposed_canonical_id','master_category_gap','disposition')
Write-Table $wb 'Category_Only_IDs' $coFields (To-Rows $d.category_only $coFields) | Out-Null

$csFields = @('match_class','meaning','category_records','rule')
Write-Table $wb 'Match_Class_Summary' $csFields (To-Rows $d.class_summary $csFields) | Out-Null
Finish-Book $wb (Join-Path $root 'data\recipes\RECIPE_IDENTITY_MAPPING.xlsx') @('Read_Me','Identity_Mapping','Duplicate_Links','Shared_IDs','Category_Only_IDs','Match_Class_Summary')

# =====================================================================
# 2. RECIPE_MASTER_APPROVAL_REGISTER.xlsx
# =====================================================================
$wb = New-Book ''
$readme = @(
  @('Deliverable','Recipe Master Approval Register'),
  @('Purpose','One row for every proposed canonical recipe (74) with provenance, identity status, approval request, approval status and open issues.'),
  @('Generated', $generated),
  @('Canonical scope','59 existing Master recipes + 15 category records proposed for addition = 74.'),
  @('Approval state','All 74 rows are PENDING. No approval, merge or deletion has been performed.'),
  @('Expert validation','Approval of this register is an identity/listing decision only. It is NOT food-safety, nutrition or cultural-authenticity sign-off; expert validation remains pending for all recipes.'),
  @('Proposed new records','15 rows: 3 Fish, 2 Parippu/Dhal, 1 Polos, 2 Chicken, 2 Jackfruit, 3 Potato, 2 Pumpkin. IDs are provisional and require owner approval.'),
  @('Duplicate links','5 category records are linked to existing Master records instead of being added: BRI-001, BRI-002, BRI-003 (class A); category POT-003 -> master POT-004, category POT-004 -> master POT-006 (class B).'),
  @('Sheets','Approval_Register (74); Category_Summary (8); Decisions_Required (10).')
)
Write-KeyValue $wb 'Read_Me' 'RECIPE MASTER APPROVAL REGISTER - READ ME' $readme | Out-Null

$apFields = @('proposed_canonical_id','title','customer_category','provenance','original_record_id','identity_status','match_class','approval_requested','approval_status','expert_validation_status','data_quality_status','open_issues','approver','approval_date','comments')
Write-Table $wb 'Approval_Register' $apFields (To-Rows $d.approval $apFields) | Out-Null

$catFields = @('customer_category','canonical_recipes','existing_master','new_proposed','proposed_ids','note')
Write-Table $wb 'Category_Summary' $catFields (To-Rows $d.category_summary $catFields) | Out-Null

$unFields = @('decision_id','decision','area','records','owner','status')
Write-Table $wb 'Decisions_Required' $unFields (To-Rows $d.unresolved $unFields) | Out-Null
Finish-Book $wb (Join-Path $root 'data\recipes\RECIPE_MASTER_APPROVAL_REGISTER.xlsx') @('Read_Me','Approval_Register','Category_Summary','Decisions_Required')

# =====================================================================
# 3. RECIPE_DATA_DIFFERENCE_REPORT.xlsx
# =====================================================================
$wb = New-Book ''
$summary = New-Object System.Collections.ArrayList
function AddS($k,$v) { [void]$summary.Add(@($k,$v)) }
AddS 'Generated' $generated
AddS 'Workbooks inspected' $s.workbooks
AddS 'Worksheets inspected' $s.worksheets
AddS 'Category workbooks' $s.category_workbooks
AddS 'Category recipes' $s.category_recipes
AddS 'Category ingredient rows' $s.category_ingredient_rows
AddS 'Master recipes' $s.master_recipes
AddS 'Master ingredient rows' $s.master_ingredient_rows
AddS 'Master instruction rows' $s.master_instruction_rows
AddS 'AllIngredients recipes' $s.all_recipes
AddS 'AllIngredients ingredient rows' $s.all_ingredient_rows
AddS 'IDs present in category and Master' $s.shared_ids
AddS 'Shared IDs whose titles differ' $s.shared_id_title_differences
AddS 'Category-only IDs (no Master row)' $s.category_only_ids
AddS 'Class A exact duplicates' $s.exact_duplicates
AddS 'Class B probable duplicates' $s.probable_duplicates
AddS 'Class C related variations' $s.related_variations
AddS 'Class D same-ID different recipes' $s.different_same_id
AddS 'Class E no counterpart (Fish)' $s.no_master_counterpart
AddS 'Proposed new canonical records' $s.new_canonical_records
AddS 'Proposed canonical recipes (total)' $s.canonical_recipes
AddS 'Master vs AllIngredients recipe-field differences' $s.consolidated_recipe_field_diffs
AddS 'Master vs AllIngredients ingredient-field differences' $s.consolidated_ingredient_field_diffs
AddS 'Master open issues' $s.master_open_issues
AddS 'Material finding 1' '11 IDs are reused for different recipes. Only 3 of the 14 shared IDs (BRI-001..003) are the same recipe. Same ID does not imply same recipe.'
AddS 'Material finding 2' 'POT-003 (category) is the same source as POT-004 (Master) and POT-004 (category) is the same source as POT-006 (Master). These are cross-ID duplicates, so ID alignment alone would have missed them.'
AddS 'Material finding 3' '6 category IDs have no Master row: FIS-001..003 (Fish excluded from Master), PAR-001/002 (Parippu / Master Dhal), POL-001 (Polos / Master Jackfruit).'
AddS 'Material finding 4' 'Master_Final.xlsx and Sri_Lankan_Recipes_All_Ingredients.xlsx contain identical recipe values; AllIngredients is a flattened projection, not an independent source.'
AddS 'Material finding 5' 'BRI-003 has a total-time contradiction: category 30 min (source-stated total) vs Master 45 min (15 prep + 30 cook).'
AddS 'Material finding 6' 'Master states no recipe or quantity is expert-approved and 20 issues remain open (4 high severity). Identity approval must not be read as expert validation.'
AddS 'Recommended authority' 'Master_Final.xlsx remains the authoritative base; adopt the proposed canonical list only after owner approval of identity mappings and provisional new IDs.'
AddS 'Integrity' 'All 10 original workbooks were hashed before and after inspection. See Workbook_Inventory and the reconciliation report; no original was modified.'

Write-KeyValue $wb 'Read_Me' 'RECIPE DATA DIFFERENCE REPORT - READ ME' @(
  @('Deliverable','Recipe Data Difference Report'),
  @('Purpose','Records field-by-field and ingredient-by-ingredient differences for every category-vs-Master comparison, the Master-vs-AllIngredients comparison, structural differences, time-summary differences and data-quality findings.'),
  @('Generated', $generated),
  @('Scope','20 category recipes compared against Master; 59 Master recipes compared against the consolidated AllIngredients workbook; 10 workbooks inventoried.'),
  @('Reading the classes','A/B comparisons are duplicates and are expected to have wording differences. C/D/E records are distinct recipes; their differences are evidence that they must not be merged.'),
  @('Preservation','Values are reproduced as recorded in the workbooks. No original wording, quantity or unit was corrected or normalised in this report.'),
  @('Evidence basis','Excel COM read-only extraction for 9 workbooks; validated XML parsing for the Potato workbook, which Excel refuses to open.'),
  @('Sheets','Summary; Category_vs_Master; Recipe_Field_Diffs; Ingredient_Diffs; Consolidated_Recipes; Consolidated_Ingredients; Structure_Diffs; Time_Summary_Diffs; Data_Quality; Workbook_Inventory.')
) | Out-Null

Write-KeyValue $wb 'Summary' 'VERIFIED SUMMARY' $summary | Out-Null

$pmFields = @('source_workbook','category_id','category_title','category_url','master_id','master_title','master_url','match_class','title_same','main_ingredient_same','recipe_type_same','cooking_variation_same','description_same','prep_same','cook_same','total_same','yield_same','source_title_same','source_url_same','method_same','instructions_same','ingredient_count_source','ingredient_count_master','ingredient_rows_with_diffs','recipe_field_diff_count','ingredient_jaccard','title_similarity')
Write-Table $wb 'Category_vs_Master' $pmFields (To-Rows $d.pair_summary $pmFields) | Out-Null

$fdFields = @('category_id','master_id','match_class','field','category_value','master_value')
Write-Table $wb 'Recipe_Field_Diffs' $fdFields (To-Rows $d.field_diffs $fdFields) | Out-Null

$igFields = @('category_id','master_id','match_class','row','category_name','master_name','differences')
Write-Table $wb 'Ingredient_Diffs' $igFields (To-Rows $d.ingredient_diffs $igFields) | Out-Null

$crFields = @('recipe_id','master_title','all_ingredients_title','title_same','main_ingredient_same','description_same','prep_same','cook_same','total_same','yield_same','method_paragraph_same','source_id_same','source_title_same','source_url_same','ingredient_count_same','steps_text_same','ingredient_cell_differences')
Write-Table $wb 'Consolidated_Recipes' $crFields (To-Rows $d.consolidated_recipe_rows $crFields) | Out-Null

$ciFields = @('recipe_id','master_ingredient_rows','all_ingredient_rows','fields_compared','cell_differences','result')
Write-Table $wb 'Consolidated_Ingredients' $ciFields (To-Rows $d.consolidated_ingredient_rows $ciFields) | Out-Null

$stFields = @('area','master','all_ingredients','finding')
Write-Table $wb 'Structure_Diffs' $stFields (To-Rows $d.structure_diffs $stFields) | Out-Null

$tmFields = @('subcategory','recipes','master_prep_source_count','master_avg_prep','master_cook_source_count','master_avg_cook','all_recipes','all_avg_prep','all_avg_cook','all_source_count','finding')
Write-Table $wb 'Time_Summary_Diffs' $tmFields (To-Rows $d.time_summary_diffs $tmFields) | Out-Null

$dqFields = @('scope','record_ids','finding','status')
Write-Table $wb 'Data_Quality' $dqFields (To-Rows $d.data_quality_findings $dqFields) | Out-Null

$ivFields = @('file','full_path','bytes','last_write_utc','sha256','worksheets','worksheet_count')
Write-Table $wb 'Workbook_Inventory' $ivFields (To-Rows $d.inventory $ivFields) | Out-Null
Finish-Book $wb (Join-Path $root 'data\recipes\RECIPE_DATA_DIFFERENCE_REPORT.xlsx') @('Read_Me','Summary','Category_vs_Master','Recipe_Field_Diffs','Ingredient_Diffs','Consolidated_Recipes','Consolidated_Ingredients','Structure_Diffs','Time_Summary_Diffs','Data_Quality','Workbook_Inventory')

# =====================================================================
# 4. PROPOSED_CANONICAL_RECIPE_LIST.xlsx
# =====================================================================
$wb = New-Book ''
$readme = @(
  @('Deliverable','Proposed Canonical Recipe List'),
  @('Purpose','The proposed single authoritative recipe list: 59 existing Master recipes plus 15 category recipes that are not represented in Master.'),
  @('Generated', $generated),
  @('Total','74 recipes: Brinjal 11; Chicken 10; Fish 3; Jackfruit 11 (includes Polos); Parippu/Dhal 10; Potato 11; Pumpkin 9; Rice 9.'),
  @('Status','PROPOSED ONLY. No record has been merged, renumbered in an original workbook, deleted or imported.'),
  @('Identity rules applied','A/B duplicate category records are NOT added as new recipes; they are linked to their Master records. C/D/E category records are added as distinct recipes.'),
  @('Provisional IDs','15 new records use IDs beyond each Master range. These IDs are proposals, not approved identifiers.'),
  @('Customer categories','Brinjal, Chicken, Fish, Jackfruit, Parippu, Potato, Pumpkin, Rice. Dhal is presented to customers as Parippu. Jackfruit, Kos (mature jackfruit) and Polos (young jackfruit) keep separate recipe identities. Fish and Rice remain separate categories.'),
  @('Sheets','Canonical_Recipes (74); New_Records (15); Category_Summary (8).'),
  @('Approval','See RECIPE_MASTER_APPROVAL_REGISTER.xlsx for per-record approval state and the 10 open decisions.')
)
Write-KeyValue $wb 'Read_Me' 'PROPOSED CANONICAL RECIPE LIST - READ ME' $readme | Out-Null

$cnFields = @('proposed_canonical_id','title','master_category','customer_category','subcategory','main_ingredient','source_id','source_title','source_url','provenance','original_record_id','identity_status','match_class','linked_source_record','yield_people','prep_min','cook_min','total_min','ingredients_count','steps_count','approval_required','notes')
Write-Table $wb 'Canonical_Recipes' $cnFields (To-Rows $d.canonical $cnFields) | Out-Null

$newRows = @($d.canonical | Where-Object { $_.provenance -notlike 'Master*' })
Write-Table $wb 'New_Records' $cnFields (To-Rows $newRows $cnFields) | Out-Null

$catFields = @('customer_category','canonical_recipes','existing_master','new_proposed','proposed_ids','note')
Write-Table $wb 'Category_Summary' $catFields (To-Rows $d.category_summary $catFields) | Out-Null
Finish-Book $wb (Join-Path $root 'data\recipes\PROPOSED_CANONICAL_RECIPE_LIST.xlsx') @('Read_Me','Canonical_Recipes','New_Records','Category_Summary')

$xl.ScreenUpdating = $true
$xl.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($xl) | Out-Null
[GC]::Collect()

Get-ChildItem (Join-Path $root 'data\recipes') -Filter '*.xlsx' | Select-Object Name,Length,LastWriteTime | Format-Table -AutoSize | Out-String -Width 120
