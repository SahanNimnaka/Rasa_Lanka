$ErrorActionPreference = 'Stop'
$outDir = 'D:\Rasa_Lanka\research\datasets\workbook-exports'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$src = [ordered]@{
 'Pumpkin'    = 'D:\Rasa_Lanka\data\recipes\source-copies\Pumpkin_Recipes_Final_Completed.xlsx'
 'Master'     = 'D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_Master_Final.xlsx'
 'AllIngredients' = 'D:\Rasa_Lanka\data\recipes\source-copies\Sri_Lankan_Recipes_All_Ingredients.xlsx'
}

$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
$excel.AskToUpdateLinks = $false
$excel.EnableEvents = $false

foreach ($key in $src.Keys) {
    $path = $src[$key]
    Write-Host "Opening $key"
    $wb = $excel.Workbooks.Open($path, 0, $true)
    foreach ($ws in $wb.Worksheets) {
        $ur = $ws.UsedRange
        $rows = [int]$ur.Rows.Count
        $cols = [int]$ur.Columns.Count
        $firstRow = [int]$ur.Row
        $firstCol = [int]$ur.Column
        $data = New-Object System.Collections.ArrayList
        if ($rows -gt 0 -and $cols -gt 0) {
            $vals = $ur.Value2
            $nfs = $ur.NumberFormat
            for ($r = 1; $r -le $rows; $r++) {
                $rowArr = New-Object object[] $cols
                for ($c = 1; $c -le $cols; $c++) {
                    $v = $null; $nf = ''
                    if ($rows -eq 1 -and $cols -eq 1) {
                        $v = $ur.Value2; $nf = [string]$nfs
                    } else {
                        try { $v = $vals[$r, $c] } catch { $v = $null }
                        try { $nf = [string]$nfs[$r, $c] } catch { $nf = '' }
                    }
                    if ($null -ne $v -and $v -is [double] -and $nf -match 'yy|dd|mm|hh|ss' -and $v -gt 20000 -and $v -lt 80000) {
                        try { $v = [DateTime]::FromOADate($v).ToString('yyyy-MM-dd') } catch { }
                    }
                    $rowArr[$c - 1] = $v
                }
                [void]$data.Add($rowArr)
            }
        }
        $safeSheet = ($ws.Name -replace '[\\/:*?"<>|]', '_')
        $obj = [ordered]@{
            workbookKey = $key
            workbookFile = [System.IO.Path]::GetFileName($path)
            sheet = $ws.Name
            firstRow = $firstRow
            firstCol = $firstCol
            rows = $rows
            cols = $cols
            data = $data
        }
        $jsonPath = Join-Path $outDir ("{0}__{1}.json" -f $key, $safeSheet)
        $obj | ConvertTo-Json -Depth 6 -Compress | Set-Content -Encoding UTF8 $jsonPath
        Write-Host ("  sheet '{0}': {1} x {2}" -f $ws.Name, $rows, $cols)
    }
    $wb.Close($false)
}
$excel.Quit()
[System.Runtime.Interopservices.Marshal]::ReleaseComObject($excel) | Out-Null
[GC]::Collect()
Write-Host 'DONE'
