$ErrorActionPreference = 'Stop'
$root = 'D:\Rasa_Lanka'
$d = Get-Content (Join-Path $root 'research\datasets\reconciliation\recon_data.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$cat = Get-Content (Join-Path $root 'research\datasets\derived-models\category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$mas = Get-Content (Join-Path $root 'research\datasets\derived-models\master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$io = Get-Content (Join-Path $root 'research\datasets\workbook-exports\Master__Ingredients.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$catById = @{}; foreach ($r in $cat) { $catById[$r.recipe_id] = $r }
$masById = @{}; foreach ($r in $mas) { $masById[$r.recipe_id] = $r }

$im = @{}; for ($c=0; $c -lt $io.cols; $c++) { $im[[string]$io.data[0][$c]] = $c }
$syn = @{}
function Add-Syn($k, $v) { $kk = ([string]$k).ToLower().Trim(); if ($kk -ne '' -and -not $syn.ContainsKey($kk)) { $syn[$kk] = $v } }
for ($r=1; $r -lt $io.rows; $r++) {
  $row = $io.data[$r]; $canon = [string]$row[$im['Canonical_Ingredient_Name']]
  if ($canon -eq '') { continue }
  Add-Syn $canon $canon
  $alts = [string]$row[$im['Alternative_Names']]
  if ($alts -and $alts -ne '-') { foreach ($a in ($alts -split ';')) { Add-Syn $a $canon } }
}
function Norm-Ing([string]$name) {
  $n = $name.ToLower().Trim(); if ($n -eq '') { return '' }
  if ($syn.ContainsKey($n)) { return $syn[$n].ToLower() }
  $n = $n -replace '\(.*?\)', ' '; $n = $n -replace '[^a-z0-9 ]', ' '; $n = $n -replace '\s+', ' '; $n = $n.Trim()
  $singular = ($n -split ' ' | ForEach-Object { if ($_ -match 'ies$') { $_ -replace 'ies$','y' } elseif ($_ -match '(oes|ches|shes|sses|xes)$') { $_ -replace 'es$','' } elseif ($_ -match '[a-z]s$' -and $_ -notmatch 'ss$') { $_ -replace 's$','' } else { $_ } }) -join ' '
  if ($syn.ContainsKey($singular)) { return $syn[$singular].ToLower() }
  if ($syn.ContainsKey($n)) { return $syn[$n].ToLower() }
  return $singular
}
function Jaccard($a, $b) {
  $sa = New-Object System.Collections.Generic.HashSet[string]; foreach ($x in $a) { if ($x -ne '') { [void]$sa.Add($x) } }
  $sb = New-Object System.Collections.Generic.HashSet[string]; foreach ($x in $b) { if ($x -ne '') { [void]$sb.Add($x) } }
  if ($sa.Count -eq 0 -and $sb.Count -eq 0) { return 0 }
  $inter = 0; foreach ($x in $sa) { if ($sb.Contains($x)) { $inter++ } }
  $union = $sa.Count + $sb.Count - $inter; if ($union -eq 0) { return 0 }
  return [math]::Round($inter / $union, 3)
}
function Title-Sim($a, $b) {
  $stop = @('sri','lankan','the','with','and','of','a','curry','recipe')
  $ta = ($a.ToLower() -replace '[^a-z0-9 ]',' ') -split '\s+' | Where-Object { $_ -ne '' -and $_ -notin $stop }
  $tb = ($b.ToLower() -replace '[^a-z0-9 ]',' ') -split '\s+' | Where-Object { $_ -ne '' -and $_ -notin $stop }
  return Jaccard $ta $tb
}

$fixCount = 0
foreach ($row in $d.identity) {
  if ($row.best_master_candidate -eq 'None' -or $row.best_master_candidate -eq '') { continue }
  $cr = $catById[$row.source_record_id]
  $mr = $masById[$row.best_master_candidate]
  $jm = Jaccard @($cr.ingredients | ForEach-Object { Norm-Ing $_.name }) @($mr.ingredients | ForEach-Object { Norm-Ing $_.name })
  $tm = Title-Sim $cr.title $mr.title
  $row.ingredient_jaccard = $jm
  $row.title_similarity = $tm

  $q = $row.quantity_unit_matches
  $ex = $row.exact_ingredient_rows
  if ($row.match_class -eq 'B') {
    $urlNote = if ($row.source_url_match -eq 'Exact') { '' } else { ' (after normalising www.)' }
    $row.evidence = "Same source URL$urlNote; title similarity=$tm; ingredient Jaccard=$jm; $q aligned ingredient rows have identical quantity+unit; $ex rows identical on all compared fields. Differences are title/type/description/method wording and metadata, not ingredient quantities."
  } elseif ($row.match_class -eq 'C') {
    $row.evidence = "Different source URL; same dish family; compared master candidate is $($mr.recipe_id) with ingredient Jaccard=$jm and title similarity=$tm. $q aligned rows match quantity+unit; recipe-level fields differ ($($row.recipe_field_differences) fields)."
  } elseif ($row.match_class -eq 'D') {
    $row.evidence = "Same ID only; different source URL and title; ingredient Jaccard against same-ID master $($mr.recipe_id) = $jm; $($row.ingredient_rows_source) vs $($row.ingredient_rows_master) ingredients; $($row.recipe_field_differences) recipe-level fields differ. The global top similarity candidate is $($row.global_top_candidate) (Jaccard=$($row.global_top_jaccard)) and is also a different recipe. This is an ID collision, not a retitle."
  }
  $fixCount++
}

foreach ($p in $d.pair_summary) {
  if ($p.master_id -eq 'None' -or $p.master_id -eq '') { continue }
  $cr = $catById[$p.category_id]
  $mr = $masById[$p.master_id]
  $p.ingredient_jaccard = Jaccard @($cr.ingredients | ForEach-Object { Norm-Ing $_.name }) @($mr.ingredients | ForEach-Object { Norm-Ing $_.name })
  $p.title_similarity = Title-Sim $cr.title $mr.title
}

$d | ConvertTo-Json -Depth 10 | Set-Content -Encoding UTF8 (Join-Path $root 'research\datasets\reconciliation\recon_data.json')
Write-Output ("Identity metric rows fixed={0}; pair rows updated={1}" -f $fixCount, $d.pair_summary.Count)
$d.identity | Where-Object { $_.source_record_id -in @('POT-003','POT-004','CHI-001','PAR-001','POL-001','PUM-002') } | ForEach-Object { "{0} {1}: J={2} T={3} master={4}" -f $_.source_record_id,$_.match_class,$_.ingredient_jaccard,$_.title_similarity,$_.best_master_candidate }
