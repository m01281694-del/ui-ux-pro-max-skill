#!/bin/sh
# Rebuild assets/js/pizza3d.js (requires: npm i three@0.188.0 esbuild)
set -e
cd "$(dirname "$0")"
[ -d node_modules/three ] || npm i --no-save three@0.188.0 esbuild
npx esbuild pizza3d.src.js --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=../../assets/js/pizza3d.js
