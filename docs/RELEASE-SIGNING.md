# Release signing and release builds

Status 2026-11-13. Nothing here generates, replaces or commits a signing key.

## Android

`android/app/build.gradle` signs the `release` build type only when the four values below are supplied from outside the
repository. Either source works; the file wins when both exist.

| Value | `android/keystore.properties` (git-ignored) | Environment variable |
| --- | --- | --- |
| Keystore path, relative to `android/` or absolute | `storeFile` | `AYAHFLOW_KEYSTORE` |
| Keystore password | `storePassword` | `AYAHFLOW_KEYSTORE_PASSWORD` |
| Key alias | `keyAlias` | `AYAHFLOW_KEY_ALIAS` |
| Key password | `keyPassword` | `AYAHFLOW_KEY_PASSWORD` |

`.gitignore` excludes `keystore.properties`, `*.jks` and `*.keystore`.

Build (after `npm run native:prepare && npx cap sync android`):

```bash
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@21 ./gradlew --offline assembleRelease
```

- Without the values: the build succeeds and writes `app/build/outputs/apk/release/app-release-unsigned.apk`
  (verified 2026-11-13 at `c18cfaf`: BUILD SUCCESSFUL, 35.8 MB). An unsigned APK cannot be installed or uploaded.
- With the values: the same task writes a signed `app-release.apk`; `bundleRelease` writes the `.aab` Google Play needs.
  Not verified: no upload key exists on this Mac.

**Blocker (owner).** Create the upload key once, keep it and its passwords outside the repository and backed up (Play App
Signing can hold the app signing key; losing the upload key needs a reset through Play support):

```bash
keytool -genkeypair -v -keystore ayahflow-upload.jks -alias ayahflow-upload -keyalg RSA -keysize 2048 -validity 10000
```

### Code shrinking (R8)

`minifyEnabled` stays `false`. The app is a web view shell: almost all of the 35.8 MB is web assets (athan audio, Quran
font and text), which R8 does not shrink; the Java side is Capacitor, its plugins and the reminder plugin. The expected
gain is small, and shrinking can break Capacitor plugin reflection and the widgets' receivers unless keep rules are
right. It should be evaluated as its own change: build with R8 and Capacitor's keep rules, then run that exact APK on a
device (launch, reminders, widgets, audio, saved data) before turning it on. Not done: no Android device or emulator was
available.

## iOS

- Release **archive**: `xcodebuild … -configuration Release … archive` succeeds (see `RELEASE-CHECKLIST.md`, round
  2026-11-13, for the commit and what was inspected).
- The archive is signed with the **Apple Development** identity (`get-task-allow` is true). That proves compilation and
  packaging, not distribution.
- **Export / App Store validation is blocked**: this Mac's keychain holds only the development identity. A distribution
  export needs an Apple Distribution certificate and an App Store provisioning profile for the app and for
  `com.buildwithabdallah.ayahflow.widget`, or automatic signing with App Store Connect access. Creating them changes the
  developer account, so it is left to the owner (Xcode › Organizer › Distribute App › TestFlight & App Store, or
  `xcodebuild -exportArchive` with an `ExportOptions.plist` using method `app-store-connect`).
- Export compliance: `Info.plist` has no `ITSAppUsesNonExemptEncryption` key, so App Store Connect will ask on each
  upload. The app uses only HTTPS and SHA-256 checks; the owner can answer once and, if they wish, add the key as `false`.
