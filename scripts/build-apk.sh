#!/bin/sh
# Builds the Android app. With SEED=<backup.zip> the APK carries that collection (private: don't share it).
set -e
cd "$(dirname "$0")/.."
npm run build:browser
npx cap sync android
rm -rf android/app/src/main/assets/public/seed
if [ -n "$SEED" ]; then
  mkdir -p android/app/src/main/assets/public/seed
  cp "$SEED" android/app/src/main/assets/public/seed/collection.zip
fi
[ -f android/local.properties ] || echo "sdk.dir=$HOME/Library/Android/sdk" > android/local.properties
cd android
# Capacitor 8 needs Java 21 (Gradle 8 cannot run on 25); set ANDROID_JAVA_HOME if Android Studio's Java is newer.
JAVA_HOME="${ANDROID_JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}" ./gradlew assembleDebug -q
echo "android/app/build/outputs/apk/debug/app-debug.apk"
