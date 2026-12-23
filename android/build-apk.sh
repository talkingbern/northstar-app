#!/bin/sh
# Builds the Android app. Run with: npm run apk
# "npm run apk:test" builds Northstar Test instead: a separate app with its own data, for trying things out.
# Before each new version, raise versionCode in android/app/build.gradle by 1.
# Uses the tools in ~/Android (Java 21, Node 22 and the Android SDK).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME="$HOME/Android/jdk-21" ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$HOME/Android/node-22/bin:$JAVA_HOME/bin:$PATH"
npx vite build
rm -rf dist/northstar.apk dist/install # the website's download page must not end up inside the app
npx cap sync android
if [ ! -f "$HOME/northstar-signing-key/key.properties" ]; then
  echo "Signing key not found in ~/northstar-signing-key. Put it back before building." >&2
  exit 1
fi
cd android
if [ "$1" = "test" ]; then
  sh ./gradlew assembleRelease -PtestApp
  mkdir -p ../test-app && cp app/build/outputs/apk/release/app-release.apk ../test-app/northstar-test.apk
  echo "Done: test-app/northstar-test.apk (not published)."
else
  sh ./gradlew assembleRelease
  # Phones only update an app signed with the same key as before. Every download so far used this one,
  # so refuse to publish anything else: it would make "Update" fail for everyone.
  KEY=$(ls -d "$ANDROID_HOME"/build-tools/*/ | tail -1)apksigner
  if ! "$KEY" verify --print-certs app/build/outputs/apk/release/app-release.apk | grep -q "5078d73914682e1fe88cf0b9d42be8596f24729339b2cf8911737b35bc0a75ed"; then
    echo "This APK is not signed with the permanent Northstar key. Not copied to public/." >&2
    exit 1
  fi
  cp app/build/outputs/apk/release/app-release.apk ../public/northstar.apk
  echo "Done: public/northstar.apk. Commit and push it to update the download link."
fi
