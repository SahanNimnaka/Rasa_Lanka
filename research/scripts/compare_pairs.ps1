$ErrorActionPreference = 'Stop'
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$cat = @{}; (Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $cat[$_.recipe_id] = $_ }
$mas = @{}; (Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { $mas[$_.recipe_id] = $_ }

$pairs = @(
  @('BRI-001','BRI-001'), @('BRI-002','BRI-002'), @('BRI-003','BRI-003'),
  @('POT-003','POT-004'), @('POT-004','POT-006'),
  @('CHI-001','CHI-001'), @('CHI-002','CHI-002'),
  @('JAC-001','JAC-001'), @('JAC-002','JAC-002'),
  @('POT-001','POT-001'), @('POT-002','POT-002'), @('POT-005','POT-005'),
  @('PUM-001','PUM-001'), @('PUM-002','PUM-002'),
  @('PAR-001','DHA-003'), @('PAR-002','DHA-004'), @('POL-001','JAC-001')
)

function N([string]$s) { if ($null -eq $s) { return '' }; return (($s -replace '\s+',' ').Trim()) }
function Eq($a,$b) { return (N ([string]$a)) -eq (N ([string]$b)) }

$out = New-Object System.Collections.ArrayList

foreach ($p in $pairs) {
  $cr = $cat[$p[0]]; $mr = $mas[$p[1]]
  $rec = [ordered]@{
    category_file = $cr.workbook
    category_id = $cr.recipe_id
    category_title = $cr.title
    master_id = $mr.recipe_id
    master_title = $mr.title
    recipe_fields = New-Object System.Collections.ArrayList
    ingredient_field_diffs = New-Object System.Collections.ArrayList
    ingredient_name_diffs = New-Object System.Collections.ArrayList
    ingredient_count_category = $cr.ingredients.Count
    ingredient_count_master = $mr.ingredients.Count
    steps_count_category = $cr.steps
    steps_count_master = $mr.instructions.Count
  }

  $fieldPairs = @(
    @('Title', $cr.title, $mr.title),
    @('Main ingredient', $cr.main_ingredient, $mr.main_ingredient),
    @('Recipe type', $cr.recipe_type, $mr.recipe_type),
    @('Cooking variation', $cr.cooking_variation, $mr.cooking_variation),
    @('Region', $cr.region, $mr.region),
    @('Description', $cr.description, $mr.description),
    @('Prep minutes', $cr.prep_min, $mr.prep_min),
    @('Cook minutes', $cr.cook_min, $mr.cook_min),
    @('Total minutes', $cr.total_min, $mr.total_min),
    @('Yield (people)', $cr.yield_people, $mr.yield_people),
    @('Method paragraph', $cr.method_paragraph, $mr.method_paragraph),
    @('Source title', $cr.source_title, $mr.source.source_title),
    @('Source URL', $cr.source_url, $mr.source.source_url)
  )
  foreach ($f in $fieldPairs) {
    $same = Eq $f[1] $f[2]
    if (-not $same) {
      [void]$rec.recipe_fields.Add([ordered]@{ field=$f[0]; category=$f[1]; master=$f[2] })
    }
  }

  # ingredient comparison: index-based pairing (original row order preserved by extractor)
  $cn = @($cr.ingredients | ForEach-Object { N $_.name })
  $mn = @($mr.ingredients | ForEach-Object { N $_.name_as_written })
  $cis = New-Object System.Collections.Generic.HashSet[string]
  foreach ($x in $cn) { [void]$cis.Add($x.ToLower()) }
  $mis = New-Object System.Collections.Generic.HashSet[string]
  foreach ($x in $mn) { [void]$mis.Add($x.ToLower()) }
  foreach ($x in $cis) { if (-not $mis.Contains($x)) { [void]$rec.ingredient_name_diffs.Add([ordered]@{ direction='only in category'; name=$x }) } }
  foreach ($x in $mis) { if (-not $cis.Contains($x)) { [void]$rec.ingredient_name_diffs.Add([ordered]@{ direction='only in master'; name=$x }) } }

  $max = [Math]::Max($cr.ingredients.Count, $mr.ingredients.Count)
  for ($i=0; $i -lt $max; $i++) {
    $ci = if ($i -lt $cr.ingredients.Count) { $cr.ingredients[$i] } else { $null }
    $mi = if ($i -lt $mr.ingredients.Count) { $mr.ingredients[$i] } else { $null }
    $diffs = New-Object System.Collections.ArrayList
    if ($null -eq $ci) { [void]$diffs.Add('missing in category') }
    elseif ($null -eq $mi) { [void]$diffs.Add('missing in master') }
    else {
      if (-not (Eq $ci.name $mi.name_as_written)) { [void]$diffs.Add(('name: cat="{0}" master="{1}"' -f $ci.name, $mi.name_as_written)) }
      if (-not (Eq $ci.orig_qty $mi.orig_qty)) { [void]$diffs.Add(('qty: cat="{0}" master="{1}"' -f $ci.orig_qty, $mi.orig_qty)) }
      if (-not (Eq $ci.orig_unit $mi.orig_unit)) { [void]$diffs.Add(('unit: cat="{0}" master="{1}"' -f $ci.orig_unit, $mi.orig_unit)) }
      if (-not (Eq $ci.preparation $mi.preparation)) { [void]$diffs.Add(('prep: cat="{0}" master="{1}"' -f $ci.preparation, $mi.preparation)) }
      if (-not (Eq $ci.required $mi.required)) { [void]$diffs.Add(('required: cat="{0}" master="{1}"' -f $ci.required, $mi.required)) }
      if (-not (Eq $ci.notes $mi.notes)) { [void]$diffs.Add(('notes: cat="{0}" master="{1}"' -f $ci.notes, $mi.notes)) }
    }
    if ($diffs.Count -gt 0) {
      [void]$rec.ingredient_field_diffs.Add([ordered]@{
        row = $i + 1
        category_name = if ($ci) { $ci.name } else { '' }
        master_name = if ($mi) { $mi.name_as_written } else { '' }
        diffs = ($diffs -join ' | ')
      })
    }
  }

  # instructions normalized comparison
  $catSteps = N (($cr.steps -replace '(?m)^\s*\d+\.\s*','' -replace '\s+\d+\.\s+',' '))
  $masSteps = N (($mr.instructions | ForEach-Object { $_.text }) -join ' ')
  $rec.instructions_identical = ($catSteps -eq $masSteps)
  if ($catSteps -ne $masSteps) {
    $rec.category_steps_text = $catSteps
    $rec.master_steps_text = $masSteps
  }

  $rec.category_field_count = $rec.recipe_fields.Count
  $rec.ingredient_diff_count = $rec.ingredient_field_diffs.Count
  [void]$out.Add($rec)
}

$out | ConvertTo-Json -Depth 8 | Set-Content -Encoding UTF8 'D:\Rasa_Lanka\research\datasets\reconciliation\pair_comparisons.json'
Write-Output ("Pairs compared: {0}" -f $out.Count)
foreach ($r in $out) {
  Write-Output ("{0}->{1} | recipe-field diffs={2} | ingredient diffs={3} | ing counts {4}/{5} | steps same={6} | name-set diffs={7}" -f $r.category_id,$r.master_id,$r.category_field_count,$r.ingredient_diff_count,$r.ingredient_count_category,$r.ingredient_count_master,$r.instructions_identical,$r.ingredient_name_diffs.Count)
}
