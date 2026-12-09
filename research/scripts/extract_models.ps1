$ErrorActionPreference = 'Stop'
$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
$outDir = 'D:\Rasa_Lanka\research\datasets\derived-models'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

function Load-Sheet([string]$prefix, [string]$sheet) {
  $p = Join-Path $dump ("{0}__{1}.json" -f $prefix, ($sheet -replace '[\\/:*?"<>|]', '_'))
  Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json
}
function Col-Map($obj) {
  $m = @{}
  for ($c = 0; $c -lt $obj.cols; $c++) { $m[[string]$obj.data[0][$c]] = $c }
  return $m
}
function Val($row, $map, [string]$col) {
  if (-not $map.ContainsKey($col)) { return $null }
  return $row[$map[$col]]
}
function S($v) { if ($null -eq $v) { return '' } return ([string]$v).Trim() }
function NumOrNull($v) {
  if ($null -eq $v -or ([string]$v).Trim() -eq '') { return $null }
  $d = 0.0
  if ([double]::TryParse(([string]$v).Trim(), [ref]$d)) { return $d }
  return ([string]$v).Trim()
}

# ---------- category workbooks ----------
$cats = [ordered]@{
 'Brinjal'   = 'Brinjal_ML_Dataset'
 'Chicken'   = 'Chicken_ML_Dataset'
 'Fish'      = 'Fish_ML_Dataset'
 'Jackfruit' = 'Jackfruit_ML_Dataset'
 'Parippu'   = 'Parippu_ML_Dataset'
 'Polos'     = 'Polos_ML_Dataset'
 'Potato'    = 'Potato_ML_Dataset'
 'Pumpkin'   = 'Pumpkin_ML_Dataset'
}
$catRecipes = New-Object System.Collections.ArrayList
foreach ($k in $cats.Keys) {
  $obj = Load-Sheet $k $cats[$k]
  $m = Col-Map $obj
  $byId = [ordered]@{}
  for ($r = 1; $r -lt $obj.rows; $r++) {
    $row = $obj.data[$r]
    $id = S (Val $row $m 'Recipe_ID')
    if ($id -eq '') { continue }
    if (-not $byId.Contains($id)) {
      $byId[$id] = [ordered]@{
        workbook = $k
        workbookFile = $obj.workbookFile
        sheet = $obj.sheet
        rowStart = $r + 1
        recipe_id = $id
        title = S (Val $row $m 'Recipe_Name')
        main_ingredient = S (Val $row $m 'Main_Ingredient')
        recipe_type = S (Val $row $m 'Recipe_Type')
        cooking_variation = S (Val $row $m 'Cooking_Variation')
        region = S (Val $row $m 'Region')
        description = S (Val $row $m 'Recipe_Description')
        prep_min = NumOrNull (Val $row $m 'Preparation_Time_Min')
        cook_min = NumOrNull (Val $row $m 'Cooking_Time_Min')
        total_min = NumOrNull (Val $row $m 'Total_Time_Min')
        yield_people = NumOrNull (Val $row $m 'Source_Yield_People')
        method_paragraph = S (Val $row $m 'Cooking_Method_Paragraph')
        steps = S (Val $row $m 'Cooking_Steps_Ordered')
        source_id = S (Val $row $m 'Source_ID')
        source_title = S (Val $row $m 'Source_Title')
        source_url = S (Val $row $m 'Source_URL')
        data_quality_status = S (Val $row $m 'Data_Quality_Status')
        ingredients = (New-Object System.Collections.ArrayList)
      }
    }
    $rec = $byId[$id]
    [void]$rec.ingredients.Add([ordered]@{
      row = $r + 1
      ingredient_id = S (Val $row $m 'Ingredient_ID')
      name = S (Val $row $m 'Ingredient_Name')
      category = S (Val $row $m 'Ingredient_Category')
      is_main = S (Val $row $m 'Is_Main_Ingredient')
      orig_qty = S (Val $row $m 'Original_Quantity')
      orig_unit = S (Val $row $m 'Original_Unit')
      per_person_calc = S (Val $row $m 'Quantity_Per_Person_Calculated')
      per_person_unit = S (Val $row $m 'Per_Person_Unit')
      approved_qty = S (Val $row $m 'Approved_Quantity_Per_Person')
      approved_unit = S (Val $row $m 'Approved_Unit')
      preparation = S (Val $row $m 'Ingredient_Preparation')
      required = S (Val $row $m 'Required_or_Optional')
      notes = S (Val $row $m 'Ingredient_Notes')
    })
  }
  foreach ($id in $byId.Keys) { [void]$catRecipes.Add($byId[$id]) }
}
$catRecipes | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 (Join-Path $outDir 'category_recipes.json')
Write-Host ("category recipes: {0}" -f $catRecipes.Count)

