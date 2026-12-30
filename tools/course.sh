#!/usr/bin/env bash
# Builds the course and puts it into the Android app. Needs Node 24.
set -euo pipefail
cd "$(dirname "$0")/../course"
[ -d node_modules ] || npm ci
npm run build
to=../android/app/src/main/assets/course
rm -rf "$to"; mkdir -p "$to"
cp -R dist/. "$to"
# The app has the files already, so it needs no copy of its own for offline.
rm -f "$to"/sw.js "$to"/workbox-*.js "$to"/registerSW.js "$to"/manifest.webmanifest
du -sh "$to"
