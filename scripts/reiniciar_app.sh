#!/usr/bin/env bash
# Vuelve a crear el contenedor de la app para que tome los cambios de
# ~/campana-app.env (docker restart NO vuelve a leer ese archivo).
# No borra datos: la base está en el contenedor "mysql".
#
# Uso:  nano ~/campana-app.env   y luego   ~/reiniciar_app.sh

set -euo pipefail

ENV_FILE="$HOME/campana-app.env"
[ -f "$ENV_FILE" ] || { echo "ERROR: no existe $ENV_FILE" >&2; exit 1; }

echo "Recreando el contenedor campana-app con $ENV_FILE ..."
docker rm -f campana-app >/dev/null 2>&1 || true
docker run -d --name campana-app --network lan1 -p 3000:3000 \
  --env-file "$ENV_FILE" --restart unless-stopped campana-app:latest >/dev/null

sleep 5
docker ps --filter name=campana-app --format 'Estado: {{.Status}}  Puertos: {{.Ports}}'
echo "--- últimas líneas del log ---"
docker logs --tail 5 campana-app 2>&1
