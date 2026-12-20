#!/bin/sh
# To'liq integratsiya testi: alohida Docker loyihasida soxta Django bilan.
# Haqiqiy Django'ga va asosiy "resumes" diskiga tegmaydi. Oxirida hammasi o'chiriladi.
set -eu
cd "$(dirname "$0")/.."
export WEB_PORT="${WEB_PORT:-0}"
dc() { docker compose -p maktab51-test -f compose.yaml -f compose.test.yaml "$@"; }
trap 'dc down -v >/dev/null 2>&1' EXIT
dc config -q
dc up -d --build --wait web
status=0
dc exec -T web node --input-type=module - < scripts/e2e.mjs || status=$?
echo "--- web loglaridagi xatolar:"
dc logs web 2>&1 | grep -iE "error|unhandled" || echo "(yo'q)"
exit $status
