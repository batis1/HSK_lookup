# HSK Instant Lookup - Release Package Creator
# This script creates a clean ZIP file for Chrome Web Store submission

Write-Host "Creating release package for HSK Instant Lookup v1.1..." -ForegroundColor Green

# Files to include in the release
$files = @(
    "manifest.json",
    "icon.png",
    "background.js",
    "content.js",
    "popup.html",
    "popup.js",
    "styles.css"
)

# Check if all files exist
$missingFiles = @()
foreach ($file in $files) {
    if (-not (Test-Path $file)) {
        $missingFiles += $file
    }
}

if ($missingFiles.Count -gt 0) {
    Write-Host "ERROR: Missing files:" -ForegroundColor Red
    $missingFiles | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    exit 1
}

# Check icon size
try {
    Add-Type -AssemblyName System.Drawing
    $img = [System.Drawing.Image]::FromFile((Resolve-Path "icon.png"))
    $width = $img.Width
    $height = $img.Height
    $img.Dispose()
    
    Write-Host "Icon size: ${width}x${height} pixels" -ForegroundColor Cyan
    
    if ($width -lt 128 -or $height -lt 128) {
        Write-Host "WARNING: Icon should be at least 128x128 for best results!" -ForegroundColor Yellow
    }
} catch {
    Write-Host "Could not check icon dimensions" -ForegroundColor Yellow
}

# Create ZIP file
$zipPath = "..\HSK_Instant_Lookup_v1.1.zip"

# Remove old ZIP if exists
if (Test-Path $zipPath) {
    Remove-Item $zipPath -Force
    Write-Host "Removed old ZIP file" -ForegroundColor Yellow
}

# Create ZIP
Write-Host "Creating ZIP file..." -ForegroundColor Cyan
Compress-Archive -Path $files -DestinationPath $zipPath -Force

if (Test-Path $zipPath) {
    $zipSize = (Get-Item $zipPath).Length / 1KB
    Write-Host "`nSUCCESS!" -ForegroundColor Green
    Write-Host "Release package created: $zipPath" -ForegroundColor Green
    Write-Host "Package size: $([math]::Round($zipSize, 2)) KB" -ForegroundColor Green
    Write-Host "`nFiles included:" -ForegroundColor Cyan
    $files | ForEach-Object { Write-Host "  ✓ $_" -ForegroundColor Green }
    Write-Host "`nReady to upload to Chrome Web Store!" -ForegroundColor Green
} else {
    Write-Host "ERROR: Failed to create ZIP file" -ForegroundColor Red
    exit 1
}

