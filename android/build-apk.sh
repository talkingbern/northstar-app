#!/bin/sh
# Builds the Android app. Run with: npm run apk
# Before each new version, raise versionCode in android/app/build.gradle by 1.
# Uses the tools in ~/Android (Java 21, Node 22 and the Android SDK).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME="$HOME/Android/jdk-21" ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$HOME/Android/node-22/bin:$JAVA_HOME/bin:$PATH"
npx vite build
npx cap sync android
if [ ! -f "$HOME/northstar-signing-key/key.properties" ]; then
  echo "Signing key not found in ~/northstar-signing-key. Put it back before building." >&2
  exit 1
fi
cd android
sh ./gradlew assembleRelease
echo "Done: android/app/build/outputs/apk/release/app-release.apk"
