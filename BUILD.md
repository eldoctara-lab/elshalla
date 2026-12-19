# Karkaba (كركبة) Android app: build and release notes

Repo: https://github.com/eldoctara-lab/elshalla (public). This file never holds secrets.

## Identity
- Package / applicationId: `com.eldara.elshalla` (never change it, updates and the signing identity depend on it)
- App name: Karkaba. Start.io app ID 211393080 (in AndroidManifest meta-data and MainActivity).
- Signing key alias: `karkaba`. Store password and key password are the same value.
- Signing cert SHA-256: `0D:88:30:78:9C:29:3F:99:97:4D:FE:97:F7:C8:9E:BD:C5:60:D3:DC:90:F3:93:BE:D5:6E:AD:EF:B2:38:20:66`
  Every APK from v33 on is signed with this key. A different key makes Android refuse the update.

## Where the pieces live
- Source of the Android project: asset `karkaba-android-src-v39.zip` on the v39 GitHub Release (build.gradle files, app/src with Java, res, and the bundled web game in assets/www). For later versions, zip the same files again and attach the zip to that release.
- Keystore and its password: Google Drive, private folder «Karkaba backup (private)»: `karkaba-signing-key.jks` plus `KEYSTORE-BACKUP.txt` (password line and the base64 backup). Cert SHA-256 must match the line above. (The old private repo `eldoctara-lab/karkaba-keys` no longer exists; the Drive copy is the source of truth.) Never put the keystore or password in this public repo.
- APKs: GitHub Releases (one asset named `Karkaba.apk` per tag, v33 onward). The newest copy is also committed here as `Karkaba.apk` (served by Pages).
- Website (games, `apk.html`, icons): files in this repo's `main` branch, served at https://eldoctara-lab.github.io/elshalla/
- Update feed the app reads: `https://api.github.com/repos/eldoctara-lab/elshalla/releases/latest` (tag name `vNN` is the version; the app compares NN with its versionCode and downloads the `Karkaba.apk` asset). Fallback: the redirect of `https://github.com/eldoctara-lab/elshalla/releases/latest`. See `UpdateChecker.java`.

## versionCode rule
`versionCode` = the release number NN, `versionName` = `'NN.0'`, tag = `vNN`. Edit both in `app/build.gradle`. Always increase by one. The release tag must match, or the updater will mis-compare.

## Build
Toolchain used: JDK 17, Gradle 8.7, Android Gradle Plugin 8.5.2, compileSdk 34, build-tools 34.0.0, minSdk 21.
```
unzip karkaba-android-src-v39.zip -d karkaba && cd karkaba
echo "sdk.dir=/path/to/android-sdk" > local.properties
export JAVA_HOME=/path/to/jdk-17 ANDROID_HOME=/path/to/android-sdk
export KS_FILE=/path/to/karkaba.jks KS_PASS='<password from karkaba-keys>'
gradle --no-daemon :app:assembleRelease
```
Output: `app/build/outputs/apk/release/app-release.apk`. Check with `aapt2 dump badging` (package and versionCode) and `apksigner verify --print-certs` (cert SHA-256 must match the one above). Rename the file to `Karkaba.apk`.

## Publish a release
1. GitHub, repo elshalla, Releases, Draft a new release. Tag `vNN`, target `main`, title `vNN`.
2. Attach the APK. GitHub may prefix the name with `1-`; rename the asset to exactly `Karkaba.apk`.
3. Keep "Set as the latest release" selected, then Publish. (The updater reads the Latest release.)
4. Actions, workflow `host-apk`, Run workflow on `main`. This copies the Latest release APK into `Karkaba.apk` in this repo and triggers a Pages build. The run triggered automatically by publishing fails; that is expected. The manual run is the one that matters.
5. Verify: the sha256 of `https://github.com/eldoctara-lab/elshalla/releases/latest/download/Karkaba.apk` equals the sha256 of `https://eldoctara-lab.github.io/elshalla/Karkaba.apk` (Pages can take a few minutes).

## Do not
- Do not change the package name or the signing key.
- Do not delete old releases (they are the backup of past APKs and of the source zip), and do not unmark the Latest release.
- Do not commit the keystore or password here.
