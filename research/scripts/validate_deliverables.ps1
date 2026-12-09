$ErrorActionPreference = 'Stop'
$d = Get-Content 'D:\Rasa_Lanka\research\datasets\reconciliation\recon_data.json' -Raw -Encoding UTF8 | ConvertFrom-Json
$xl = New-Object -ComObject Excel.Application
$xl.Visible = $false
$xl.DisplayAlerts = $false
$issues = New-Object System.Collections.ArrayList

# Canonical list
$wb = $xl.Workbooks.Open('D:\Rasa_Lanka\data\recipes\PROPOSED_CANONICAL_RECIPE_LIST.xlsx', 0, $true)
$ws = $wb.Worksheets.Item('Canonical_Recipes')
$n = $ws.UsedRange.Rows.Count - 1
$ids = New-Object System.Collections.ArrayList
for ($r = 0; $r -lt $n; $r++) {
  $row = $r + 2
  $id = [string]$ws.Cells.Item($row, 1).Value2
  $title = [string]$ws.Cells.Item($row, 2).Value2
  [void]$ids.Add($id)
  if ($title.Trim() -eq '') { [void]$issues.Add("Canonical row $row has blank title") }
  if ($id.Trim() -eq '') { [void]$issues.Add("Canonical row $row has blank ID") }
}
Write-Output ("Canonical_Recipes rows={0} uniqueIDs={1} expected={2}" -f $n, (@($ids | Sort-Object -Unique)).Count, $d.canonical.Count)
$wb.Close($false)

# Approval register
$wb = $xl.Workbooks.Open('D:\Rasa_Lanka\data\recipes\RECIPE_MASTER_APPROVAL_REGISTER.xlsx', 0, $true)
$ws = $wb.Worksheets.Item('Approval_Register')
$n = $ws.UsedRange.Rows.Count - 1
$pending = 0
for ($r = 0; $r -lt $n; $r++) {
  $row = $r + 2
  $st = [string]$ws.Cells.Item($row, 9).Value2
  if ($st -like 'PENDING*') { $pending++ }
}
Write-Output ("Approval_Register rows={0} pending={1}" -f $n, $pending)
$wb.Close($false)

# Identity mapping
$wb = $xl.Workbooks.Open('D:\Rasa_Lanka\data\recipes\RECIPE_IDENTITY_MAPPING.xlsx', 0, $true)
$ws = $wb.Worksheets.Item('Identity_Mapping')
$n = $ws.UsedRange.Rows.Count - 1
$cls = @{}
for ($r = 0; $r -lt $n; $r++) {
  $row = $r + 2
  $cl = [string]$ws.Cells.Item($row, 10).Value2
  if ($cls.ContainsKey($cl)) { $cls[$cl] = $cls[$cl] + 1 } else { $cls[$cl] = 1 }
  $ev = [string]$ws.Cells.Item($row, 21).Value2
  if ($ev.Trim() -eq '') { [void]$issues.Add("Identity row $row has blank evidence") }
}
$clsText = ($cls.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Key)=$($_.Value)" }) -join ', '
Write-Output ("Identity_Mapping rows={0} classes={1}" -f $n, $clsText)
$wb.Close($false)

# Difference report
$wb = $xl.Workbooks.Open('D:\Rasa_Lanka\data\recipes\RECIPE_DATA_DIFFERENCE_REPORT.xlsx', 0, $true)
$ws = $wb.Worksheets.Item('Workbook_Inventory')
$n = $ws.UsedRange.Rows.Count - 1
$blankHashes = 0
for ($r = 0; $r -lt $n; $r++) {
  $row = $r + 2
  $h = [string]$ws.Cells.Item($row, 5).Value2
  if ($h.Trim() -eq '') { $blankHashes++ }
}
Write-Output ("Workbook_Inventory rows={0} blankHashes={1}" -f $n, $blankHashes)
foreach ($sh in @('Summary','Category_vs_Master','Recipe_Field_Diffs','Ingredient_Diffs','Consolidated_Recipes','Consolidated_Ingredients','Structure_Diffs','Time_Summary_Diffs','Data_Quality')) {
  $ws = $wb.Worksheets.Item($sh)
  Write-Output ("  {0} dataRows={1}" -f $sh, ($ws.UsedRange.Rows.Count - 1))
}
$wb.Close($false)

$xl.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($xl) | Out-Null
Write-Output ("VALIDATION ISSUES: {0}" -f $issues.Count)
$issues
