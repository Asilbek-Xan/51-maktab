#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export WEB_PORT="${WEB_PORT:-0}"
docker compose config -q
docker compose up -d --build --wait web
printf "Sayt http://%s\n" "$(docker compose port web 3000)"
docker compose exec -T web node --input-type=module - <<'JS'
const base = 'http://127.0.0.1:3000';
for (const [path, type] of [["/admin-school.svg", "image/svg+xml"]]) {
  const response = await fetch(base + path, {method: "HEAD", signal: AbortSignal.timeout(10000)});
  const valid = response.ok && response.headers.get("content-type")?.startsWith(type);
  console.log(valid ? "OK" : "XATO", response.status, path);
  if (!valid) process.exitCode = 1;
}
for (const path of ['/', '/aloqa', '/biz-haqimizda', '/rahbariyat', '/yangiliklar', '/yutuqlar', '/admin/login', '/admin']) {
  const response = await fetch(base + path, {redirect: 'manual', signal: AbortSignal.timeout(30000)});
  const valid = path === '/admin'
    ? [307, 308].includes(response.status) && new URL(response.headers.get('location'), base).pathname === '/admin/login'
    : response.status === 200 && (await response.text()).includes('Kunduzgi va tungi');
  console.log(valid ? 'OK' : 'XATO', response.status, path);
  if (!valid) process.exitCode = 1;
}
JS
