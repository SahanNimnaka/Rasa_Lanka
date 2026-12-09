param([string]$SpecList)
$Specs = $SpecList -split '\s*,\s*' | Where-Object { $_ -ne '' }
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$cat = @{}; (Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $cat[$_.workbook + ':' + $_.recipe_id] = $_ }
$mas = @{}; (Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $mas[$_.recipe_id] = $_ }
$all = @{}; (Get-Content (Join-Path $models 'all_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $all[$_.recipe_id] = $_ }

foreach ($spec in $Specs) {
  $r = $null
  if ($spec.StartsWith('cat:')) { $r = $cat[$spec.Substring(4)] }
  elseif ($spec.StartsWith('master:')) { $r = $mas[$spec.Substring(7)] }
  elseif ($spec.StartsWith('all:')) { $r = $all[$spec.Substring(4)] }
  if (-not $r) { Write-Output ("NOT FOUND: " + $spec); continue }
  Write-Output ("================ {0} ================" -f $spec)
  if ($spec.StartsWith('master:')) {
    Write-Output ("ID: {0} | Title: {1}" -f $r.recipe_id, $r.title)
    Write-Output ("Category: {0} / {1} / {2} | JackfruitType: {3} | Method: {4}" -f $r.recipe_category, $r.subcategory, $r.recipe_type, $r.jackfruit_type, $r.cooking_method)
    Write-Output ("Times: prep {0} ({1}) | cook {2} ({3}) | total {4} | source stated {5} | check {6}" -f $r.prep_min, $r.prep_basis, $r.cook_min, $r.cook_basis, $r.total_min, $r.source_stated_total, $r.time_check)
    Write-Output ("Yield: {0} people | text '{1}' | basis {2}" -f $r.yield_people, $r.yield_text, $r.yield_basis)
    Write-Output ("Description: {0}" -f $r.description)
    Write-Output ("Paragraph basis: {0} | steps {1} | ingredients {2}" -f $r.paragraph_basis, $r.number_steps, $r.number_ingredients)
    Write-Output ("Source: {0} | {1} | {2}" -f $r.source.source_id, $r.source.source_title, $r.source.source_url)
    Write-Output ("Source match note: {0}" -f $r.source.content_match_note)
    Write-Output ("Status: {0} | expert: {1} | open issues: {2}" -f $r.data_quality_status, $r.expert_status, $r.open_issue_ids)
    Write-Output "INGREDIENTS:"
    foreach ($i in $r.ingredients) {
      Write-Output ("  {0}. {1} | {2} {3} | std {4} {5} | type {6} | pp {7} {8} | role {9} | prep: {10} | {11} | notes: {12}" -f $i.recipe_ingredient_id, $i.name, $i.orig_qty, $i.orig_unit, $i.std_qty, $i.std_unit, $i.quantity_type, $i.per_person_calc, $i.per_person_unit, $i.role, $i.preparation, $i.required, $i.notes)
    }
    Write-Output "INSTRUCTIONS:"
    foreach ($s in $r.instructions) { Write-Output ("  Step {0}: {1}" -f $s.step, $s.text) }
  } else {
    Write-Output ("ID: {0} | Title: {1}" -f $r.recipe_id, $r.title)
    Write-Output ("Main ingredient: {0} | type: {1} | variation: {2} | region: {3}" -f $r.main_ingredient, $r.recipe_type, $r.cooking_variation, $r.region)
    Write-Output ("Times: prep {0} | cook {1} | total {2} | yield {3}" -f $r.prep_min, $r.cook_min, $r.total_min, $r.yield_people)
    Write-Output ("Description: {0}" -f $r.description)
    Write-Output ("Source: {0} | {1} | {2}" -f $r.source_id, $r.source_title, $r.source_url)
    Write-Output ("Quality: {0} | dish group: {1}" -f $r.data_quality_status, $r.dish_group)
    Write-Output "INGREDIENTS:"
    foreach ($i in $r.ingredients) {
      Write-Output ("  {0}. {1} | {2} {3} | pp {4} {5} | prep: {6} | {7} | notes: {8}" -f $i.ingredient_id, $i.name, $i.orig_qty, $i.orig_unit, $i.per_person_calc, $i.per_person_unit, $i.preparation, $i.required, $i.notes)
    }
    Write-Output ("STEPS: {0}" -f $r.steps)
  }
  Write-Output ""
}
