param([string]$SpecList)
$Specs = $SpecList -split '\s*,\s*' | Where-Object { $_ -ne '' }
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$mas = @{}; (Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $mas[$_.recipe_id] = $_ }
foreach ($spec in $Specs) {
  $r = $mas[$spec]
  if (-not $r) { continue }
  Write-Output ("### {0} | {1} | {2}" -f $r.recipe_id, $r.title, $r.subcategory)
  Write-Output ("Source: {0} | yield {1} ({2}) | times {3}/{4}/{5} | desc: {6}" -f $r.source.source_url, $r.yield_people, $r.yield_basis, $r.prep_min, $r.cook_min, $r.total_min, $r.description)
  Write-Output ("Ingredients ({0}): {1}" -f $r.ingredients.Count, (($r.ingredients | ForEach-Object { '{0} {1}' -f $_.name, $(if ($_.orig_qty -ne '') { '[' + $_.orig_qty + ' ' + $_.orig_unit + ']' } else { '' }) }) -join '; '))
  Write-Output ("Steps: {0} | Step1: {1}" -f $r.instructions.Count, $(if ($r.instructions.Count -gt 0) { $r.instructions[0].text } else { '' }))
  Write-Output ""
}
