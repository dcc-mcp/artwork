param(
  [Parameter(Mandatory = $true)]
  [string]$PackDir
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PackDir).Path
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$contract = Get-Content -LiteralPath (Join-Path $repoRoot 'studio\cursors\contract.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$m = Get-Content -LiteralPath (Join-Path $root 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$expectedSizes = @($contract.native_cursor_sizes)
$actualSizes = @($m.native_cursor_sizes)
if ($actualSizes.Count -eq 0 -or ($actualSizes -join ',') -ne ($expectedSizes -join ',')) {
  throw "Manifest native_cursor_sizes mismatch: expected [$($expectedSizes -join ',')], got [$($actualSizes -join ',')]"
}

$expectedStates = @($contract.state_contract.runtime_actions) + @($contract.state_contract.presentation_overrides)
$expectedThemes = @()
foreach ($prop in $contract.roles.PSObject.Properties) {
  foreach ($st in $expectedStates) {
    $expectedThemes += "$($prop.Name).$st"
  }
}

$themeMap = @{}
foreach ($t in $m.themes.PSObject.Properties) {
  $themeMap[$t.Name] = $t.Value
}
if ($themeMap.Count -eq 0) {
  throw "Manifest themes must not be empty"
}
$missingThemes = @($expectedThemes | Where-Object { -not $themeMap.ContainsKey($_) })
if ($missingThemes.Count -gt 0) {
  throw "Manifest is missing $($missingThemes.Count) required theme(s): $($missingThemes[0])"
}
foreach ($name in $expectedThemes) {
  $rel = $themeMap[$name].windows_cur
  if ([string]::IsNullOrWhiteSpace($rel)) {
    throw "Manifest theme '$name' has empty windows_cur path"
  }
  $curPath = Join-Path $root ($rel -replace '/', '\')
  if (-not (Test-Path -LiteralPath $curPath -PathType Leaf)) {
    throw "Missing CUR file for theme '$name': $rel"
  }
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class BuddyCursorNativeCheck {
  [StructLayout(LayoutKind.Sequential)]
  public struct ICONINFO {
    [MarshalAs(UnmanagedType.Bool)] public bool fIcon;
    public uint xHotspot, yHotspot;
    public IntPtr hbmMask, hbmColor;
  }
  [StructLayout(LayoutKind.Sequential)]
  public struct BITMAP {
    public int bmType, bmWidth, bmHeight, bmWidthBytes;
    public ushort bmPlanes, bmBitsPixel;
    public IntPtr bmBits;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  public static extern IntPtr LoadImage(IntPtr h, string name, uint type, int cx, int cy, uint flags);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool GetIconInfo(IntPtr h, out ICONINFO i);
  [DllImport("user32.dll")]
  public static extern bool DestroyCursor(IntPtr h);
  [DllImport("gdi32.dll", SetLastError = true)]
  public static extern int GetObject(IntPtr h, int size, out BITMAP bm);
  [DllImport("gdi32.dll")]
  public static extern bool DeleteObject(IntPtr h);
}
'@

$results = foreach ($themeName in $expectedThemes) {
  foreach ($size in $expectedSizes) {
    $curPath = Join-Path $root ($themeMap[$themeName].windows_cur -replace '/', '\')
    $h = [BuddyCursorNativeCheck]::LoadImage([IntPtr]::Zero, $curPath, 2, $size, $size, 16)
    $i = New-Object BuddyCursorNativeCheck+ICONINFO
    $bm = New-Object BuddyCursorNativeCheck+BITMAP
    $good = $false
    $x = [int][Math]::Round($m.logical_anchor[0] * $size / 32)
    $y = [int][Math]::Round($m.logical_anchor[1] * $size / 32)
    if ($h -ne [IntPtr]::Zero) {
      try {
        $info = [BuddyCursorNativeCheck]::GetIconInfo($h, [ref]$i)
        $bitmap = $false
        if ($i.hbmColor -ne [IntPtr]::Zero) {
          $bitmap = [BuddyCursorNativeCheck]::GetObject(
            $i.hbmColor,
            [Runtime.InteropServices.Marshal]::SizeOf([type][BuddyCursorNativeCheck+BITMAP]),
            [ref]$bm
          ) -gt 0
        }
        $good = $info -and $bitmap -and (-not $i.fIcon) -and
          ($i.xHotspot -eq $x) -and ($i.yHotspot -eq $y) -and
          ($bm.bmWidth -eq $size) -and ($bm.bmHeight -eq $size) -and ($bm.bmBitsPixel -eq 32)
      } finally {
        if ($i.hbmColor -ne [IntPtr]::Zero) { [BuddyCursorNativeCheck]::DeleteObject($i.hbmColor) | Out-Null }
        if ($i.hbmMask -ne [IntPtr]::Zero) { [BuddyCursorNativeCheck]::DeleteObject($i.hbmMask) | Out-Null }
        [BuddyCursorNativeCheck]::DestroyCursor($h) | Out-Null
      }
    }
    [pscustomobject]@{
      theme = $themeName
      size = $size
      hotspot = @($i.xHotspot, $i.yHotspot)
      expected = @($x, $y)
      bitmap = @($bm.bmWidth, $bm.bmHeight, $bm.bmBitsPixel)
      passed = $good
    }
  }
}

$failed = @($results | Where-Object { -not $_.passed })
Write-Output ("Native CUR checks: " + ($results.Count - $failed.Count) + "/" + $results.Count + " passed")
if ($failed.Count -gt 0) {
  throw "Native CUR verification failed ($($failed.Count) failures)"
}
