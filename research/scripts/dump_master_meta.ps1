$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
function Dump([string]$f) {
  $o = Get-Content (Join-Path $dump $f) -Raw -Encoding UTF8 | ConvertFrom-Json
  Write-Output ("===== {0} ({1} x {2}) =====" -f $o.sheet, $o.rows, $o.cols)
  for ($r = 0; $r -lt $o.rows; $r++) {
    $line = @()
    for ($c = 0; $c -lt $o.cols; $c++) { $line += [string]$o.data[$r][$c] }
    Write-Output (($line -join ' | '))
  }
  Write-Output ''
}
Dump 'Master__README.json'
Dump 'Master__Issues_Log.json'
Dump 'Master__Quality_Audit.json'
Dump 'Master__Time_Summary.json'
Dump 'Master__Categories.json'
