$ErrorActionPreference='Stop'
$dump='D:\Rasa_Lanka\research\datasets\workbook-exports'
$cats = [ordered]@{
 'Brinjal'='Brinjal_ML_Dataset';'Chicken'='Chicken_ML_Dataset';'Fish'='Fish_ML_Dataset';'Jackfruit'='Jackfruit_ML_Dataset';
 'Parippu'='Parippu_ML_Dataset';'Polos'='Polos_ML_Dataset';'Potato'='Potato_ML_Dataset';'Pumpkin'='Pumpkin_ML_Dataset'}
$totNum=0;$totText=0;$tot=0;$approvedVals=@{}
foreach($k in $cats.Keys){
  $o = Get-Content (Join-Path $dump ("{0}__{1}.json" -f $k,$cats[$k])) -Raw -Encoding UTF8 | ConvertFrom-Json
  $m=@{}; for($c=0;$c -lt $o.cols;$c++){$m[[string]$o.data[0][$c]]=$c}
  $num=0;$text=0
  for($r=1;$r -lt $o.rows;$r++){
    $v=$o.data[$r][$m['Quantity_Per_Person_Calculated']]
    if($null -eq $v){ $text++ }
    elseif($v -is [double] -or $v -is [int] -or $v -is [long] -or $v -is [decimal]){ $num++ }
    else { $text++ }
    $av=[string]$o.data[$r][$m['Approved_Quantity_Per_Person']]
    $key = if($av -eq ''){'<blank>'}else{$av}
    if(-not $approvedVals.ContainsKey($key)){$approvedVals[$key]=0}
    $approvedVals[$key]++
  }
  $totNum+=$num;$totText+=$text;$tot+=($o.rows-1)
  Write-Output ("{0}: rows={1} numericPP={2} textPP={3}" -f $k,($o.rows-1),$num,$text)
}
Write-Output ("TOTAL rows={0} numeric={1} text={2}" -f $tot,$totNum,$totText)
Write-Output "--- Approved_Quantity_Per_Person distinct values ---"
$approvedVals.GetEnumerator() | Sort-Object Value -Descending | ForEach-Object { Write-Output ("  [{0}] x{1}" -f $_.Key,$_.Value) }
Write-Output "--- sample text pp values ---"
$o = Get-Content (Join-Path $dump 'Brinjal__Brinjal_ML_Dataset.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$m=@{}; for($c=0;$c -lt $o.cols;$c++){$m[[string]$o.data[0][$c]]=$c}
for($r=1;$r -lt [Math]::Min($o.rows,25);$r++){ $v=$o.data[$r][$m['Quantity_Per_Person_Calculated']]; Write-Output ("  {0} | {1} [{2}]" -f $o.data[$r][$m['Ingredient_Name']], $v, $v.GetType().Name) }
