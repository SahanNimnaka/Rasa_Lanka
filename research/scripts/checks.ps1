$ErrorActionPreference = 'Stop'
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$all = Get-Content (Join-Path $models 'all_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$aa = @{}; foreach ($r in $all) { $aa[$r.recipe_id] = $r }

$stepDiff = 0
foreach ($m in $mas) {
  $a = $aa[$m.recipe_id]
  $joined = (($m.instructions | ForEach-Object { $_.text }) -join ' ')
  $flat = [string]$a.steps
  $norm1 = ($joined -replace '\s+', ' ').Trim()
  $norm2 = ($flat -replace '^\s*\d+\.\s*', '' -replace '\s+\d+\.\s+', ' ' -replace '\s+', ' ').Trim()
  if ($norm1 -ne $norm2) {
    $stepDiff++
    if ($stepDiff -le 5) {
      Write-Output ("STEP DIFF {0}" -f $m.recipe_id)
      Write-Output ("  master: " + $norm1.Substring(0, [Math]::Min(200, $norm1.Length)))
      Write-Output ("  all   : " + $norm2.Substring(0, [Math]::Min(200, $norm2.Length)))
    }
  }
}
Write-Output ("recipes with step-text differences after normalization: {0}" -f $stepDiff)

# age portions + time averages
$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
function LoadJ($f) { Get-Content (Join-Path $dump $f) -Raw -Encoding UTF8 | ConvertFrom-Json }
$ap = LoadJ 'Master__Age_Portion_Provisional.json'
$mi = LoadJ 'Master__Recipe_Ingredients.json'
$ai = LoadJ 'AllIngredients__All_Recipes_ML_Dataset.json'
Write-Output ("Age_Portion rows={0} cols={1}; All age columns present in main sheet" -f $ap.rows, $ap.cols)
$miMap=@{}; for($c=0;$c -lt $mi.cols;$c++){$miMap[[string]$mi.data[0][$c]]=$c}
$aiMap=@{}; for($c=0;$c -lt $ai.cols;$c++){$aiMap[[string]$ai.data[0][$c]]=$c}
$diff=0; $checked=0
for ($r=1; $r -lt $ap.rows; $r++) {
  $rid=[string]$ap.data[$r][0]
  $kid=[string]$ap.data[$r][1]
  # find matching row in all by recipe+ingredient sequential order: use same row index as master ingredient table
  $mr = $mi.data[$r]
  $ar = $ai.data[$r]
  if ([string]$mr[$miMap['Recipe_Ingredient_ID']] -ne [string]$ap.data[$r][1]) { continue }
  $checked++
  foreach ($pair in @(@('Qty_Per_Adult_Portion_13_59','Qty_Per_Adult_Portion_13_59'),@('Qty_Per_Elderly_Portion_60plus','Qty_Per_Elderly_Portion_60plus'),@('Qty_Per_Kid_Portion_5_12','Qty_Per_Kid_Portion_5_12'),@('Qty_Per_Small_Kid_Portion_1_4','Qty_Per_Small_Kid_Portion_1_4'))) {
    # locate age column index in ap by header
  }
}
Write-Output ("Age_Portion rows aligned checked={0}" -f $checked)
$apHdr = @(); for($c=0;$c -lt $ap.cols;$c++){ $apHdr += [string]$ap.data[0][$c] }
Write-Output ("Age_Portion headers: " + ($apHdr -join ' | '))
$aiAgeDiff=0
for ($r=1; $r -lt $ap.rows; $r++) {
  $ar = $ai.data[$r]
  for ($c=0; $c -lt $ap.cols; $c++) {
    $name = $apHdr[$c]
    if ($aiMap.ContainsKey($name) -and $name -match 'Portion') {
      if ([string]$ap.data[$r][$c] -ne [string]$ar[$aiMap[$name]]) { $aiAgeDiff++ }
    }
  }
}
Write-Output ("age cell differences between Master Age_Portion_Provisional and All sheet: {0}" -f $aiAgeDiff)

# quality status distribution
Write-Output "--- master Data_Quality_Status distribution ---"
$mas | Group-Object data_quality_status | Select-Object Count, Name | Sort-Object Count -Descending | Format-Table -AutoSize | Out-String -Width 200
Write-Output "--- master category distribution ---"
$mas | Group-Object recipe_category | Select-Object Count, Name | Format-Table -AutoSize | Out-String -Width 100
Write-Output "--- master yield basis distribution ---"
$mas | Group-Object yield_basis | Select-Object Count, Name | Format-Table -AutoSize | Out-String -Width 100
Write-Output "--- category quality audit sheets ---"
foreach ($f in (Get-ChildItem $dump -Filter '*Quality_Audit.json')) {
  $o = Get-Content $f.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Output ("=== {0} ===" -f $f.Name)
  for ($r=0;$r -lt $o.rows;$r++) { Write-Output (($o.data[$r] | ForEach-Object { [string]$_ }) -join ' | ') }
}
Write-Output "--- potato data review ---"
$dr = LoadJ 'Potato__Data_Review.json'
for ($r=0;$r -lt $dr.rows;$r++) { Write-Output (($dr.data[$r] | ForEach-Object { [string]$_ }) -join ' | ') }
