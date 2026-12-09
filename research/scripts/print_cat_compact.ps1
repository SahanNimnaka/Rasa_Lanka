param([string]$SpecList)
$Specs = $SpecList -split '\s*,\s*' | Where-Object { $_ -ne '' }
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$cat = @{}; (Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $cat[$_.recipe_id] = $_ }
foreach ($spec in $Specs) {
  $r = $cat[$spec]
  if (-not $r) { continue }
  Write-Output ("### {0} | {1} | {2}" -f $r.recipe_id, $r.title, $r.recipe_type)
  Write-Output ("Source: {0} | yield {1} | times {2}/{3}/{4} | desc: {5}" -f $r.source_url, $r.yield_people, $r.prep_min, $r.cook_min, $r.total_min, $r.description)
  Write-Output ("Ingredients ({0}): {1}" -f $r.ingredients.Count, (($r.ingredients | ForEach-Object { '{0} {1} {2}' -f $_.name, $_.orig_qty, $_.orig_unit }) -join '; '))
  Write-Output ("Steps ({0}): {1}" -f $r.steps, $r.steps)
  Write-Output ""
}
