param([ValidateRange(1024,65535)][int]$Port = 4317, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$address = 'http://127.0.0.1:' + $Port + '/'
$webRoot = Join-Path $PSScriptRoot 'app/dist'
if (-not (Test-Path -LiteralPath (Join-Path $webRoot 'index.html') -PathType Leaf)) {
  throw 'Build belum tersedia. Di folder app jalankan npm.cmd ci lalu npm.cmd run build. Buka launcher kembali setelah build selesai.'
}
$webRoot = (Resolve-Path -LiteralPath $webRoot).Path
$contentTypes = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'application/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.svg' = 'image/svg+xml'; '.json' = 'application/json; charset=utf-8'
  '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.woff2' = 'font/woff2'; '.txt' = 'text/plain; charset=utf-8'
}
$assets = [Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
$assets['/'] = Join-Path $webRoot 'index.html'
foreach ($asset in Get-ChildItem -LiteralPath $webRoot -Recurse -File) {
  $relativeAsset = $asset.FullName.Substring($webRoot.Length).Replace('\','/')
  $assets[$relativeAsset] = $asset.FullName
}
$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
try {
  $listener.Start()
} catch [Net.Sockets.SocketException] {
  $alreadyRunning = $false
  try {
    $check = Invoke-WebRequest -Uri ($address + '__play-route-local') -UseBasicParsing -TimeoutSec 2
    $alreadyRunning = $check.Content -eq 'PLAY_ROUTE_M3141'
  } catch {}
  if (-not $alreadyRunning) { throw "Port $Port masih dipakai. Hentikan preview Play Route lama dengan Ctrl+C, lalu buka lagi versi upgrade." }
  if (-not $NoBrowser) { Start-Process $address }
  exit
}
$encoding = [Text.Encoding]::UTF8
Write-Host 'Play Route by PlayMedia - Preview lokal M3.1.4.1'
Write-Host $address
Write-Host 'Biarkan jendela ini terbuka selama menggunakan Play Route. Tekan Ctrl+C untuk berhenti.'
if (-not $NoBrowser) { Start-Process $address }
try {
  while ($true) {
    $peer = $listener.AcceptTcpClient()
    try {
      $peer.ReceiveTimeout = 4000
      $peer.SendTimeout = 4000
      $stream = $peer.GetStream()
      $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII)
      $line = $reader.ReadLine()
      if (-not $line) { continue }
      $parts = $line.Split(' ')
      if ($parts.Length -lt 3) { continue }
      $method = $parts[0]
      $requestPath = [Uri]::UnescapeDataString(($parts[1] -split '\?',2)[0])
      $requestHost = ''
      for ($index = 0; $index -lt 60; $index++) {
        $header = $reader.ReadLine()
        if (-not $header) { break }
        if ($header.StartsWith('Host:', [StringComparison]::OrdinalIgnoreCase)) { $requestHost = $header.Substring(5).Trim() }
      }
      $code = '200 OK'
      $contentType = 'text/plain; charset=utf-8'
      if ($requestHost -ne ('127.0.0.1:' + $Port)) {
        $code = '403 Forbidden'; $bytes = $encoding.GetBytes('Only the local preview address is supported.')
      } elseif ($method -notin 'GET','HEAD') {
        $code = '405 Method Not Allowed'; $bytes = $encoding.GetBytes('Method not allowed.')
      } elseif ($requestPath -eq '/__play-route-local') {
        $bytes = $encoding.GetBytes('PLAY_ROUTE_M3141')
      } elseif ($assets.ContainsKey($requestPath)) {
        $file = $assets[$requestPath]
        $extension = [IO.Path]::GetExtension($file)
        if ($contentTypes.ContainsKey($extension)) { $contentType = $contentTypes[$extension] }
        $bytes = [IO.File]::ReadAllBytes($file)
      } else {
        $code = '404 Not Found'; $bytes = $encoding.GetBytes('File not found.')
      }
      $break = [string][char]13 + [char]10
      $headers = 'HTTP/1.1 ' + $code + $break +
        'Content-Type: ' + $contentType + $break + 'Content-Length: ' + $bytes.Length + $break +
        'X-Content-Type-Options: nosniff' + $break + 'Cache-Control: no-store' + $break + 'Connection: close' + $break + $break
      $head = [Text.Encoding]::ASCII.GetBytes($headers)
      $stream.Write($head,0,$head.Length)
      if ($method -ne 'HEAD') { $stream.Write($bytes,0,$bytes.Length) }
    } catch [IO.IOException] {
      # Browsers may close unused connections before making a request.
    } catch {
      Write-Verbose $_.Exception.Message
    } finally {
      $peer.Close()
    }
  }
} finally {
  $listener.Stop()
}


