$models = 'D:\Rasa_Lanka\research\datasets\derived-models'
$mas = Get-Content (Join-Path $models 'master_recipes.json') -Raw -Encoding UTF8 | ConvertFrom-Json
Write-Output "=== master time-check differences ==="
$mas | Where-Object { $_.time_check -match 'Differs' } | ForEach-Object { Write-Output ("{0} | {1} | prep {2} ({3}) cook {4} ({5}) total {6} source {7} | {8}" -f $_.recipe_id,$_.title,$_.prep_min,$_.prep_basis,$_.cook_min,$_.cook_basis,$_.total_min,$_.source_stated_total,$_.time_notes) }
Write-Output "=== estimated/interpreted yields ==="
$mas | Where-Object { $_.yield_basis -notmatch '^Source-stated$' } | ForEach-Object { Write-Output ("{0} | {1} | yield {2} | basis {3} | text '{4}'" -f $_.recipe_id,$_.title,$_.yield_people,$_.yield_basis,$_.yield_text) }
Write-Output "=== recipes with estimated/derived prep or cook ==="
$mas | Where-Object { $_.prep_basis -notmatch '^Source-stated$' -or $_.cook_basis -notmatch '^Source-stated$' } | ForEach-Object { Write-Output ("{0} | prep {1} ({2}) | cook {3} ({4})" -f $_.recipe_id,$_.prep_min,$_.prep_basis,$_.cook_min,$_.cook_basis) }
Write-Output "=== open issue ids per recipe ==="
$mas | Where-Object { $_.open_issue_ids -ne 'None' -and $_.open_issue_ids -ne '' } | ForEach-Object { Write-Output ("{0} | {1}" -f $_.recipe_id,$_.open_issue_ids) }
