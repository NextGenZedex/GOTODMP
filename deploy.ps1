param([string]$Version = "9.0.4")

$repoDir = "D:\GOTODMP_Dev"
$srcDir = Join-Path $repoDir "src"
$gameModDir = "D:\Game.Dev.Tycoon.Build.20332874\mods\GOTODMP"
$relDir = Join-Path $repoDir "release"
$stageDir = Join-Path $repoDir "_stage"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false

# 1. Автоматически обновляем версию во всех файлах перед тестами
$pkgPath = Join-Path $srcDir "package.json"
$pkgObj = Get-Content $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
$pkgObj.version = $Version
$pkgObj.name = "GOTODMP Multiplayer v$Version by Alex"
[System.IO.File]::WriteAllText($pkgPath, ($pkgObj | ConvertTo-Json -Depth 5), $utf8NoBom)

$corePath = Join-Path $srcDir "core.js"
$coreRaw = [System.IO.File]::ReadAllText($corePath, [System.Text.Encoding]::UTF8) -replace "version:\s*'[^']+'", "version: '$Version'"
[System.IO.File]::WriteAllText($corePath, $coreRaw, $utf8NoBom)

$uiPath = Join-Path $srcDir "ui.js"
$uiRaw = [System.IO.File]::ReadAllText($uiPath, [System.Text.Encoding]::UTF8) -replace "v[0-9]+\.[0-9]+\.[0-9]+", "v$Version"
[System.IO.File]::WriteAllText($uiPath, $uiRaw, $utf8NoBom)

# 2. Запускаем глубокие автотесты
$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) {
    $nodeExe = Get-ChildItem -Path "D:\Game.Dev.Tycoon.Build.20332874" -Filter "node.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
}
if ($nodeExe -and (Test-Path "$repoDir\test_mod.js")) {
    & $nodeExe "$repoDir\test_mod.js"
    if ($LASTEXITCODE -ne 0) { Write-Host "Tests failed!" -ForegroundColor Red; exit 1 }
}

# 3. Копируем в папку игры и собираем ZIP
$modFiles = Get-ChildItem -Path $srcDir -File | Where-Object {
    $_.Extension -in @('.js', '.css', '.html', '.png', '.jpg') -or $_.Name -eq 'package.json'
}

if (Test-Path $gameModDir) { Remove-Item $gameModDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $gameModDir | Out-Null

if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force }
$stageMod = Join-Path $stageDir "GOTODMP"
New-Item -ItemType Directory -Force -Path $stageMod | Out-Null

foreach ($f in $modFiles) {
    if ($f.Extension -in @('.js', '.css', '.html', '.json')) {
        $text = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
        [System.IO.File]::WriteAllText((Join-Path $gameModDir $f.Name), $text, $utf8NoBom)
        [System.IO.File]::WriteAllText((Join-Path $stageMod $f.Name), $text, $utf8NoBom)
    } else {
        Copy-Item -Path $f.FullName -Destination $gameModDir -Force
        Copy-Item -Path $f.FullName -Destination $stageMod -Force
    }
}

if (-not (Test-Path $relDir)) { New-Item -ItemType Directory -Force -Path $relDir | Out-Null }
$zipOut = Join-Path $relDir "GOTODMP_v$Version.zip"
if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
Compress-Archive -Path "$stageDir\*" -DestinationPath $zipOut -CompressionLevel Optimal
Remove-Item $stageDir -Recurse -Force

Write-Host "GOTODMP v${Version} ready -> $zipOut" -ForegroundColor Green

# 4. Отправляем на GitHub
Set-Location $repoDir
if (Get-Command git -ErrorAction SilentlyContinue) {
    git add -A
    git commit -m "Release GOTODMP v${Version}"
    git tag -f "v${Version}"
    git push origin HEAD
    git push origin "v${Version}" --force
    Write-Host "Pushed v${Version} to GitHub!" -ForegroundColor Cyan
}
if (Get-Command gh -ErrorAction SilentlyContinue) {
    gh release delete "v${Version}" --yes 2>$null
    gh release create "v${Version}" "$zipOut" --title "GOTODMP v${Version}" --notes "GOTODMP v${Version} release" --latest
    Write-Host "GitHub Release v${Version} published!" -ForegroundColor Green
}