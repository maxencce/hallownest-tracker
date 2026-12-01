#!/bin/sh
# Lance le tracker sous Linux / macOS.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ est requis : https://nodejs.org"; exit 1; }
exec node src/main.mjs --open
