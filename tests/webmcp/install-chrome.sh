#!/usr/bin/env bash
set -euo pipefail

version=162.0.8250.0
case "$(uname -s):$(uname -m)" in
  Linux:x86_64) platform=linux64 ;;
  Linux:aarch64|Linux:arm64) platform=linux-arm64 ;;
  Darwin:arm64) platform=mac-arm64 ;;
  Darwin:x86_64) platform=mac-x64 ;;
  *) echo "Unsupported platform for pinned Chrome for Testing" >&2; exit 1 ;;
esac
target="${1:-${TMPDIR:-/tmp}/ucihuen-chrome}/$version"
mkdir -p "$target"
target="$(cd "$target" && pwd)"
case "$platform" in
  mac-*) chrome="$target/chrome-$platform/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing" ;;
  linux*) chrome="$target/chrome-$platform/chrome" ;;
esac
if [[ ! -x "$chrome" ]]; then
  archive="$(mktemp)"
  trap 'rm -f "$archive"' EXIT
  curl --fail --silent --show-error --retry 3 --location \
    "https://storage.googleapis.com/chrome-for-testing-public/$version/$platform/chrome-$platform.zip" \
    --output "$archive"
  unzip -qo "$archive" -d "$target"
fi
printf '%s\n' "$chrome"
