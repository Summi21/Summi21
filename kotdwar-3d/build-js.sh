#!/bin/bash
# bundle src/ -> film.bundle.js (needs: npm i three esbuild)
cd "$(dirname "$0")"; M=${MODS:-node_modules}; NODE_PATH=$M $M/.bin/esbuild src/film.js --bundle --minify --format=iife --outfile=film.bundle.js --log-level=warning
