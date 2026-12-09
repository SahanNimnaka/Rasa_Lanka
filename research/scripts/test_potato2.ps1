$ErrorActionPreference = 'Continue'
$p = 'D:\Rasa_Lanka\data\recipes\source-copies\Potato_Recipes_Final_Completed.xlsx'
$e = New-Object -ComObject Excel.Application
$e.Visible = $false
$e.DisplayAlerts = $false
$e.AskToUpdateLinks = $false

Write-Output '--- Variant A: Open(path) ---'
try { $wb = $e.Workbooks.Open($p); Write-Output ("OK sheets=" + $wb.Worksheets.Count); $wb.Close($false) } catch { Write-Output ("ERR " + ('0x{0:X8}' -f $_.Exception.HResult)) }

Write-Output '--- Variant B: reflection 15 args, CorruptLoad=1 ---'
try {
  $wbColl = $e.Workbooks
  $args15 = [object[]]@($p, 0, $true, [Type]::Missing, [Type]::Missing, [Type]::Missing, $true, [Type]::Missing, [Type]::Missing, $false, [Type]::Missing, [Type]::Missing, $false, $true, 1)
  $wb = $wbColl.GetType().InvokeMember('Open', [System.Reflection.BindingFlags]::InvokeMethod, $null, $wbColl, $args15)
  Write-Output ("OK sheets=" + $wb.Worksheets.Count)
  $wb.Close($false)
} catch { Write-Output ("ERR " + $_.Exception.Message) }

$e.Quit()
