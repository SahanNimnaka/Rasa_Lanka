$ErrorActionPreference = 'Stop'
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$all = Get-Content (Join-Path $models 'all_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$ma = @{}; foreach ($r in $mas) { $ma[$r.recipe_id] = $r }
$aa = @{}; foreach ($r in $all) { $aa[$r.recipe_id] = $r }

Write-Output ("master ids={0} all ids={1}" -f $ma.Count, $aa.Count)
$missing = @($ma.Keys | Where-Object { -not $aa.ContainsKey($_) })
$extra = @($aa.Keys | Where-Object { -not $ma.ContainsKey($_) })
Write-Output ("ids only in master: " + ($missing -join ','))
Write-Output ("ids only in all: " + ($extra -join ','))

$recipeFieldDiffs = New-Object System.Collections.ArrayList
$paired = 0
foreach ($id in ($ma.Keys | Sort-Object)) {
  if (-not $aa.ContainsKey($id)) { continue }
  $m = $ma[$id]; $a = $aa[$id]; $paired++
  $fields = [ordered]@{
    title = @($m.title, $a.title)
    main_ingredient = @($m.main_ingredient, $a.main_ingredient)
    description = @($m.description, $a.description)
    prep_min = @([string]$m.prep_min, [string]$a.prep_min)
    cook_min = @([string]$m.cook_min, [string]$a.cook_min)
    total_min = @([string]$m.total_min, [string]$a.total_min)
    yield_people = @([string]$m.yield_people, [string]$a.yield_people)
    method_paragraph = @($m.method_paragraph, $a.method_paragraph)
    source_id = @($m.source_id, $a.source_id)
    source_title = @($m.source.source_title, $a.source_title)
    source_url = @($m.source.source_url, $a.source_url)
    ingredient_count = @([string]$m.ingredients.Count, [string]$a.ingredients.Count)
  }
  foreach ($f in $fields.Keys) {
    if ($fields[$f][0] -ne $fields[$f][1]) {
      [void]$recipeFieldDiffs.Add([pscustomobject]@{ recipe_id=$id; field=$f; master=$fields[$f][0]; all_ingredients=$fields[$f][1] })
    }
  }
}
Write-Output ("paired recipes={0}; recipe-level field differences={1}" -f $paired, $recipeFieldDiffs.Count)
$recipeFieldDiffs | Group-Object field | Select-Object Name, Count | Format-Table -AutoSize | Out-String -Width 120

$ingDiffs = New-Object System.Collections.ArrayList
foreach ($id in ($ma.Keys | Sort-Object)) {
  if (-not $aa.ContainsKey($id)) { continue }
  $mi = @($ma[$id].ingredients); $ai = @($aa[$id].ingredients)
  $n = [Math]::Max($mi.Count, $ai.Count)
  for ($i = 0; $i -lt $n; $i++) {
    $m = if ($i -lt $mi.Count) { $mi[$i] } else { $null }
    $a = if ($i -lt $ai.Count) { $ai[$i] } else { $null }
    if ($null -eq $m -or $null -eq $a) {
      $mv = 'present'; if ($null -eq $m) { $mv = 'absent' }
      $av = 'present'; if ($null -eq $a) { $av = 'absent' }
      [void]$ingDiffs.Add([pscustomobject]@{ recipe_id=$id; seq=$i+1; field='row_missing'; master=$mv; all_ingredients=$av })
      continue
    }
    foreach ($f in @('name','orig_qty','orig_unit','preparation','required','notes','per_person_calc','per_person_unit','approved_qty','approved_unit','is_main')) {
      if (([string]$m[$f]) -ne ([string]$a[$f])) {
        [void]$ingDiffs.Add([pscustomobject]@{ recipe_id=$id; seq=$i+1; field=$f; master=[string]$m[$f]; all_ingredients=[string]$a[$f] })
      }
    }
  }
}
Write-Output ("ingredient row field differences={0}" -f $ingDiffs.Count)
$ingDiffs | Group-Object field | Select-Object Name, Count | Format-Table -AutoSize | Out-String -Width 120

$out = [ordered]@{
  recipeFieldDiffs = $recipeFieldDiffs
  ingredientFieldDiffs = $ingDiffs
}
$out | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 'D:\Rasa_Lanka\research\datasets\derived-models\consolidated_diff.json'

Write-Output "--- sample recipe-level diffs ---"
$recipeFieldDiffs | Select-Object -First 40 | Format-Table -AutoSize | Out-String -Width 200
Write-Output "--- sample ingredient diffs ---"
$ingDiffs | Select-Object -First 40 | Format-Table -AutoSize | Out-String -Width 200
