$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

try {
  Write-Host '[1/5] Memeriksa Node.js...' -ForegroundColor Cyan
  $nodeVersion = & node -v
  if ($LASTEXITCODE -ne 0) {
    throw 'Node.js tidak tersedia di PATH.'
  }
  Write-Host "      Node.js $nodeVersion"

  Write-Host '[2/5] Memeriksa sintaks modul ESM (.mjs)...' -ForegroundColor Cyan
  $mjsFiles = @(
    Get-ChildItem -Path (Join-Path $repoRoot 'landing') -Recurse -Filter '*.mjs' -File |
      Where-Object { $_.FullName -notmatch '[\\/]vendor[\\/]' }
  ) + @(
    Get-ChildItem -Path (Join-Path $repoRoot 'scripts') -Recurse -Filter '*.mjs' -File
  )

  foreach ($file in $mjsFiles) {
    & node --check $file.FullName
    if ($LASTEXITCODE -ne 0) {
      throw "Galat sintaks pada: $($file.FullName)"
    }
  }
  Write-Host "      $($mjsFiles.Count) berkas .mjs valid."

  Write-Host '[3/5] Menjalankan suite tes Node...' -ForegroundColor Cyan
  $testFiles = Get-ChildItem -Path (Join-Path $repoRoot 'landing\test') -Filter '*.test.mjs' -File |
    Sort-Object Name |
    ForEach-Object { $_.FullName }
  if ($testFiles.Count -eq 0) {
    throw 'Tidak ada berkas tes di landing/test.'
  }
  & node --test @testFiles
  if ($LASTEXITCODE -ne 0) {
    throw 'Suite tes Node gagal.'
  }

  Write-Host '[4/5] Menjalankan build statis...' -ForegroundColor Cyan
  & node (Join-Path $repoRoot 'scripts\build-static.mjs')
  if ($LASTEXITCODE -ne 0) {
    throw 'Build statis gagal.'
  }

  Write-Host '[5/5] Memverifikasi artefak dist/ dan batas keamanan...' -ForegroundColor Cyan
  $catalog = Get-Content (Join-Path $repoRoot 'assets\geo\country-catalog.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $expectedCountries = $catalog.countries.Count
  if ($expectedCountries -le 0) {
    throw 'Katalog negara kosong.'
  }

  $distRoot = Join-Path $repoRoot 'dist'
  $requiredFiles = @(
    'index.html',
    '404.html',
    'landing\index.html',
    'masuk\index.html',
    'dashboard\index.html',
    'landing\profile\index.json'
  )
  foreach ($rel in $requiredFiles) {
    $target = Join-Path $distRoot $rel
    if (-not (Test-Path $target)) {
      throw "Berkas wajib dist/ tidak ditemukan: $rel"
    }
  }

  $profileDirs = (Get-ChildItem -Path (Join-Path $distRoot 'profil') -Directory).Count
  $cardFiles = (Get-ChildItem -Path (Join-Path $distRoot 'landing\profile\data') -Filter '*.json' -File).Count
  $basicsFiles = (Get-ChildItem -Path (Join-Path $distRoot 'landing\profile\basics') -Filter '*.json' -File).Count
  $dossierFiles = (Get-ChildItem -Path (Join-Path $distRoot 'landing\profile\dossier') -Filter '*.json' -File).Count

  if ($profileDirs -ne $expectedCountries) {
    throw "Jumlah profil HTML ($profileDirs) tidak cocok dengan katalog ($expectedCountries)."
  }
  if ($cardFiles -ne $expectedCountries) {
    throw "Jumlah kartu JSON ($cardFiles) tidak cocok dengan katalog ($expectedCountries)."
  }
  if ($basicsFiles -ne $expectedCountries) {
    throw "Jumlah paket Dasar JSON ($basicsFiles) tidak cocok dengan katalog ($expectedCountries)."
  }
  if ($dossierFiles -ne $expectedCountries) {
    throw "Jumlah dossier JSON ($dossierFiles) tidak cocok dengan katalog ($expectedCountries)."
  }

  $distMjs = Get-ChildItem -Path (Join-Path $distRoot 'landing') -Recurse -Filter '*.mjs' -File |
    Where-Object { $_.FullName -notmatch '[\\/]vendor[\\/]' }
  foreach ($file in $distMjs) {
    $content = Get-Content $file.FullName -Raw -Encoding UTF8
    $imports = [regex]::Matches($content, "(?:from|import)\s+['""](\./[^'""]+)['""]")
    foreach ($match in $imports) {
      $relImport = $match.Groups[1].Value
      $resolved = Join-Path $file.DirectoryName $relImport
      if (-not (Test-Path $resolved)) {
        throw "Impor relatif putus di dist/: $($file.Name) -> $relImport"
      }
    }
  }

  if (Test-Path (Join-Path $distRoot '.env')) {
    throw 'Pelanggaran keamanan: .env tersalin ke dist/.'
  }
  if (Test-Path (Join-Path $distRoot 'landing\nara-study-api.mjs')) {
    throw 'Pelanggaran keamanan: modul server nara-study-api.mjs tersalin ke dist/.'
  }
  foreach ($serverMod in @('auth-api.mjs', 'smtp-client.mjs')) {
    if (Test-Path (Join-Path $distRoot "landing\$serverMod")) {
      throw "Pelanggaran keamanan: modul server $serverMod tersalin ke dist/."
    }
  }

  $envFile = Join-Path $repoRoot '.env'
  if (Test-Path $envFile) {
    $envLines = Get-Content $envFile -Encoding UTF8
    foreach ($line in $envLines) {
      if ($line -match '^\s*(TOKENHARBOR_API_KEY|TOKENROUTER_API_KEY|GEMINI_API_KEY|SMTP_PASS|RESEND_API_KEY|AUTH_SESSION_SECRET|GOOGLE_CLIENT_SECRET)\s*=\s*(.+?)\s*$') {
        $secretName = $Matches[1]
        $secretVal = $Matches[2].Trim().Trim('"', "'")
        if ($secretVal.Length -ge 8) {
          foreach ($htmlRel in @('masuk\index.html', 'dashboard\index.html', 'landing\index.html')) {
            $htmlText = Get-Content (Join-Path $distRoot $htmlRel) -Raw -Encoding UTF8
            if ($htmlText.Contains($secretVal)) {
              throw "Pelanggaran keamanan: $secretName bocor ke dist/$htmlRel."
            }
          }
        }
      }
    }
  }

  Write-Host ''
  Write-Host "VERIFY PASS · $($mjsFiles.Count) modul valid · $($testFiles.Count) suite tes lulus · $expectedCountries negara lengkap di dist/ · 0 kebocoran rahasia." -ForegroundColor Green
  exit 0
} catch {
  Write-Error $_
  exit 1
} finally {
  Pop-Location
}
