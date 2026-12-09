$ErrorActionPreference = 'Stop'
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$cat = Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json

Write-Output "===== CATEGORY RECIPE DATA-QUALITY STATS ====="
$totRows = 0
foreach ($r in $cat) {
  $totRows += $r.ingredients.Count
  $prep = 0.0; $cook = 0.0; $total = 0.0
  $hasPrep = [double]::TryParse([string]$r.prep_min, [ref]$prep)
  $hasCook = [double]::TryParse([string]$r.cook_min, [ref]$cook)
  $hasTotal = [double]::TryParse([string]$r.total_min, [ref]$total)
  $sum = 0.0; if ($hasPrep) { $sum += $prep }; if ($hasCook) { $sum += $cook }
  $numPp = 0; $textPp = 0; $unquant = 0
  foreach ($i in $r.ingredients) {
    $d = 0.0
    if ([double]::TryParse([string]$i.per_person_calc, [ref]$d)) { $numPp++ } else { $textPp++ }
    if ($i.orig_qty -match '(?i)to taste|as needed|unspecified|not quantified|not fully visible|generous|a little|pinch') { $unquant++ }
  }
  Write-Output ("{0} | total {1} vs prep+cook {2} | diff {3} | ing {4} | numericPP {5} textPP {6} | unquant {7} | yield {8}" -f `
    $r.recipe_id, $r.total_min, $sum, ($total - $sum), $r.ingredients.Count, $numPp, $textPp, $unquant, $r.yield_people)
}
Write-Output ("TOTAL category ingredient rows: {0}" -f $totRows)

Write-Output ""
Write-Output "===== MASTER DATA-QUALITY STATS ====="
$badTime = 0; $badIngCount = 0; $badStepCount = 0; $dupPairs = 0; $blankQty = 0; $ranged = 0; $unquant = 0
foreach ($r in $mas) {
  $prep = 0.0; $cook = 0.0; $total = 0.0
  [double]::TryParse([string]$r.prep_min, [ref]$prep) | Out-Null
  [double]::TryParse([string]$r.cook_min, [ref]$cook) | Out-Null
  [double]::TryParse([string]$r.total_min, [ref]$total) | Out-Null
  if ([math]::Abs(($prep + $cook) - $total) -gt 0.01) { $badTime++; Write-Output ("  TIME MISMATCH {0}: {1}+{2}!={3}" -f $r.recipe_id, $prep, $cook, $total) }
  if ($r.number_ingredients -ne $r.ingredients.Count) { $badIngCount++; Write-Output ("  ING COUNT {0}: stated {1} actual {2}" -f $r.recipe_id, $r.number_ingredients, $r.ingredients.Count) }
  if ($r.number_steps -ne $r.instructions.Count) { $badStepCount++; Write-Output ("  STEP COUNT {0}: stated {1} actual {2}" -f $r.recipe_id, $r.number_steps, $r.instructions.Count) }
  $seen = @{}
  foreach ($i in $r.ingredients) {
    $key = ([string]$i.ingredient_id)
    if ($key -ne '' -and $seen.ContainsKey($key)) { $dupPairs++; Write-Output ("  DUP INGREDIENT PAIR {0}: {1} ({2})" -f $r.recipe_id, $i.name, $key) }
    if ($key -ne '') { $seen[$key] = $true }
    if ($i.quantity_type -eq 'Range' -or $i.quantity_type -eq 'Approximate') { $ranged++ }
    if ($i.quantity_type -match 'To taste|As needed|Not quantified') { $unquant++ }
    if ([string]$i.orig_qty -eq '') { $blankQty++ }
  }
}
Write-Output ("master time mismatches={0}; ingredient-count mismatches={1}; step-count mismatches={2}; duplicate ingredient pairs within recipe={3}; range qty rows={4}; unquantified rows={5}; blank orig qty={6}" -f $badTime,$badIngCount,$badStepCount,$dupPairs,$ranged,$unquant,$blankQty)
Write-Output ("master totals: recipes={0}, ingredient rows={1}, instruction rows={2}, fish recipes={3}, dhal recipes={4}, jackfruit recipes={5}" -f $mas.Count, ($mas | ForEach-Object { $_.ingredients.Count } | Measure-Object -Sum).Sum, ($mas | ForEach-Object { $_.instructions.Count } | Measure-Object -Sum).Sum, @($mas | Where-Object { $_.recipe_category -match 'fish' }).Count, @($mas | Where-Object { $_.recipe_category -match 'dhal' }).Count, @($mas | Where-Object { $_.recipe_category -match 'jackfruit' }).Count)

Write-Output ""
Write-Output "===== CATEGORY SOURCE URL UNIQUENESS ====="
$cat | Group-Object source_url | Where-Object { $_.Count -gt 1 } | ForEach-Object { Write-Output ("  DUPLICATE URL: {0} => {1}" -f $_.Name, (($_.Group | ForEach-Object { $_.workbook + ':' + $_.recipe_id }) -join ', ')) }
Write-Output "===== MASTER SOURCE URL UNIQUENESS ====="
$mas | Group-Object { $_.source.source_url } | Where-Object { $_.Count -gt 1 } | ForEach-Object { Write-Output ("  DUPLICATE URL: {0} => {1}" -f $_.Name, (($_.Group | ForEach-Object { $_.recipe_id }) -join ', ')) }
Write-Output "===== CROSS-SET SOURCE URL MATCHES ====="
$murl = @{}; foreach ($r in $mas) { $u = ([string]$r.source.source_url).TrimEnd('/').ToLower(); if ($u -ne '') { $murl[$u] = $r.recipe_id } }
foreach ($r in $cat) {
  $u = ([string]$r.source_url).TrimEnd('/').ToLower()
  if ($u -ne '' -and $murl.ContainsKey($u)) { Write-Output ("  {0}:{1} => master {2}  [{3}]" -f $r.workbook, $r.recipe_id, $murl[$u], $u) }
}
