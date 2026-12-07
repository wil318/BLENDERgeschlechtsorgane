#!/usr/bin/env bash
# Lokaler Blender-Build (läuft mit Blender 4.0 aus Ubuntu oder neuer).
#   ./build.sh                        → beide Modelle mit Vorschaubild und Icons (≈ 4 min)
#   ./build.sh --no-render            → beide Modelle ohne Renderings
#   ./build.sh weiblich --no-render   → nur ein Modell (weiblich | maennlich)
#   ./build.sh maennlich --no-render --check   → zusätzlich Kontrollbilder (blender/check/)
#   NUR_PRUEFEN=1 ./build.sh --no-render       → nur Abstände prüfen, nichts vernetzen (Sekunden)
# Blender-Pfad überschreibbar:  BLENDER=/opt/blender/blender ./build.sh
set -euo pipefail
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
MODELLE=(weiblich maennlich)
if [[ "${1:-}" == "weiblich" || "${1:-}" == "maennlich" ]]; then MODELLE=("$1"); shift; fi
"$BLENDER" --version | head -1
for m in "${MODELLE[@]}"; do
  "$BLENDER" -b --factory-startup --python-exit-code 1 --python "blender/build_${m}.py" -- "$@"
done
ls -la web/models
