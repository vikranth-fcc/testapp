<#
.SYNOPSIS
    Keeps the FCC_KFASCustomization source in Git in step with the D365 package store.

.DESCRIPTION
    Copies only source metadata (the descriptor and the model folder). Build output
    (bin, XppMetadata, build logs) is never copied.

    Export  package store -> repository. The repository becomes an exact copy.
    Import  repository -> package store. Adds and updates files; never deletes.
    Check   lists differences and exits 1 when there are any.

.EXAMPLE
    .\scripts\sync-model.ps1 Export
#>
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)]
    [ValidateSet('Export', 'Import', 'Check')]
    [string]$Action,

    # Defaults to the first existing standard location.
    [string]$PackagesPath
)

$ErrorActionPreference = 'Stop'
$model = 'FCC_KFASCustomization'
$folders = 'Descriptor', $model

if (-not $PackagesPath) {
    $PackagesPath = 'K', 'J', 'C' |
        ForEach-Object { "${_}:\AosService\PackagesLocalDirectory" } |
        Where-Object { Test-Path -LiteralPath $_ } |
        Select-Object -First 1
}

if (-not $PackagesPath -or -not (Test-Path -LiteralPath $PackagesPath)) {
    throw 'Package store not found. Pass -PackagesPath.'
}

$packageRoot = Join-Path $PackagesPath $model
$repositoryRoot = Join-Path (Split-Path $PSScriptRoot -Parent) "metadata\$model"

# Relative path -> hash for every source file under a root.
function Get-SourceFiles([string]$Root) {
    $sha = [Security.Cryptography.SHA256]::Create()
    $files = @{}
    foreach ($folder in $folders) {
        $path = Join-Path $Root $folder
        if (Test-Path -LiteralPath $path) {
            foreach ($file in Get-ChildItem -LiteralPath $path -Recurse -File) {
                $relative = $file.FullName.Substring($Root.Length + 1)
                $files[$relative] = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes($file.FullName)))
            }
        }
    }
    return $files
}

$package = Get-SourceFiles $packageRoot
$repository = Get-SourceFiles $repositoryRoot

# An empty source side means a wrong path; stop before anything is removed.
if ($Action -eq 'Export' -and $package.Count -eq 0) { throw "No source files found in $packageRoot." }
if ($Action -eq 'Import' -and $repository.Count -eq 0) { throw "No source files found in $repositoryRoot." }

$differences = @(
    foreach ($name in @($package.Keys) + @($repository.Keys) | Sort-Object -Unique) {
        if (-not $repository.ContainsKey($name)) { [pscustomobject]@{ State = 'OnlyInPackages'; File = $name } }
        elseif (-not $package.ContainsKey($name)) { [pscustomobject]@{ State = 'OnlyInRepository'; File = $name } }
        elseif ($package[$name] -ne $repository[$name]) { [pscustomobject]@{ State = 'Different'; File = $name } }
    }
)

if ($Action -eq 'Check') {
    if ($differences.Count -eq 0) {
        Write-Output "In sync: $($package.Count) files."
        exit 0
    }
    $differences | Format-Table -AutoSize | Out-String -Width 200 | Write-Output
    exit 1
}

if ($Action -eq 'Export') { $from = $packageRoot; $to = $repositoryRoot; $sourceFiles = $package }
else { $from = $repositoryRoot; $to = $packageRoot; $sourceFiles = $repository }

$changed = 0
foreach ($difference in $differences) {
    $target = Join-Path $to $difference.File

    if ($sourceFiles.ContainsKey($difference.File)) {
        if ($PSCmdlet.ShouldProcess($target, 'Copy')) {
            New-Item -ItemType Directory -Force -Path (Split-Path $target -Parent) | Out-Null
            Copy-Item -LiteralPath (Join-Path $from $difference.File) -Destination $target -Force
            $changed++
        }
    }
    elseif ($Action -eq 'Export') {
        if ($PSCmdlet.ShouldProcess($target, 'Remove (no longer in the package store)')) {
            Remove-Item -LiteralPath $target -Force
            $changed++
        }
    }
    else {
        Write-Warning "Left in the package store (not in the repository): $($difference.File)"
    }
}

Write-Output "$Action finished: $changed file(s) changed."
