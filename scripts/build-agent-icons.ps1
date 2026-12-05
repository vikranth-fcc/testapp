<#
.SYNOPSIS
    Creates the app icons of the HR agent for Copilot Studio and Teams.
.DESCRIPTION
    color.png    192 x 192, the head-only artwork on a full light purple square, inside the
                 120 x 120 center area that Teams keeps for a logo.
    outline.png   32 x 32, a white line drawing of the head on a transparent background.
    Output: hr-agent\assets\app-icons\. Nothing is uploaded and the D365 model is not changed.
.EXAMPLE
    .\scripts\build-agent-icons.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repo = Split-Path -Parent $PSScriptRoot
$source = Join-Path $repo 'hr-agent\assets\hr-assistant\image-on-d365.png'
$target = Join-Path $repo 'hr-agent\assets\app-icons'
New-Item -ItemType Directory -Force $target | Out-Null

# Color icon. The same light purple as the disc of the D365 launcher.
$original = [Drawing.Image]::FromFile($source)
$bitmap = New-Object Drawing.Bitmap(192, 192, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
try {
    $graphics.InterpolationMode = 'HighQualityBicubic'
    $graphics.PixelOffsetMode = 'HighQuality'
    $graphics.Clear([Drawing.Color]::FromArgb(255, 237, 226, 252))
    $graphics.DrawImage($original, (New-Object Drawing.Rectangle(35, 35, 122, 122)))
    $bitmap.Save((Join-Path $target 'color.png'), [Drawing.Imaging.ImageFormat]::Png)
}
finally { $graphics.Dispose(); $bitmap.Dispose(); $original.Dispose() }

# Outline icon: head, headset, visor, eyes, and smile in white only.
$bitmap = New-Object Drawing.Bitmap(32, 32, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$pen = New-Object Drawing.Pen([Drawing.Color]::White, 2)
$brush = New-Object Drawing.SolidBrush([Drawing.Color]::White)
try {
    $graphics.SmoothingMode = 'AntiAlias'
    $graphics.DrawEllipse($pen, 4, 6, 24, 21)       # head
    $graphics.DrawArc($pen, 4, 2, 24, 20, 190, 160) # headset band
    $graphics.FillEllipse($brush, 1, 13, 5, 8)      # left ear
    $graphics.FillEllipse($brush, 26, 13, 5, 8)     # right ear
    $graphics.FillEllipse($brush, 10, 13, 4, 5)     # left eye
    $graphics.FillEllipse($brush, 18, 13, 4, 5)     # right eye
    $graphics.DrawArc($pen, 12, 17, 8, 6, 20, 140)  # smile
    $bitmap.Save((Join-Path $target 'outline.png'), [Drawing.Imaging.ImageFormat]::Png)
}
finally { $pen.Dispose(); $brush.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }

Get-ChildItem $target -Filter *.png | Select-Object Name, Length
