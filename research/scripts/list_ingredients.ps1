$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
$p = Join-Path $dump 'Master__Ingredients.json'
$o = Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json
$m = @{}; for ($c=0;$c -lt $o.cols;$c++){ $m[[string]$o.data[0][$c]] = $c }
for ($r=1;$r -lt $o.rows;$r++) {
  $row=$o.data[$r]
  Write-Output ("{0}`t{1}`t{2}`t{3}`t{4}`t{5}" -f $row[$m['Ingredient_ID']], $row[$m['Canonical_Ingredient_Name']], $row[$m['Alternative_Names']], $row[$m['Ingredient_Category']], $row[$m['Standard_Unit']], $row[$m['Units_Used_In_Recipes']])
}
