#!/bin/sh
# Builds the Android app. Run with: npm run apk
# Uses the tools in ~/Android (Java 21, Node 22 and the Android SDK).
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME="$HOME/Android/jdk-21" ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$HOME/Android/node-22/bin:$JAVA_HOME/bin:$PATH"
npx vite build
npx cap sync android
cd android
sh ./gradlew assembleDebug
echo "Done: android/app/build/outputs/apk/debug/app-debug.apk"
