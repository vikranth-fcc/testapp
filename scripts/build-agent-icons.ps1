<#
.SYNOPSIS
    Creates the app icons of the Finance and HR agents for Copilot Studio and Teams.
.DESCRIPTION
    color.png    192 x 192, the agent's head on a full light square (blue for Finance, purple
                 for HR), inside the 120 x 120 center area that Teams keeps for a logo.
                 Finance uses the head picture supplied by the author, which has its own background.
    outline.png   32 x 32, a white line drawing of the head on a transparent background.
    Output: finance-agent\assets\app-icons\ and hr-agent\assets\app-icons\. Nothing is uploaded
    and the D365 model is not changed.
.EXAMPLE
    .\scripts\build-agent-icons.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$repo = Split-Path -Parent $PSScriptRoot

# Head: x, y, width, height of the head in the source. Box: where it is drawn on the icon.
$agents = @(
    @{ Folder = 'finance-agent'; Source = 'app-icons\head-source.png'
       Head = @(0, 0, 1024, 1024); Box = @(14, 16, 164, 164); Background = @(210, 230, 253); Mirror = $true }
    @{ Folder = 'hr-agent'; Source = 'hr-assistant\image-on-d365.png'
       Head = @(0, 0, 1254, 1254); Box = @(35, 35, 122, 122); Background = @(237, 226, 252) }
)

foreach ($agent in $agents) {
    $assets = Join-Path $repo "$($agent.Folder)\assets"
    $target = Join-Path $assets 'app-icons'
    New-Item -ItemType Directory -Force $target | Out-Null

    # Color icon. A light tint of the agent's color, as on its D365 assistant.
    $original = [Drawing.Image]::FromFile((Join-Path $assets $agent.Source))
    $bitmap = New-Object Drawing.Bitmap(192, 192, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    try {
        $graphics.InterpolationMode = 'HighQualityBicubic'
        $graphics.PixelOffsetMode = 'HighQuality'
        $graphics.Clear([Drawing.Color]::FromArgb(255, $agent.Background[0], $agent.Background[1], $agent.Background[2]))
        $box = New-Object Drawing.Rectangle($agent.Box[0], $agent.Box[1], $agent.Box[2], $agent.Box[3])
        $head = New-Object Drawing.Rectangle($agent.Head[0], $agent.Head[1], $agent.Head[2], $agent.Head[3])
        # Mirror at the edges, so that no seam shows around a picture that has its own background.
        $wrap = New-Object Drawing.Imaging.ImageAttributes
        if ($agent.Mirror) { $wrap.SetWrapMode([Drawing.Drawing2D.WrapMode]::TileFlipXY) }
        if ($agent.Mirror) { $graphics.DrawImage($original, $box, $head.X, $head.Y, $head.Width, $head.Height, [Drawing.GraphicsUnit]::Pixel, $wrap) }
        else { $graphics.DrawImage($original, $box, $head, [Drawing.GraphicsUnit]::Pixel) }
        $wrap.Dispose()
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

    Get-ChildItem $target -Filter *.png | Select-Object FullName, Length
}
