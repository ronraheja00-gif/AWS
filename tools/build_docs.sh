#!/usr/bin/env bash
# Build submission PDFs. Usage: tools/build_docs.sh [LIVE_URL] [REPO_URL]
set -euo pipefail
cd "$(dirname "$0")/.."
LIVE="${1:-(add live URL after deploy)}"; REPO="${2:-https://github.com/ronraheja00-gif/AWS}"
TMP=$(mktemp -d)
for d in Idea_Brief Build_Summary Demo_Video_Script; do
  sed -e "s#{{LIVE_URL}}#$LIVE#g" -e "s#{{REPO_URL}}#$REPO#g" "docs/$d.md" > "$TMP/$d.md"
  pandoc "$TMP/$d.md" -s --embed-resources --resource-path=docs -c docs/doc.css -o "docs/$d.html" --metadata pagetitle="$d"
  node tools/render.js "docs/$d.html" "deliverables/$d.pdf"
  echo "built deliverables/$d.pdf"
done
rm -rf "$TMP"
