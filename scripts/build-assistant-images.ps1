<#
.SYNOPSIS
    Creates the web-sized assistant images in the X++ model from the source artwork.
.DESCRIPTION
    Source images: finance-agent\assets\finance-assistant\*.png (square, transparent background).
    The HR Assistant uses hr-agent\assets\hr-assistant\*.png with the same file names. Its
    launcher is a head-only picture on a round background. A frame that is
    still to come can stand in through the $hrStandIns table in this script.
    Output: the model's AxResource image files in the repository copy under metadata\.
    Run scripts\sync-model.ps1 Import (when authorized) to copy them to the package store.
.EXAMPLE
    .\scripts\build-assistant-images.ps1 -Agent Hr
#>
[CmdletBinding()]
param(
    [ValidateSet('All', 'Finance', 'Hr')]
    [string]$Agent = 'All'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repo = Split-Path -Parent $PSScriptRoot
$financeSource = Join-Path $repo 'finance-agent\assets\finance-assistant'
$hrSource = Join-Path $repo 'hr-agent\assets\hr-assistant'
$target = Join-Path $repo 'metadata\FCC_KFASCustomization\FCC_KFASCustomization\AxResource\ResourceContent\Images'
New-Item -ItemType Directory -Force $target | Out-Null

# source file name = output name after the agent prefix, output edge length in pixels
$images = [ordered]@{
    'image-on-d365'       = @('Launcher', 192)
    'neutral-smile'       = @('Neutral', 440)
    'eyes-opened'         = @('EyesOpen', 440)
    'half-blink'          = @('HalfBlink', 440)
    'full-blink'          = @('FullBlink', 440)
    'head-slightly-left'  = @('HeadLeft', 440)
    'head-slightly-right' = @('HeadRight', 440)
    'thinking'            = @('Thinking', 440)
    'loud-laugh'          = @('Laugh', 440)
}

# HR frames that may be missing, and the picture that stands in for each. None is missing now; add
# an entry here only while a new frame is still to come.
$hrStandIns = @{}
# The HR launcher source (image-on-d365.png) is already a head-only picture. It is drawn with a
# margin on a light disc: the whole 1254 pixel picture (left, top, edge) drawn inside the disc
# with a 10 percent margin on every side, so the head stays inside the round button.
$hrLauncherCrop = @(0, 0, 1254)

function Export-AssistantImages([string]$Source, [string]$Prefix, [hashtable]$StandIns = @{}, [int[]]$LauncherCrop) {
    # Every source is found before the first output file is written.
    $sources = @{}
    foreach ($key in $images.Keys) {
        $file = Join-Path $Source "$key.png"
        if (-not (Test-Path -LiteralPath $file) -and $StandIns.ContainsKey($key)) {
            Write-Warning "$key.png is missing in $Source. $($StandIns[$key]).png stands in."
            $file = Join-Path $Source "$($StandIns[$key]).png"
        }
        if (-not (Test-Path -LiteralPath $file)) { throw "Source image not found: $file" }
        $sources[$key] = $file
    }
    foreach ($entry in $images.GetEnumerator()) {
        $name, $size = $entry.Value
        $original = [Drawing.Image]::FromFile($sources[$entry.Key])
        $bitmap = New-Object Drawing.Bitmap($size, $size, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [Drawing.Graphics]::FromImage($bitmap)
        $wrap = New-Object Drawing.Imaging.ImageAttributes
        try {
            $graphics.InterpolationMode = 'HighQualityBicubic'
            $graphics.PixelOffsetMode = 'HighQuality'
            $graphics.CompositingQuality = 'HighQuality'
            # Mirror at the edges so that scaling does not blend the border with transparent black.
            $wrap.SetWrapMode([Drawing.Drawing2D.WrapMode]::TileFlipXY)
            $rectangle = New-Object Drawing.Rectangle(0, 0, $size, $size)
            $left = 0; $top = 0; $width = $original.Width; $height = $original.Height
            if ($name -eq 'Launcher' -and $LauncherCrop) {
                $left, $top, $width = $LauncherCrop; $height = $width
                $graphics.SmoothingMode = 'AntiAlias'
                $disc = New-Object Drawing.SolidBrush([Drawing.Color]::FromArgb(255, 237, 226, 252))
                try { $graphics.FillEllipse($disc, $rectangle) } finally { $disc.Dispose() }
                $inset = [int]($size * 0.10)
                $rectangle = New-Object Drawing.Rectangle($inset, $inset, ($size - 2 * $inset), ($size - 2 * $inset))
            }
            $graphics.DrawImage($original, $rectangle, $left, $top, $width, $height, [Drawing.GraphicsUnit]::Pixel, $wrap)
            $bitmap.Save((Join-Path $target "$Prefix$name.png"), [Drawing.Imaging.ImageFormat]::Png)
        }
        finally {
            $wrap.Dispose(); $graphics.Dispose(); $bitmap.Dispose(); $original.Dispose()
        }
    }
    Get-ChildItem $target -Filter "$Prefix*.png" | Select-Object Name, Length
}

if ($Agent -in 'All', 'Finance') {
    Export-AssistantImages $financeSource 'FCC_FinanceAssistant'
}
if ($Agent -in 'All', 'Hr') {
    Export-AssistantImages $hrSource 'FCC_HrAssistant' -StandIns $hrStandIns -LauncherCrop $hrLauncherCrop
}
