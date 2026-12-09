$ErrorActionPreference = 'Stop'
try {
  $e = New-Object -ComObject Excel.Application
  $e.Visible = $false
  $e.DisplayAlerts = $false
  Write-Output ("Version: " + $e.Version)
  Write-Output ("AutomationSecurity: " + $e.AutomationSecurity)
  $wb = $e.Workbooks.Open('C:\Users\User\Documents\FYP\Recipe - 3\Brinjal_Recipes_Final_Completed.xlsx', 0, $true)
  Write-Output ("OK sheets=" + $wb.Worksheets.Count)
  $wb.Close($false)
  $e.Quit()
} catch {
  Write-Output ("ERR: " + $_.Exception.ToString())
  try { $e.Quit() } catch {}
}
