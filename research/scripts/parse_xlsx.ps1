param(
  [Parameter(Mandatory=$true)][string]$Path,
  [Parameter(Mandatory=$true)][string]$OutPrefix
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-EntryText($zip, $name) {
  $entry = $zip.GetEntry($name)
  if (-not $entry) { return $null }
  $sr = New-Object System.IO.StreamReader($entry.Open())
  $t = $sr.ReadToEnd()
  $sr.Close()
  return $t
}

function ColToIndex([string]$ref) {
  $letters = ($ref -replace '\d', '')
  $n = 0
  foreach ($ch in $letters.ToCharArray()) { $n = $n * 26 + ([int][char]$ch - 64) }
  return $n
}

$zip = [System.IO.Compression.ZipFile]::OpenRead($Path)

# workbook sheet list + rels
$wbXml = [xml](Get-EntryText $zip 'xl/workbook.xml')
$relXml = [xml](Get-EntryText $zip 'xl/_rels/workbook.xml.rels')
$nsMain = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
$nsRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
$relMap = @{}
foreach ($r in $relXml.Relationships.Relationship) { $relMap[$r.Id] = $r.Target }
$sheets = @()
foreach ($s in $wbXml.workbook.sheets.sheet) {
  $rid = $s.GetAttribute('id', $nsRel)
  $target = $relMap[$rid]
  if ($target -notmatch '^/') { $target = 'xl/' + ($target -replace '^\.\/','') }
  else { $target = $target.TrimStart('/') }
  $sheets += [pscustomobject]@{ Name = $s.name; Target = $target }
}

# shared strings
$shared = @()
$ssText = Get-EntryText $zip 'xl/sharedStrings.xml'
if ($ssText) {
  $ssXml = [xml]$ssText
  foreach ($si in $ssXml.sst.si) {
    if ($si.t -is [string]) { $shared += $si.t }
    elseif ($si.t) { $shared += ($si.t | ForEach-Object { $_.'#text' }) -join '' }
    else { $shared += (($si.r | ForEach-Object { if ($_.t -is [string]) { $_.t } else { $_.t.'#text' } }) -join '') }
  }
}

# styles: style index -> numFmtId
$dateStyleIds = @{}
$stylesText = Get-EntryText $zip 'xl/styles.xml'
if ($stylesText) {
  $st = [xml]$stylesText
  $builtinDate = @(14,15,16,17,22,27,30,36,45,46,47,50,57)
  $customDate = @{}
  if ($st.styleSheet.numFmts) {
    foreach ($nf in $st.styleSheet.numFmts.numFmt) {
      $code = [string]$nf.formatCode
      if ($code -match '(?i)(yy|dd|mm|hh|ss)' -and $code -notmatch '(?i)0\.0') { $customDate[[int]$nf.numFmtId] = $true }
    }
  }
  $i = 0
  if ($st.styleSheet.cellXfs) {
    foreach ($xf in $st.styleSheet.cellXfs.xf) {
      $id = [int]$xf.numFmtId
      if (($builtinDate -contains $id) -or $customDate.ContainsKey($id)) { $dateStyleIds[$i] = $true }
      $i++
    }
  }
}

foreach ($sh in $sheets) {
  $xmlText = Get-EntryText $zip $sh.Target
  if (-not $xmlText) { continue }
  $doc = [xml]$xmlText
  $dim = $doc.worksheet.dimension.ref
  $maxCol = 0; $maxRow = 0
  if ($dim -match '^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$') {
    $maxCol = ColToIndex $Matches[3]
    $maxRow = [int]$Matches[4]
  }
  if ($maxCol -le 0) { $maxCol = 1 }
  if ($maxRow -le 0) { $maxRow = 1 }
  $grid = New-Object 'object[,]' $maxRow, $maxCol
  foreach ($row in $doc.worksheet.sheetData.row) {
    $rIdx = [int]$row.r
    if ($rIdx -lt 1) { continue }
    foreach ($c in $row.c) {
      $colIdx = ColToIndex $c.r
      if ($colIdx -lt 1 -or $colIdx -gt $maxCol -or $rIdx -gt $maxRow) { continue }
      $val = $null
      $t = [string]$c.t
      if ($t -eq 's') {
        $idx = [int]$c.v
        if ($idx -ge 0 -and $idx -lt $shared.Count) { $val = $shared[$idx] }
      } elseif ($t -eq 'inlineStr') {
        $parts = @()
        if ($c.is.t) {
          if ($c.is.t -is [string]) { $parts += $c.is.t } else { $parts += $c.is.t.'#text' }
        }
        if ($c.is.r) { foreach ($rr in $c.is.r) { if ($rr.t -is [string]) { $parts += $rr.t } else { $parts += $rr.t.'#text' } } }
        $val = ($parts -join '')
      } elseif ($t -eq 'str') {
        $val = [string]$c.v
      } elseif ($t -eq 'b') {
        $val = ([string]$c.v -eq '1')
      } elseif ($t -eq 'e') {
        $val = [string]$c.v
      } else {
        if ($c.v -ne $null) {
          $num = 0.0
          if ([double]::TryParse([string]$c.v, [ref]$num)) {
            $val = $num
            $sIdx = 0
            if ($c.s -ne $null) { $sIdx = [int]$c.s }
            if ($dateStyleIds.ContainsKey($sIdx) -and $num -gt 20000 -and $num -lt 80000) {
              try { $val = [DateTime]::FromOADate($num).ToString('yyyy-MM-dd') } catch {}
            }
          } else { $val = [string]$c.v }
        }
      }
      $grid[($rIdx - 1), ($colIdx - 1)] = $val
    }
  }
  $data = New-Object System.Collections.ArrayList
  for ($r = 0; $r -lt $maxRow; $r++) {
    $rowArr = New-Object object[] $maxCol
    for ($c = 0; $c -lt $maxCol; $c++) { $rowArr[$c] = $grid[$r, $c] }
    [void]$data.Add($rowArr)
  }
  $safeSheet = ($sh.Name -replace '[\\/:*?"<>|]', '_')
  $obj = [ordered]@{
    workbookKey = $OutPrefix
    workbookFile = [System.IO.Path]::GetFileName($Path)
    sheet = $sh.Name
    firstRow = 1
    firstCol = 1
    rows = $maxRow
    cols = $maxCol
    data = $data
  }
  $jsonPath = "D:\Rasa_Lanka\research\datasets\workbook-exports\{0}__{1}.json" -f $OutPrefix, $safeSheet
  $obj | ConvertTo-Json -Depth 6 -Compress | Set-Content -Encoding UTF8 $jsonPath
  Write-Host ("  sheet '{0}': {1} x {2}" -f $sh.Name, $maxRow, $maxCol)
}
$zip.Dispose()
