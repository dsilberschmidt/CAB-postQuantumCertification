#!/usr/bin/env bash
set -euo pipefail

dir=$(dirname "$(realpath "$0")")
key=$(realpath "${QDAY_KEY_FILE:-$HOME/.config/qday/rust.env}")

exec docker run --rm --read-only --pull never \
  --network bridge \
  --user 1000:1000 \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  --mount "type=bind,src=$dir/target/release/qday-pay,dst=/qday-pay,readonly" \
  --mount "type=bind,src=$key,dst=/qday-key,readonly" \
  -e QDAY_KEY_FILE=/qday-key \
  node@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530 \
  /qday-pay "$@"