<#
.SYNOPSIS
    Creates the web-sized Finance Assistant images in the X++ model from the source artwork.
.DESCRIPTION
    Source images: finance-agent\assets\finance-assistant\*.png (square, transparent background).
    Output: the model's AxResource image files in the repository copy under metadata\.
    Run scripts\sync-model.ps1 Import (when authorized) to copy them to the package store.
#>
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repo = Split-Path -Parent $PSScriptRoot
$source = Join-Path $repo 'finance-agent\assets\finance-assistant'
$target = Join-Path $repo 'metadata\FCC_KFASCustomization\FCC_KFASCustomization\AxResource\ResourceContent\Images'
New-Item -ItemType Directory -Force $target | Out-Null

# source file name = output file name, output edge length in pixels
$images = [ordered]@{
    'image-on-d365'       = @('FCC_FinanceAssistantLauncher', 192)
    'neutral-smile'       = @('FCC_FinanceAssistantNeutral', 440)
    'eyes-opened'         = @('FCC_FinanceAssistantEyesOpen', 440)
    'half-blink'          = @('FCC_FinanceAssistantHalfBlink', 440)
    'full-blink'          = @('FCC_FinanceAssistantFullBlink', 440)
    'head-slightly-left'  = @('FCC_FinanceAssistantHeadLeft', 440)
    'head-slightly-right' = @('FCC_FinanceAssistantHeadRight', 440)
    'thinking'            = @('FCC_FinanceAssistantThinking', 440)
    'loud-laugh'          = @('FCC_FinanceAssistantLaugh', 440)
}

foreach ($entry in $images.GetEnumerator()) {
    $name, $size = $entry.Value
    $original = [Drawing.Image]::FromFile((Join-Path $source "$($entry.Key).png"))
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
        $graphics.DrawImage($original, $rectangle, 0, 0, $original.Width, $original.Height, [Drawing.GraphicsUnit]::Pixel, $wrap)
        $bitmap.Save((Join-Path $target "$name.png"), [Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        $wrap.Dispose(); $graphics.Dispose(); $bitmap.Dispose(); $original.Dispose()
    }
}
Get-ChildItem $target -Filter 'FCC_FinanceAssistant*.png' | Select-Object Name, Length
