#!/usr/bin/env bash
# melolo-re launcher: nyalain semua dependensi lalu jalankan melolo.cjs
#   ./run.sh url <series_id> <ep>          -> URL MP4
#   ./run.sh allep <series_id>             -> semua episode
#   ./run.sh search <query>                -> cari drama
# Syarat: docker (redroid), adb, node, python3 + frida (pip install frida frida-tools)
set -euo pipefail
cd "$(dirname "$0")"

DEV=${MELORO_ADB:-127.0.0.1:5555}
export ORACLE_HOST=${ORACLE_HOST:-127.0.0.1}
export ORACLE_PORT=${ORACLE_PORT:-8765}

log() { echo "[run.sh] $*" >&2; }

# python3 yang punya modul frida
PY=""
for cand in "${MELORO_PY:-}" python3 python "$HOME"/.hermes/tools/python-*/bin/python3; do
  [ -z "$cand" ] && continue
  [ -x "$cand" ] || continue
  if "$cand" -c "import frida" >/dev/null 2>&1; then PY="$cand"; break; fi
done
[ -z "$PY" ] && { log "python3 + frida tidak ketemu (pip install frida)"; exit 1; }

# 1) redroid VM (skip kalau adb sudah hidup; docker butuh sudo/root)
if [ "$(adb -s "$DEV" get-state 2>/dev/null)" != "device" ]; then
  if ! (docker ps --format '{{.Names}}' 2>/dev/null || sudo -n docker ps --format '{{.Names}}' 2>/dev/null) | grep -qx redroid; then
    log "starting redroid container..."
    docker run -d --privileged --name redroid -p 5555:5555 \
      redroid/redroid:12.0.0-latest \
      androidboot.redroid_width=720 androidboot.redroid_height=1184 \
      androidboot.redroid_dpi=160 >/dev/null 2>&1 \
      || sudo -n docker run -d --privileged --name redroid -p 5555:5555 \
      redroid/redroid:12.0.0-latest \
      androidboot.redroid_width=720 androidboot.redroid_height=1184 \
      androidboot.redroid_dpi=160 >/dev/null
    sleep 5
  fi
fi

# 2) adb connect
adb connect "$DEV" >/dev/null 2>&1 || true
for i in $(seq 1 30); do
  [ "$(adb -s "$DEV" get-state 2>/dev/null)" = "device" ] && break
  sleep 2
done
log "adb: $(adb -s "$DEV" get-state 2>/dev/null || echo offline)"

# 3) frida-server di VM
if [ "$(adb -s "$DEV" shell pidof frida-server16 2>/dev/null | tr -d ' \r')" = "" ]; then
  log "starting frida-server16..."
  adb -s "$DEV" shell "nohup /data/local/tmp/frida-server16 >/dev/null 2>&1 &" || true
  sleep 3
fi
adb -s "$DEV" forward tcp:27042 tcp:27042 >/dev/null

# 4) oracle server
if ! curl -s -m 2 "http://$ORACLE_HOST:$ORACLE_PORT/health" >/dev/null 2>&1; then
  log "starting oracle server on :$ORACLE_PORT..."
  nohup "$PY" oracle/oracle_server.py > /tmp/meloro_oracle.log 2>&1 &
  for i in $(seq 1 30); do
    curl -s -m 2 "http://$ORACLE_HOST:$ORACLE_PORT/health" >/dev/null 2>&1 && break
    sleep 2
  done
fi
curl -s -m 3 "http://$ORACLE_HOST:$ORACLE_PORT/health" >/dev/null \
  && log "oracle OK http://$ORACLE_HOST:$ORACLE_PORT" \
  || { log "oracle GAGAL jalan — cek /tmp/meloro_oracle.log"; exit 1; }

# 5) jalankan melolo.cjs
exec node melolo.cjs "$@"
