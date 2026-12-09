$ErrorActionPreference='Stop'
$models='D:\Rasa_Lanka\research\datasets\derived-models'; $dump='D:\Rasa_Lanka\research\datasets\workbook-exports'
$cat = Get-Content (Join-Path $models 'category_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$io = Get-Content (Join-Path $dump 'Master__Ingredients.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$im=@{}; for($c=0;$c -lt $io.cols;$c++){$im[[string]$io.data[0][$c]]=$c}
$syn=@{}
function AddSyn($k,$v){ $kk=([string]$k).ToLower().Trim(); if($kk -ne '' -and -not $syn.ContainsKey($kk)){$syn[$kk]=$v} }
for($r=1;$r -lt $io.rows;$r++){ $row=$io.data[$r]; $canon=[string]$row[$im['Canonical_Ingredient_Name']]; if($canon -eq ''){continue}; AddSyn $canon $canon; $alts=[string]$row[$im['Alternative_Names']]; if($alts -and $alts -ne '-'){ foreach($a in ($alts -split ';')){ AddSyn $a $canon } } }
function Norm([string]$n){ $x=$n.ToLower().Trim(); if($syn.ContainsKey($x)){return $syn[$x]}; $x=$x -replace '\(.*?\)',' ' -replace '[^a-z0-9 ]',' ' -replace '\s+',' '; $x=$x.Trim(); $s=($x -split ' ' | ForEach-Object { if($_ -match 'ies$'){$_ -replace 'ies$','y'} elseif($_ -match '(oes|ches|shes|sses|xes)$'){$_ -replace 'es$',''} elseif($_ -match '[a-z]s$' -and $_ -notmatch 'ss$'){$_ -replace 's$',''} else {$_} }) -join ' '; if($syn.ContainsKey($s)){return $syn[$s]}; if($syn.ContainsKey($x)){return $syn[$x]}; return $s }

$newIds = @('CHI-001','CHI-002','JAC-001','JAC-002','PAR-001','PAR-002','POL-001','POT-001','POT-002','POT-005','PUM-001','PUM-002','FIS-001','FIS-002','FIS-003')
$un = @{}
foreach($r in $cat){
  if($newIds -notcontains $r.recipe_id){ continue }
  foreach($i in $r.ingredients){
    $n = Norm $i.name
    if($syn.ContainsKey($i.name.ToLower().Trim()) -or $syn.ContainsKey($n)){ continue }
    if(-not $un.ContainsKey($n)){ $un[$n] = @{ raw=@(); count=0 } }
    $un[$n].count++
    if($un[$n].raw -notcontains $i.name){ $un[$n].raw += $i.name }
  }
}
Write-Output ("Unmapped distinct normalized names: {0}" -f $un.Count)
foreach($k in ($un.Keys | Sort-Object)){ Write-Output ("  [{0}] count={1} raw={2}" -f $k, $un[$k].count, ($un[$k].raw -join ' / ')) }
