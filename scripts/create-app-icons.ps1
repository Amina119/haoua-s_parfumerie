$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\public'
foreach ($variant in '192', '512', 'maskable') {
    $size = if ($variant -eq '192') { 192 } else { 512 }
    $image = [Drawing.Bitmap]::new($size, $size)
    $g = [Drawing.Graphics]::FromImage($image)
    $g.SmoothingMode = 'AntiAlias'
    $g.Clear([Drawing.ColorTranslator]::FromHtml('#552239'))
    $g.ScaleTransform($size / 100, $size / 100)
    if ($variant -eq 'maskable') {
        $g.TranslateTransform(8, 8)
        $g.ScaleTransform(0.84, 0.84)
    }
    $gold = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#edc99f'))
    $label = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#fff2df'))
    $ink = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#552239'))
    $g.FillRectangle($gold, 40, 17, 20, 8)
    $g.FillRectangle($label, 44, 26, 12, 8)
    $outline = [Drawing.Point[]]@(
        [Drawing.Point]::new(40,34), [Drawing.Point]::new(60,34),
        [Drawing.Point]::new(72,43), [Drawing.Point]::new(72,78),
        [Drawing.Point]::new(69,81), [Drawing.Point]::new(31,81),
        [Drawing.Point]::new(28,78), [Drawing.Point]::new(28,43)
    )
    $g.FillPolygon($gold, $outline)
    $g.FillRectangle($label, 33, 49, 34, 21)
    $g.FillEllipse($ink, 46, 54, 8, 11)
    $image.Save((Join-Path $out "parfumerie-$variant.png"), [Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $image.Dispose()
    $gold.Dispose()
    $label.Dispose()
    $ink.Dispose()
}
