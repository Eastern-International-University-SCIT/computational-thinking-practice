# Re-run after restoring a full practice5 tree (with duplicated shells).
# Expects: game/practice5/

$ErrorActionPreference = "Stop"
$p5 = Resolve-Path (Join-Path $PSScriptRoot "..\practice5")
$sharedRoot = Join-Path $p5 "_shared"

Write-Host "Practice5 root: $p5"

$apps = Get-ChildItem $p5 -Recurse -Directory | Where-Object {
  Test-Path (Join-Path $_.FullName "js\puzzle.js")
}
$byAlgo = $apps | Group-Object Name
New-Item -ItemType Directory -Path $sharedRoot -Force | Out-Null

$sharedFiles = @(
  "css\styles.css",
  "js\app.js",
  "js\executor.js",
  "js\i18n.js",
  "js\pseudocode.js",
  "js\sketch.js"
)

foreach ($group in $byAlgo) {
  $algo = $group.Name
  $source = $group.Group[0].FullName
  $dest = Join-Path $sharedRoot $algo
  Write-Host "Sharing shell for $algo ($($group.Count) copies)"
  New-Item -ItemType Directory -Path (Join-Path $dest "css") -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $dest "js") -Force | Out-Null
  foreach ($rel in $sharedFiles) {
    $srcFile = Join-Path $source $rel
    if (Test-Path $srcFile) {
      Copy-Item $srcFile (Join-Path $dest $rel) -Force
    }
  }
}

$prefix = "../../../../../_shared"
$updatedHtml = 0
$removedShell = 0

foreach ($app in $apps) {
  $algo = $app.Name
  $indexPath = Join-Path $app.FullName "index.html"
  if (-not (Test-Path $indexPath)) { continue }

  $html = Get-Content $indexPath -Raw -Encoding UTF8
  $original = $html
  $html = $html -replace 'href="css/styles\.css"', "href=`"$prefix/$algo/css/styles.css`""
  $html = $html -replace 'src="js/i18n\.js"', "src=`"$prefix/$algo/js/i18n.js`""
  $html = $html -replace 'src="js/pseudocode\.js"', "src=`"$prefix/$algo/js/pseudocode.js`""
  $html = $html -replace 'src="js/sketch\.js"', "src=`"$prefix/$algo/js/sketch.js`""
  $html = $html -replace 'src="js/executor\.js"', "src=`"$prefix/$algo/js/executor.js`""
  $html = $html -replace 'src="js/app\.js"', "src=`"$prefix/$algo/js/app.js`""

  if ($html -ne $original) {
    Set-Content -Path $indexPath -Value $html -Encoding UTF8 -NoNewline
    $updatedHtml++
  }

  foreach ($rel in $sharedFiles) {
    $dup = Join-Path $app.FullName $rel
    if (Test-Path $dup) {
      Remove-Item $dup -Force
      $removedShell++
    }
  }

  $cssDir = Join-Path $app.FullName "css"
  if ((Test-Path $cssDir) -and -not (Get-ChildItem $cssDir -Force -ErrorAction SilentlyContinue)) {
    Remove-Item $cssDir -Force -Recurse -ErrorAction SilentlyContinue
  }
}

Write-Host "Updated $updatedHtml HTML; removed $removedShell shell files."

Get-ChildItem $p5 -Recurse -Filter "puzzle_instance.json" | Remove-Item -Force
Get-ChildItem $p5 -Recurse -Filter "execution_trace.csv" | Remove-Item -Force
Get-ChildItem $p5 -Recurse -Filter "README.md" | Where-Object { $_.DirectoryName -ne $p5.Path } | Remove-Item -Force

Write-Host "Done."
