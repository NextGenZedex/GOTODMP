param([string]$Version = "7.1.1")

$srcDir = "D:\GOTODMP_Dev\src"
$gameModDir = "D:\Game.Dev.Tycoon.Build.20332874\mods\GOTODMP"
$relDir = "D:\GOTODMP_Dev\release"
$stageDir = "D:\GOTODMP_Dev\_stage"
$utf8NoBom = New-Object System.Text.UTF8Encoding $false

# 0. Запуск автотестов перед сборкой
$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) {
    $nodeExe = Get-ChildItem -Path "D:\Game.Dev.Tycoon.Build.20332874" -Filter "node.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
}
if ($nodeExe) {
    & $nodeExe "D:\GOTODMP_Dev\test_mod.js"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "СБОРКА ОТМЕНЕНА: исправьте ошибки в автотестах!" -ForegroundColor Red
        exit 1
    }
}

# 1. Обновляем версию в package.json
$pkgPath = Join-Path $srcDir "package.json"
$pkgRaw = [System.IO.File]::ReadAllText($pkgPath, $utf8NoBom)
$pkgRaw = $pkgRaw -replace '"version"\s*:\s*"[^"]+"', "`"version`": `"$Version`""
[System.IO.File]::WriteAllText($pkgPath, $pkgRaw, $utf8NoBom)

# 2. Копируем файлы мода
$modFiles = Get-ChildItem -Path $srcDir -File | Where-Object {
    $_.Extension -in @('.js', '.css', '.html', '.png', '.jpg') -or $_.Name -eq 'package.json'
}

New-Item -ItemType Directory -Force -Path $gameModDir | Out-Null
foreach ($f in $modFiles) {
    Copy-Item -Path $f.FullName -Destination $gameModDir -Force
}

if (Test-Path $stageDir) { Remove-Item $stageDir -Recurse -Force }
$stageMod = Join-Path $stageDir "GOTODMP"
New-Item -ItemType Directory -Force -Path $stageMod | Out-Null

foreach ($f in $modFiles) {
    Copy-Item -Path $f.FullName -Destination $stageMod -Force
}

$zipOut = Join-Path $relDir "GOTODMP_v$Version.zip"
if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
Compress-Archive -Path "$stageDir\*" -DestinationPath $zipOut -CompressionLevel Optimal
Remove-Item $stageDir -Recurse -Force

$sizeKb = [Math]::Round((Get-Item $zipOut).Length / 1KB, 1)
Write-Host "GOTODMP v$Version готов! Файлов: $($modFiles.Count) | Размер: $sizeKb КБ -> $zipOut" -ForegroundColor Green