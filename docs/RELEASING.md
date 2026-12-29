# Releasing

1. Everything in [Testing](TESTING.md) is green on `develop`.
2. Set `versionName` and `versionCode` in `android/app/build.gradle.kts` as [Versions](VERSIONS.md) says, and the badge in the README.
3. Give the version in the changelog its date: the day it is published.
4. Merge `develop` into `main` with a merge commit and wait for green. Tag it: `git tag -a v0.1.0 -m "Tingdong 0.1.0 Dida"`.
5. Publish on GitHub with the changelog entry as its text. Alphas and candidates are marked as pre-releases.

An alpha may be source only. From the first candidate on there is a download, which needs the release key:

```sh
tools/fetch.sh
export TINGDONG_KEYSTORE=/path/to/tingdong.jks          # and TINGDONG_KEYSTORE_PASSWORD
(cd android && ./gradlew :app:assembleRelease)
mkdir -p dist && cp android/app/build/outputs/apk/release/app-release.apk dist/tingdong-arm64.apk
apksigner verify --print-certs dist/tingdong-arm64.apk   # must name your key, not "Android Debug"
(cd dist && sha256sum *.apk > SHA256SUMS)
```

## The release key

Android refuses an update signed with another key, so there is one key for good. Make it once and keep a copy somewhere safe. It never goes in the repository.

```sh
keytool -genkeypair -keystore tingdong.jks -alias tingdong -keyalg RSA -keysize 4096 -validity 10000
```

Without `TINGDONG_KEYSTORE` the build uses the debug key, which is fine for your own phone but not for a download.
