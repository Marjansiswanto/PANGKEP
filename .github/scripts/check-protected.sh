#!/usr/bin/env bash
set -euo pipefail

BASE="${1:?base commit}"
HEAD="${2:?head commit}"
LIST=".github/protected-files.txt"

if [[ ! -f "$LIST" ]]; then
  echo "Daftar file dilindungi tidak ditemukan: $LIST"
  exit 0
fi

mapfile -t PROTECTED < <(grep -vE '^\s*(#|$)' "$LIST" || true)

if ((${#PROTECTED[@]} == 0)); then
  echo "Tidak ada file yang dilindungi."
  exit 0
fi

CHANGES="$(git diff --diff-filter=DR --name-status "$BASE...$HEAD" -- "${PROTECTED[@]}")"

if [[ -n "$CHANGES" ]]; then
  echo "❌ File yang dilindungi terhapus atau di-rename:"
  echo "$CHANGES"
  exit 1
fi

echo "✅ Tidak ada file dilindungi yang terhapus."
