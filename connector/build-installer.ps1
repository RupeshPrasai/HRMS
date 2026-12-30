# Builds the unsigned MSI and publishes it to the folder HRMS serves downloads from.
# Needs the .NET 8 SDK or newer, WiX 4 and: wix extension add -g WixToolset.Util.wixext/4.0.6 (and the same for UI)
param(
    [string]$Version = '1.3.0',
    [string]$Notes = '',
    [string]$ReleasesDir = (Join-Path $PSScriptRoot '..\backend\releases\connector')
)
$ErrorActionPreference = 'Stop'

$work = Join-Path $PSScriptRoot 'installer\bin'
$publish = Join-Path $work 'publish'
if (Test-Path $publish) { Remove-Item -Recurse -Force $publish }

dotnet publish (Join-Path $PSScriptRoot 'src\HrmsConnector.Service') -c Release -r win-x64 --self-contained true `
    -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -p:DebugType=none -p:Version=$Version -o $publish
if ($LASTEXITCODE) { throw 'Publish failed.' }

$file = "PeopleOSConnectorSetup-$Version.msi"
$msi = Join-Path $work $file
wix build (Join-Path $PSScriptRoot 'installer\Package.wxs') (Join-Path $PSScriptRoot 'installer\Ui.wxs') -arch x64 -ext WixToolset.Util.wixext -ext WixToolset.UI.wixext `
    -d "Version=$Version" -d "PublishDir=$publish" -d "ArtDir=$(Join-Path $PSScriptRoot 'installer')" `
    -d "IconFile=$(Join-Path $PSScriptRoot 'src\HrmsConnector.Service\Assets\peopleos.ico')" -pdbtype none -o $msi
if ($LASTEXITCODE) { throw 'Installer build failed.' }

New-Item -ItemType Directory -Force $ReleasesDir | Out-Null
Copy-Item $msi (Join-Path $ReleasesDir $file) -Force

$manifest = Join-Path $ReleasesDir 'releases.json'
$releases = @()
if (Test-Path $manifest) {
    $existing = Get-Content -Raw $manifest | ConvertFrom-Json
    $releases = @($existing | Where-Object { $_.version -ne $Version })
}
$entry = [ordered]@{
    version     = $Version
    released_at = (Get-Date).ToUniversalTime().ToString('o')
    file        = $file
    size        = (Get-Item $msi).Length
    sha256      = (Get-FileHash $msi -Algorithm SHA256).Hash.ToLower()
    notes       = $Notes
}
$json = ConvertTo-Json -InputObject @(@($entry) + $releases) -Depth 4
[IO.File]::WriteAllText($manifest, $json)   # no byte-order mark, so the backend can parse it
Write-Host "Published $file"