# ---------- master ----------
$mrObj = Load-Sheet 'Master' 'Recipes'; $mr = Col-Map $mrObj
$miObj = Load-Sheet 'Master' 'Recipe_Ingredients'; $mi = Col-Map $miObj
$mnObj = Load-Sheet 'Master' 'Recipe_Instructions'; $mn = Col-Map $mnObj
$msObj = Load-Sheet 'Master' 'Recipe_Sources'; $ms = Col-Map $msObj

$ingByRecipe = @{}
for ($r = 1; $r -lt $miObj.rows; $r++) {
  $row = $miObj.data[$r]
  $rid = S (Val $row $mi 'Recipe_ID')
  if ($rid -eq '') { continue }
  if (-not $ingByRecipe.ContainsKey($rid)) { $ingByRecipe[$rid] = New-Object System.Collections.ArrayList }
  [void]$ingByRecipe[$rid].Add([ordered]@{
    row = $r + 1
    recipe_ingredient_id = S (Val $row $mi 'Recipe_Ingredient_ID')
    ingredient_id = S (Val $row $mi 'Ingredient_ID')
    name = S (Val $row $mi 'Ingredient_Name')
    name_as_written = S (Val $row $mi 'Ingredient_Name_As_Written')
    role = S (Val $row $mi 'Ingredient_Role')
    category = S (Val $row $mi 'Ingredient_Category')
    is_main = S (Val $row $mi 'Is_Main_Ingredient')
    orig_qty = S (Val $row $mi 'Original_Quantity')
    orig_unit = S (Val $row $mi 'Original_Unit')
    quantity_type = S (Val $row $mi 'Quantity_Type')
    qty_min = S (Val $row $mi 'Quantity_Min')
    qty_max = S (Val $row $mi 'Quantity_Max')
    std_qty = S (Val $row $mi 'Standard_Quantity')
    std_unit = S (Val $row $mi 'Standard_Unit')
    yield_people = S (Val $row $mi 'Source_Yield_People')
    per_person_calc = S (Val $row $mi 'Quantity_Per_Person_Calculated')
    per_person_unit = S (Val $row $mi 'Per_Person_Unit')
    calc_status = S (Val $row $mi 'Calculation_Status')
    approved_qty = S (Val $row $mi 'Approved_Quantity_Per_Person')
    approved_unit = S (Val $row $mi 'Approved_Unit')
    preparation = S (Val $row $mi 'Ingredient_Preparation')
    required = S (Val $row $mi 'Required_or_Optional')
    notes = S (Val $row $mi 'Ingredient_Notes')
    validation = S (Val $row $mi 'Validation_Status')
  })
}
$insByRecipe = @{}
for ($r = 1; $r -lt $mnObj.rows; $r++) {
  $row = $mnObj.data[$r]
  $rid = S (Val $row $mn 'Recipe_ID')
  if ($rid -eq '') { continue }
  if (-not $insByRecipe.ContainsKey($rid)) { $insByRecipe[$rid] = New-Object System.Collections.ArrayList }
  [void]$insByRecipe[$rid].Add([ordered]@{
    instruction_id = S (Val $row $mn 'Instruction_ID')
    step = S (Val $row $mn 'Step_Number')
    text = S (Val $row $mn 'Instruction_Text')
    est_time = S (Val $row $mn 'Estimated_Step_Time')
    notes = S (Val $row $mn 'Notes')
  })
}
$srcByRecipe = @{}
for ($r = 1; $r -lt $msObj.rows; $r++) {
  $row = $msObj.data[$r]
  $rid = S (Val $row $ms 'Recipe_ID')
  if ($rid -eq '') { continue }
  $srcByRecipe[$rid] = [ordered]@{
    source_id = S (Val $row $ms 'Source_ID')
    source_title = S (Val $row $ms 'Source_Title')
    source_url = S (Val $row $ms 'Source_URL')
    publisher = S (Val $row $ms 'Publisher')
    source_type = S (Val $row $ms 'Source_Type')
    access_status = S (Val $row $ms 'Access_Status')
    access_date = S (Val $row $ms 'Access_Date')
    access_method = S (Val $row $ms 'Access_Method')
    content_match_note = S (Val $row $ms 'Content_Match_Note')
    attribution_notes = S (Val $row $ms 'Attribution_Notes')
  }
}
$master = New-Object System.Collections.ArrayList
for ($r = 1; $r -lt $mrObj.rows; $r++) {
  $row = $mrObj.data[$r]
  $rid = S (Val $row $mr 'Recipe_ID')
  if ($rid -eq '') { continue }
  $rec = [ordered]@{
    workbook = 'Master'
    workbookFile = $mrObj.workbookFile
    sheet = 'Recipes'
    row = $r + 1
    recipe_id = $rid
    title = S (Val $row $mr 'Recipe_Name')
    main_ingredient = S (Val $row $mr 'Main_Ingredient')
    category_id = S (Val $row $mr 'Category_ID')
    recipe_category = S (Val $row $mr 'Recipe_Category')
    subcategory = S (Val $row $mr 'Recipe_Subcategory')
    cooking_method = S (Val $row $mr 'Cooking_Method')
    jackfruit_type = S (Val $row $mr 'Jackfruit_Type')
    secondary_main = S (Val $row $mr 'Secondary_Main_Ingredients')
    recipe_type = S (Val $row $mr 'Recipe_Type')
    cooking_variation = S (Val $row $mr 'Cooking_Variation')
    region = S (Val $row $mr 'Region')
    description = S (Val $row $mr 'Recipe_Description')
    prep_min = NumOrNull (Val $row $mr 'Preparation_Time_Min')
    prep_basis = S (Val $row $mr 'Prep_Time_Basis')
    cook_min = NumOrNull (Val $row $mr 'Cooking_Time_Min')
    cook_basis = S (Val $row $mr 'Cook_Time_Basis')
    total_min = NumOrNull (Val $row $mr 'Total_Time_Min')
    source_stated_total = NumOrNull (Val $row $mr 'Source_Stated_Total_Min')
    time_check = S (Val $row $mr 'Time_Check')
    time_notes = S (Val $row $mr 'Time_Notes')
    yield_people = NumOrNull (Val $row $mr 'Source_Yield_People')
    yield_text = S (Val $row $mr 'Source_Yield_Text')
    yield_basis = S (Val $row $mr 'Yield_Basis')
    method_paragraph = S (Val $row $mr 'Cooking_Method_Paragraph')
    paragraph_basis = S (Val $row $mr 'Paragraph_Basis')
    number_steps = NumOrNull (Val $row $mr 'Number_Of_Steps')
    number_ingredients = NumOrNull (Val $row $mr 'Number_Of_Ingredients')
    source_id = S (Val $row $mr 'Source_ID')
    data_quality_status = S (Val $row $mr 'Data_Quality_Status')
    expert_status = S (Val $row $mr 'Expert_Verification_Status')
    open_issue_ids = S (Val $row $mr 'Open_Issue_IDs')
    ingredients = (New-Object System.Collections.ArrayList)
    instructions = (New-Object System.Collections.ArrayList)
    source = $null
  }
  if ($ingByRecipe.ContainsKey($rid)) { $rec.ingredients = $ingByRecipe[$rid] }
  if ($insByRecipe.ContainsKey($rid)) { $rec.instructions = $insByRecipe[$rid] }
  if ($srcByRecipe.ContainsKey($rid)) { $rec.source = $srcByRecipe[$rid] }
  [void]$master.Add($rec)
}
$master | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 (Join-Path $outDir 'master_recipes.json')
Write-Host ("master recipes: {0}" -f $master.Count)

