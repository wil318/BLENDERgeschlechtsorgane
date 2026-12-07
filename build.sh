#!/usr/bin/env bash
# Lokaler Blender-Build (läuft mit Blender 4.0 aus Ubuntu oder neuer).
#   ./build.sh               → Modell (web/models), Vorschaubild, Icons, blender/weiblich.blend
#   ./build.sh --no-render   → nur Modell (schnell, ≈ 5 s)
#   ./build.sh --no-render --check → zusätzlich Kontrollbilder aus mehreren Richtungen (blender/check/)
# Blender-Pfad überschreibbar:  BLENDER=/opt/blender/blender ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
"$BLENDER" --version | head -1
"$BLENDER" -b --factory-startup --python-exit-code 1 --python blender/build_weiblich.py -- "$@"
ls -la web/models web/img web/icons
