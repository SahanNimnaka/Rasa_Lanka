$dump = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
function Load-Sheet([string]$prefix, [string]$sheet) {
  $p = Join-Path $dump ("{0}__{1}.json" -f $prefix, ($sheet -replace '[\\/:*?"<>|]', '_'))
  Get-Content $p -Raw -Encoding UTF8 | ConvertFrom-Json
}
function Show-Header($obj) {
  Write-Output ("=== {0} / {1} ({2} rows x {3} cols) ===" -f $obj.workbookKey, $obj.sheet, $obj.rows, $obj.cols)
  for ($c = 0; $c -lt $obj.cols; $c++) {
    Write-Output ("  [{0}] {1}" -f $c, $obj.data[0][$c])
  }
}

Show-Header (Load-Sheet 'Brinjal' 'Brinjal_ML_Dataset')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Recipes')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Recipe_Ingredients')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Ingredients')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Recipe_Instructions')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Recipe_Sources')
Write-Output ''
Show-Header (Load-Sheet 'Master' 'Categories')
Write-Output ''
Show-Header (Load-Sheet 'AllIngredients' 'All_Recipes_ML_Dataset')
