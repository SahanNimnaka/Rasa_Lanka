$ErrorActionPreference = 'Stop'
$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
$cat = Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json

# build synonym -> canonical map from master Ingredients sheet
$io = Get-Content (Join-Path $dump 'Master__Ingredients.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$im = @{}; for ($c=0;$c -lt $io.cols;$c++){ $im[[string]$io.data[0][$c]] = $c }
$syn = @{}
function Add-Syn($k,$v){ $kk = ([string]$k).ToLower().Trim(); if ($kk -ne '' -and -not $syn.ContainsKey($kk)) { $syn[$kk] = $v } }
for ($r=1;$r -lt $io.rows;$r++) {
  $row=$io.data[$r]
  $canon = [string]$row[$im['Canonical_Ingredient_Name']]
  if ($canon -eq '') { continue }
  Add-Syn $canon $canon
  $alts = [string]$row[$im['Alternative_Names']]
  if ($alts -and $alts -ne '-') {
    foreach ($a in ($alts -split ';')) { Add-Syn $a $canon }
  }
}
function Norm-Ing([string]$name) {
  $n = $name.ToLower().Trim()
  if ($n -eq '') { return '' }
  if ($syn.ContainsKey($n)) { return $syn[$n].ToLower() }
  $n = $n -replace '\(.*?\)', ' '
  $n = $n -replace '[^a-z0-9 ]', ' '
  $n = $n -replace '\s+', ' '
  $n = $n.Trim()
  $singular = ($n -split ' ' | ForEach-Object { if ($_ -match 'ies$') { $_ -replace 'ies$','y' } elseif ($_ -match '(oes|ches|shes|sses|xes)$') { $_ -replace 'es$','' } elseif ($_ -match '[a-z]s$' -and $_ -notmatch 'ss$') { $_ -replace 's$','' } else { $_ } }) -join ' '
  if ($syn.ContainsKey($singular)) { return $syn[$singular].ToLower() }
  if ($syn.ContainsKey($n)) { return $syn[$n].ToLower() }
  return $singular
}
function Jaccard($a, $b) {
  $sa = New-Object System.Collections.Generic.HashSet[string]
  foreach ($x in $a) { if ($x -ne '') { [void]$sa.Add($x) } }
  $sb = New-Object System.Collections.Generic.HashSet[string]
  foreach ($x in $b) { if ($x -ne '') { [void]$sb.Add($x) } }
  if ($sa.Count -eq 0 -and $sb.Count -eq 0) { return 0 }
  $inter = 0
  foreach ($x in $sa) { if ($sb.Contains($x)) { $inter++ } }
  $union = $sa.Count + $sb.Count - $inter
  if ($union -eq 0) { return 0 }
  return [math]::Round($inter / $union, 3)
}
function Title-Sim($a, $b) {
  $ta = ($a.ToLower() -replace '[^a-z0-9 ]',' ') -split '\s+' | Where-Object { $_ -ne '' -and $_ -notin @('sri','lankan','the','with','and','of','a','curry','recipe') }
  $tb = ($b.ToLower() -replace '[^a-z0-9 ]',' ') -split '\s+' | Where-Object { $_ -ne '' -and $_ -notin @('sri','lankan','the','with','and','of','a','curry','recipe') }
  return Jaccard $ta $tb
}

$results = New-Object System.Collections.ArrayList
foreach ($cr in $cat) {
  $ci = @($cr.ingredients | ForEach-Object { Norm-Ing $_.name })
  $cands = New-Object System.Collections.ArrayList
  foreach ($mr in $mas) {
    $mi = @($mr.ingredients | ForEach-Object { Norm-Ing $_.name })
    $j = Jaccard $ci $mi
    $ts = Title-Sim $cr.title $mr.title
    $urlmatch = ($cr.source_url -ne '' -and $mr.source -and ($cr.source_url.TrimEnd('/').ToLower() -eq ([string]$mr.source.source_url).TrimEnd('/').ToLower()))
    $idmatch = ($cr.recipe_id -eq $mr.recipe_id)
    [void]$cands.Add([pscustomobject]@{
      master_id = $mr.recipe_id
      master_title = $mr.title
      category = $mr.recipe_category
      ing_jaccard = $j
      title_sim = $ts
      same_url = $urlmatch
      same_id = $idmatch
      ing_count = $mr.ingredients.Count
    })
  }
  $top = $cands | Sort-Object -Property @{Expression={ ($_.ing_jaccard * 60) + ($_.title_sim * 15) + ($(if($_.same_url){100}else{0})) + ($(if($_.same_id){5}else{0})) }; Descending=$true} | Select-Object -First 5
  Write-Output ("### {0} | {1} | {2} | id={3} | url={4}" -f $cr.recipe_id, $cr.workbook, $cr.title, $cr.recipe_id, $cr.source_url)
  foreach ($t in $top) {
    Write-Output ("    {0}  J={1}  T={2}  url={3}  sameID={4}  [{5}] {6}" -f $t.master_id, $t.ing_jaccard, $t.title_sim, $t.same_url, $t.same_id, $t.category, $t.master_title)
  }
  Write-Output ""
}
