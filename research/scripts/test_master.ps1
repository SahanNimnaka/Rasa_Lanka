$files = @(
 'D:\Rasa_Lanka\data\recipes\source-copies\Pumpkin_Recipes_Final_Completed.xlsx',
 'D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx',
 'D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_All_Ingredients.xlsx'
)
$e = New-Object -ComObject Excel.Application
$e.Visible = $false
$e.DisplayAlerts = $false
foreach ($f in $files) {
  try {
    $wb = $e.Workbooks.Open($f, 0, $true)
    Write-Output ("OK " + (Split-Path $f -Leaf) + " sheets=" + $wb.Worksheets.Count)
    $wb.Close($false)
  } catch {
    Write-Output ("FAIL " + (Split-Path $f -Leaf) + " " + ('0x{0:X8}' -f $_.Exception.HResult))
  }
}
$e.Quit()
