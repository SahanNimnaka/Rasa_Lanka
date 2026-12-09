$ErrorActionPreference = 'Stop'
$e = New-Object -ComObject Excel.Application
$e.Visible = $false
$e.DisplayAlerts = $false
$e.AskToUpdateLinks = $false
$e.EnableEvents = $false
try {
  $wb = $e.Workbooks.Open('C:\Users\User\Documents\FYP\Recipe - 3\Potato_Recipes_Final_Completed.xlsx', 0, $true)
  Write-Output ("OK sheets=" + $wb.Worksheets.Count)
  $wb.Close($false)
} catch {
  Write-Output ("ERR: " + $_.Exception.ToString())
  Write-Output ("HRESULT: " + ('0x{0:X8}' -f $_.Exception.HResult))
}
$e.Quit()
