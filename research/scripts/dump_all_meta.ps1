$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
function Dump([string]$f) {
  $o = Get-Content (Join-Path $dump $f) -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Output ("===== {0} ({1} x {2}) =====" -f $o.sheet, $o.rows, $o.cols)
  for ($r = 0; $r -lt [Math]::Min($o.rows, 15); $r++) {
    $line = @(); for ($c = 0; $c -lt $o.cols; $c++) { $line += [string]$o.data[$r][$c] }
    Write-Output (($line -join ' | '))
  }
  Write-Output ''
}
Dump 'AllIngredients__Time_Average.json'
Dump 'AllIngredients__Main_Ingredient_Review.json'
Dump 'AllIngredients__Portion_Factors.json'
