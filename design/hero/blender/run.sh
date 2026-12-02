#!/usr/bin/env bash
# Helpers to drive the Windows Blender from WSL (paths are converted with wslpath).
#   run.sh build                         rebuild design/blender/office-hero.blend
#   run.sh render <variant> <outdir> [extra args for render_frames.py]
#   run.sh master <out.png> [--samples N] [--scale S]
#   run.sh track <variant> <out.json> [--every N]
set -euo pipefail
BLENDER="${BLENDER_EXE:-/mnt/d/Aplication/blender.exe}"
HERE="$(cd "$(dirname "$0")" && pwd)"
WEB="$(cd "$HERE/../../.." && pwd)"
BLEND="$WEB/design/blender/office-hero.blend"
w() { wslpath -w "$1"; }
# Resolve output paths before leaving the caller's directory.
case "${1:-}" in render|track) set -- "$1" "$2" "$(realpath -m "$3")" "${@:4}" ;; master) set -- "$1" "$(realpath -m "$2")" "${@:3}" ;; esac
cd /mnt/c   # run the Windows binary from a Windows cwd
case "$1" in
  build) "$BLENDER" -b --factory-startup --python "$(w "$HERE/build_scene.py")" -- --out "$(w "$BLEND")" 2>&1 | grep -E "SAVED|Error|Traceback" ;;
  render) v="$2"; out="$3"; shift 3; mkdir -p "$out"
    "$BLENDER" -b "$(w "$BLEND")" --python "$(w "$HERE/render_frames.py")" -- --variant "$v" --out "$(w "$out")" "$@" 2>&1 | grep -E "^FRAME|^DONE|ERROR|Error:" ;;
  master) out="$2"; shift 2
    "$BLENDER" -b "$(w "$BLEND")" --python "$(w "$HERE/render_master.py")" -- --out "$(w "$out")" "$@" 2>&1 | grep -E "^MASTER|ERROR|Error:" ;;
  track) v="$2"; out="$3"; shift 3
    "$BLENDER" -b "$(w "$BLEND")" --python "$(w "$HERE/render_frames.py")" -- --variant "$v" --track "$(w "$out")" "$@" 2>&1 | grep -E "^TRACK|Error" ;;
esac
