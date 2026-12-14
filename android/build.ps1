# Builds TVMenu.apk (the onn box app) without Android Studio or Gradle.
# Run:  powershell -ExecutionPolicy Bypass -File build.ps1
$ErrorActionPreference = "Stop"

$here    = $PSScriptRoot
$menu    = Split-Path $here -Parent                 # the TV Menu folder (index.html etc.)
$sdk     = "C:\Users\Aiden\Android\sdk"
$bt      = "$sdk\build-tools\34.0.0"
$jar     = "$sdk\platforms\android-34\android.jar"
$keyDir  = "C:\Users\Aiden\Android\signing"
$ks      = "$keyDir\tvmenu.jks"
$ksPass  = "$keyDir\tvmenu-pass.txt"
$build   = "$here\build"
$out     = "$here\TVMenu.apk"
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21.0.10"
$jdk = "$env:JAVA_HOME\bin"

function Run($exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "$([IO.Path]::GetFileName($exe)) failed (exit $LASTEXITCODE)" }
}

# Fresh build folder
if (Test-Path $build) { Remove-Item -Recurse -Force $build -Confirm:$false }
New-Item -ItemType Directory -Force "$build\assets\menu", "$build\gen", "$build\classes", "$build\dex" | Out-Null

# 1. Bundle the current menu files (used when offline / before the online menu is set up)
Get-ChildItem $menu -File | Where-Object { $_.Extension -in ".html", ".js", ".css" } |
    Copy-Item -Destination "$build\assets\menu"

# 2. Resources + manifest
# Always goes up, one per minute (must stay above the first builds, which used yyMMddHH = 26121322)
$version = 30000000 + [int]((Get-Date) - [datetime]"2026-01-01").TotalMinutes
Run "$bt\aapt2.exe" compile --dir "$here\res" -o "$build\res.zip"
Run "$bt\aapt2.exe" link -o "$build\base.apk" -I $jar --manifest "$here\AndroidManifest.xml" `
    --java "$build\gen" --min-sdk-version 26 --target-sdk-version 34 `
    --version-code $version --version-name (Get-Date -Format "yyyy.MM.dd.HHmm") "$build\res.zip"

# 3. Compile Java -> classes -> dex
$sources = @(Get-ChildItem "$here\src", "$build\gen" -Recurse -Filter *.java | ForEach-Object FullName)
Run "$jdk\javac.exe" -nowarn "-Xlint:-options" -source 8 -target 8 -encoding UTF-8 -cp $jar -d "$build\classes" @sources
Run "$jdk\jar.exe" --create --file "$build\classes.jar" -C "$build\classes" .
Run "$bt\d8.bat" --release --lib $jar --min-api 26 --output "$build\dex" "$build\classes.jar"

# 4. Put classes.dex and the menu files into the APK
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open("$build\base.apk", "Update")
[void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$build\dex\classes.dex", "classes.dex")
# Menu files go in by hand (aapt2 -A on Windows writes backslashes into the paths, which Android can't find)
foreach ($f in Get-ChildItem "$build\assets\menu" -File) {
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, "assets/menu/$($f.Name)")
}
$zip.Dispose()

# 5. Align + sign (the signing key is made once and reused, so updates install over the old app)
Run "$bt\zipalign.exe" -p -f 4 "$build\base.apk" "$build\aligned.apk"
if (-not (Test-Path $ks)) {
    New-Item -ItemType Directory -Force $keyDir | Out-Null
    $pass = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 24 | ForEach-Object { [char]$_ })
    Set-Content -Path $ksPass -Value $pass -NoNewline -Encoding ascii
    Run "$jdk\keytool.exe" -genkeypair -keystore $ks -alias tvmenu -keyalg RSA -keysize 2048 `
        -validity 10000 -storepass $pass -keypass $pass -dname "CN=TV Menu"
}
Run "$bt\apksigner.bat" sign --ks $ks --ks-key-alias tvmenu --ks-pass "file:$ksPass" --out $out "$build\aligned.apk"
Run "$bt\apksigner.bat" verify $out

"Built $out  (version $version, $([math]::Round((Get-Item $out).Length / 1KB)) KB)"
