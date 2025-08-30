#!/usr/bin/env bash
set -euo pipefail
echo "Cleaning working tree…"
rm -rf node_modules .next dist build out coverage .turbo
find . -name "*.log" -delete
find . -name ".DS_Store" -delete
echo "Done."
