#!/usr/bin/env bash
# Makes docs/images from the real screens. Needs Chromium, ImageMagick and the Noto CJK fonts.
# First draw the screens: cd android && ./gradlew :app:testDebugUnitTest
set -euo pipefail
cd "$(dirname "$0")/.."
work=$PWD/.notes/scratch/pictures; out=docs/images; screens=android/app/build/screens
# Chromium crashes when the path to its temporary files is long.
TMPDIR=$(mktemp -d /tmp/pics.XXXX); export TMPDIR; trap 'rm -rf "$TMPDIR"' EXIT
rm -rf "$work"; mkdir -p "$work" $out
page() { # name, size, page
  chromium --headless --disable-gpu --allow-file-access-from-files --user-data-dir="$work/browser-$1" --hide-scrollbars --default-background-color=00000000 --window-size="$2" --virtual-time-budget=2000 --screenshot="$work/$1.png" "file://$PWD/design/$3" > /dev/null 2>&1
}
frames=(); for f in "$screens"/film-*.png; do frames+=("$(basename "$f" .png)"); done; frames+=(word)
n=0; for f in "${frames[@]}"; do page "$f" 1280,680 "hero.html?$f" & n=$((n+1)); if [ $((n % 3)) = 0 ]; then wait; fi; done; wait
page steps 1280,430 steps.html & page course 1280,660 course.html & page practise 1280,660 'course.html?practise' & page live 1280,680 'hero.html?live' & wait; page culture 1280,900 culture.html; page tilt 1440,900 tilt.html
args=(); for f in "${frames[@]}"; do case $f in word) d=350 ;; film-05|film-09) d=170 ;; *) d=65 ;; esac; args+=(-delay "$d" "$work/$f.png"); done
magick "${args[@]}" -loop 0 -quality 86 -define webp:method=6 $out/hero.webp
magick "$work/live.png" -resize 1280x640^ -gravity north -extent 1280x640 -quality 88 $out/social.jpg
magick "$work/steps.png" -quality 90 $out/steps.webp
magick "$work/tilt.png" -quality 90 $out/tilt.webp
magick "$work/course.png" -quality 88 $out/course.webp; magick "$work/practise.png" -quality 88 $out/practise.webp; magick "$work/culture.png" -quality 86 $out/culture.webp
for f in home live word chinese-only blocked small; do magick $screens/$f.png -resize 540x -colors 256 -strip -define png:exclude-chunks=date,time $out/$f.png; done
# For the portfolio, which has a repository of its own.
mkdir -p dist/portfolio
for f in cover course screens word saved culture; do page "portfolio-$f" 1440,1080 "portfolio.html?$f"; done
for f in cover course screens word saved culture; do magick "$work/portfolio-$f.png" -quality 86 dist/portfolio/$f.webp; done
magick "$work/portfolio-cover.png" -resize 640x -quality 84 dist/portfolio/cover-sm.webp
ls -la $out dist/portfolio