# ---------- all ingredients ----------
$arObj = Load-Sheet 'AllIngredients' 'All_Recipes_ML_Dataset'; $ar = Col-Map $arObj
$aiByRecipe = [ordered]@{}
for ($r = 1; $r -lt $arObj.rows; $r++) {
  $row = $arObj.data[$r]
  $rid = S (Val $row $ar 'Recipe_ID')
  if ($rid -eq '') { continue }
  if (-not $aiByRecipe.Contains($rid)) {
    $aiByRecipe[$rid] = [ordered]@{
      workbook = 'AllIngredients'
      workbookFile = $arObj.workbookFile
      sheet = $arObj.sheet
      recipe_id = $rid
      title = S (Val $row $ar 'Recipe_Name')
      main_ingredient = S (Val $row $ar 'Main_Ingredient')
      recipe_type = S (Val $row $ar 'Recipe_Type')
      cooking_variation = S (Val $row $ar 'Cooking_Variation')
      region = S (Val $row $ar 'Region')
      description = S (Val $row $ar 'Recipe_Description')
      prep_min = NumOrNull (Val $row $ar 'Preparation_Time_Min')
      cook_min = NumOrNull (Val $row $ar 'Cooking_Time_Min')
      total_min = NumOrNull (Val $row $ar 'Total_Time_Min')
      yield_people = NumOrNull (Val $row $ar 'Source_Yield_People')
      method_paragraph = S (Val $row $ar 'Cooking_Method_Paragraph')
      steps = S (Val $row $ar 'Cooking_Steps_Ordered')
      source_id = S (Val $row $ar 'Source_ID')
      source_title = S (Val $row $ar 'Source_Title')
      source_url = S (Val $row $ar 'Source_URL')
      data_quality_status = S (Val $row $ar 'Data_Quality_Status')
      dish_group = S (Val $row $ar 'Dish_Group')
      ingredients = (New-Object System.Collections.ArrayList)
    }
  }
  $rec = $aiByRecipe[$rid]
  [void]$rec.ingredients.Add([ordered]@{
    row = $r + 1
    ingredient_id = S (Val $row $ar 'Ingredient_ID')
    name = S (Val $row $ar 'Ingredient_Name')
    category = S (Val $row $ar 'Ingredient_Category')
    is_main = S (Val $row $ar 'Is_Main_Ingredient')
    orig_qty = S (Val $row $ar 'Original_Quantity')
    orig_unit = S (Val $row $ar 'Original_Unit')
    per_person_calc = S (Val $row $ar 'Quantity_Per_Person_Calculated')
    per_person_unit = S (Val $row $ar 'Per_Person_Unit')
    approved_qty = S (Val $row $ar 'Approved_Quantity_Per_Person')
    approved_unit = S (Val $row $ar 'Approved_Unit')
    preparation = S (Val $row $ar 'Ingredient_Preparation')
    required = S (Val $row $ar 'Required_or_Optional')
    notes = S (Val $row $ar 'Ingredient_Notes')
  })
}
$allArr = New-Object System.Collections.ArrayList
foreach ($k in $aiByRecipe.Keys) { [void]$allArr.Add($aiByRecipe[$k]) }
$allArr | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 (Join-Path $outDir 'all_recipes.json')
Write-Host ("all-ingredients recipes: {0}" -f $allArr.Count)
