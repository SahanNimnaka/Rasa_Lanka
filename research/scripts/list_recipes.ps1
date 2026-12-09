$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$cat = Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Output "===== CATEGORY WORKBOOK RECIPES ====="
foreach ($r in $cat) {
  Write-Output ("{0}`t{1}`t{2}`t{3} ing`t{4} serv`t{5}/{6}/{7} min`t{8}`t{9}" -f $r.recipe_id, $r.workbook, $r.title, $r.ingredients.Count, $r.yield_people, $r.prep_min, $r.cook_min, $r.total_min, $r.source_id, $r.source_url)
}
Write-Output ""
Write-Output "===== MASTER RECIPES ====="
foreach ($r in $mas) {
  Write-Output ("{0}`t{1}`t{2}`t{3} ing`t{4} serv`t{5}/{6}/{7} min`t{8}`t{9}" -f $r.recipe_id, $r.recipe_category, $r.title, $r.ingredients.Count, $r.yield_people, $r.prep_min, $r.cook_min, $r.total_min, $r.source_id, $r.source.url)
}
