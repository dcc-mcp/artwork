param(
  [Parameter(Mandatory = $true)]
  [string]$OutDir
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$contractPath = Join-Path $repoRoot 'studio\cursors\contract.json'
$contract = Get-Content -LiteralPath $contractPath -Raw -Encoding UTF8 | ConvertFrom-Json
$sizes = @($contract.native_cursor_sizes)
$logicalSize = [double]$contract.logical_size
$anchorX = [double]$contract.logical_anchor[0]
$anchorY = [double]$contract.logical_anchor[1]
$states = @($contract.state_contract.runtime_actions) + @($contract.state_contract.presentation_overrides)

New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
$outRoot = (Resolve-Path $OutDir).Path

function New-ArrowPolygon {
  [Drawing.PointF[]]$pts = @(
    [Drawing.PointF]::new(16, 16),
    [Drawing.PointF]::new(16, 56),
    [Drawing.PointF]::new(27, 45),
    [Drawing.PointF]::new(39, 62),
    [Drawing.PointF]::new(47, 56),
    [Drawing.PointF]::new(35, 40),
    [Drawing.PointF]::new(53, 39)
  )
  return ,$pts
}

function Render-ProfileCursor([string]$sourcePath, [string]$destPath, [string]$state, [string]$accent) {
  $im = [Drawing.Bitmap]::new($sourcePath)
  $bm = [Drawing.Bitmap]::new(128, 128, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($bm)
  try {
    $g.SmoothingMode = 'AntiAlias'
    $g.InterpolationMode = 'HighQualityBicubic'
    $g.PixelOffsetMode = 'HighQuality'
    $g.Clear([Drawing.Color]::Transparent)
    $color = [Drawing.ColorTranslator]::FromHtml($accent)
    $poly = New-ArrowPolygon

    if ($state -eq 'takeover') {
      $g.FillPolygon([Drawing.Brushes]::White, $poly)
      $pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(22, 27, 36), 4)
      $pen.LineJoin = 'Round'
      $g.DrawPolygon($pen, $poly)
      $pen.Dispose()
    } else {
      $g.DrawImage($im, [Drawing.Rectangle]::new(40, 40, 80, 80))
      $pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(22, 27, 36), 4)
      $pen.LineJoin = 'Round'
      $g.FillPolygon([Drawing.Brushes]::White, $poly)
      $g.DrawPolygon($pen, $poly)
      $pen.Dispose()

      if ($state -eq 'click') {
        $p = [Drawing.Pen]::new([Drawing.Color]::FromArgb(190, $color), 3)
        $g.DrawArc($p, 5, 5, 24, 24, 180, 190)
        $p.Dispose()
      }
      if ($state -in 'drag', 'app', 'transfer', 'record', 'system', 'text', 'key', 'waiting') {
        $p = [Drawing.Pen]::new([Drawing.Color]::FromArgb(230, $color), 4)
        $p.StartCap = 'Round'
        $p.EndCap = 'Round'
        $g.DrawArc($p, 43, 43, 78, 78, 5, 80)
        $p.Dispose()
      }
      if ($state -eq 'done') {
        $p = [Drawing.Pen]::new([Drawing.Color]::FromArgb(86, 211, 123), 4)
        $p.StartCap = 'Round'
        $p.EndCap = 'Round'
        $g.DrawLines($p, [Drawing.PointF[]]@(
          [Drawing.PointF]::new(109, 105),
          [Drawing.PointF]::new(114, 110),
          [Drawing.PointF]::new(123, 99)
        ))
        $p.Dispose()
      }
      if ($state -eq 'failed') {
        $p = [Drawing.Pen]::new([Drawing.Color]::FromArgb(251, 177, 63), 4)
        $p.StartCap = 'Round'
        $g.DrawLine($p, 115, 88, 115, 101)
        $g.FillEllipse([Drawing.Brushes]::Orange, 113, 104, 4, 4)
        $p.Dispose()
      }
    }
    $g.Flush()
    $bm.Save($destPath, [Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $g.Dispose()
    $bm.Dispose()
    $im.Dispose()
  }
}

function Convert-PngToDibBytes([string]$pngPath, [int]$size) {
  $bmp = [Drawing.Bitmap]::new($pngPath)
  try {
    $rect = [Drawing.Rectangle]::new(0, 0, $size, $size)
    $data = $bmp.LockBits($rect, [Drawing.Imaging.ImageLockMode]::ReadOnly, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $stride = $size * 4
      $xor = New-Object byte[] ($stride * $size)
      for ($y = 0; $y -lt $size; $y++) {
        $srcPtr = [IntPtr]::Add($data.Scan0, $y * $data.Stride)
        $dstOffset = ($size - 1 - $y) * $stride
        [Runtime.InteropServices.Marshal]::Copy($srcPtr, $xor, $dstOffset, $stride)
      }
    } finally {
      $bmp.UnlockBits($data)
    }
    $maskStride = [int][Math]::Ceiling($size / 32.0) * 4
    $andMask = New-Object byte[] ($maskStride * $size)
    $ms = New-Object IO.MemoryStream
    $bw = New-Object IO.BinaryWriter($ms)
    $bw.Write([uint32]40)                 # BITMAPINFOHEADER size
    $bw.Write([int32]$size)                # width
    $bw.Write([int32]($size * 2))          # height (XOR + AND)
    $bw.Write([uint16]1)                   # planes
    $bw.Write([uint16]32)                  # bit count
    $bw.Write([uint32]0)                   # compression (BI_RGB)
    $bw.Write([uint32]($xor.Length + $andMask.Length))
    $bw.Write([int32]0); $bw.Write([int32]0); $bw.Write([uint32]0); $bw.Write([uint32]0)
    $bw.Write($xor)
    $bw.Write($andMask)
    $bw.Flush()
    return ,$ms.ToArray()
  } finally {
    $bmp.Dispose()
  }
}

function Write-CurFile([string]$outPath, [array]$records) {
  $ms = New-Object IO.MemoryStream
  $bw = New-Object IO.BinaryWriter($ms)
  $bw.Write([uint16]0)                   # reserved
  $bw.Write([uint16]2)                   # type: 2 = CUR
  $bw.Write([uint16]$records.Count)
  $offset = 6 + 16 * $records.Count
  foreach ($rec in $records) {
    $bSize = if ($rec.size -ge 256) { [byte]0 } else { [byte]$rec.size }
    $bw.Write($bSize)
    $bw.Write($bSize)
    $bw.Write([byte]0)
    $bw.Write([byte]0)
    $bw.Write([uint16]$rec.hotX)
    $bw.Write([uint16]$rec.hotY)
    $bw.Write([uint32]$rec.dib.Length)
    $bw.Write([uint32]$offset)
    $offset += $rec.dib.Length
  }
  foreach ($rec in $records) { $bw.Write($rec.dib) }
  $bw.Flush()
  [IO.File]::WriteAllBytes($outPath, $ms.ToArray())
}

$takeoverMaster = Join-Path $repoRoot ($contract.shared_assets.takeover.path -replace '/', '\')
$manifestRoles = [ordered]@{}
$manifestThemes = [ordered]@{}

foreach ($prop in $contract.roles.PSObject.Properties) {
  $key = $prop.Name
  $role = $prop.Value
  $roleDir = Join-Path $outRoot $key
  New-Item -ItemType Directory -Path $roleDir -Force | Out-Null
  $files = [ordered]@{}

  foreach ($st in $states) {
    $masterOut = Join-Path $roleDir "$st-master.png"
    if ($role.kind -eq 'studio_profile') {
      $slot = $role.states.$st
      if ($slot -eq 'takeover') {
        Copy-Item -LiteralPath $takeoverMaster -Destination $masterOut -Force
      } else {
        $srcPng = Join-Path $repoRoot ($role.slots.$slot.path -replace '/', '\')
        Render-ProfileCursor $srcPng $masterOut $st $role.accent
      }
    } else {
      $pose = $role.states.$st
      if ($pose -eq 'takeover') {
        Copy-Item -LiteralPath $takeoverMaster -Destination $masterOut -Force
      } else {
        $srcPng = Join-Path $repoRoot ($role.sources.$pose.path -replace '/', '\')
        Copy-Item -LiteralPath $srcPng -Destination $masterOut -Force
      }
    }

    $pngMap = [ordered]@{}
    $records = @()
    $masterBmp = [Drawing.Bitmap]::new($masterOut)
    try {
      foreach ($n in $sizes) {
        $sizedOut = Join-Path $roleDir "$st-$n.png"
        $bm = [Drawing.Bitmap]::new($n, $n, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g = [Drawing.Graphics]::FromImage($bm)
        try {
          $g.InterpolationMode = 'HighQualityBicubic'
          $g.PixelOffsetMode = 'HighQuality'
          $g.DrawImage($masterBmp, [Drawing.Rectangle]::new(0, 0, $n, $n))
        } finally {
          $g.Dispose()
        }
        $bm.Save($sizedOut, [Drawing.Imaging.ImageFormat]::Png)
        $bm.Dispose()
        $pngMap["$n"] = "$key/$st-$n.png"
        $dib = Convert-PngToDibBytes $sizedOut $n
        $records += @{
          size = $n
          hotX = [int][Math]::Round($anchorX * $n / $logicalSize)
          hotY = [int][Math]::Round($anchorY * $n / $logicalSize)
          dib = $dib
        }
      }
    } finally {
      $masterBmp.Dispose()
    }

    $curOut = Join-Path $roleDir "$st.cur"
    Write-CurFile $curOut $records
    $files[$st] = [ordered]@{
      master = "$key/$st-master.png"
      png = $pngMap
      windows_cur = "$key/$st.cur"
    }
    $manifestThemes["$key.$st"] = [ordered]@{ windows_cur = "$key/$st.cur" }
  }

  $manifestRoles[$key] = [ordered]@{
    id = $role.id
    name = $role.name
    kind = $role.kind
    accent = $role.accent
    files = $files
  }
}

$manifest = [ordered]@{
  schema_version = $contract.schema_version
  version = $contract.version
  baseline_commit = $contract.baseline_commit
  native_cursor_sizes = $sizes
  logical_anchor = @($contract.logical_anchor[0], $contract.logical_anchor[1])
  roles = $manifestRoles
  themes = $manifestThemes
}
$manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $outRoot 'manifest.json') -Encoding UTF8
Write-Output ("Generated " + $manifestRoles.Count + " styles x " + $states.Count + " states (" + $manifestThemes.Count + " CUR files) -> " + $outRoot)
