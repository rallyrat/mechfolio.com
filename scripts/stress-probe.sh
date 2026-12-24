#!/usr/bin/env bash
# Mechfolio API + SEO stress probe (bearer token). Local use only: it creates records.
# Usage: scripts/stress-probe.sh [report file, default stress-probe.log]
set -euo pipefail
API="${API_ORIGIN:-http://127.0.0.1:8000}"
WEB="${WEB_ORIGIN:-http://127.0.0.1:8081}"
EMAIL="${MECHFOLIO_EMAIL:-developer@mechfolio.local}"
PASS="${MECHFOLIO_PASSWORD:-ChangeMeNow123!}"
LOG="${1:-stress-probe.log}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
mkdir -p "$(dirname "$LOG")"

pass=0; fail=0; warn=0
lines=()

note() { lines+=("$1"); }
ok() { pass=$((pass+1)); note "- PASS $1"; }
bad() { fail=$((fail+1)); note "- FAIL $1"; }
soft() { warn=$((warn+1)); note "- WARN $1"; }

json_get() {
  python3 -c "import sys,json; d=json.load(sys.stdin)
$path='''$1'''
cur=d
for p in path.split('.'):
  if p=='': continue
  if p.isdigit(): cur=cur[int(p)]
  else: cur=cur[p]
print(cur if not isinstance(cur,(dict,list)) else json.dumps(cur))" 2>/dev/null || true
}

req() {
  local method="$1" path="$2"; shift 2
  local tmp; tmp=$(mktemp)
  local code
  code=$(curl -sS -o "$tmp" -w "%{http_code}" -X "$method" "$API$path" \
    -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" -H "Content-Type: application/json" "$@")
  BODY=$(cat "$tmp"); rm -f "$tmp"
  echo "$code"
}

note "# Mechfolio stress probe"
note ""
note "Date: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
note "API: $API · Web: $WEB"
note ""

# --- SEO ---
note "## SEO"
for url in "$WEB/robots.txt" "$WEB/favicon.png" "$WEB/manifest.webmanifest" "$WEB/og-image.png" "$WEB/apple-touch-icon.png" "$API/robots.txt"; do
  c=$(curl -s -o /dev/null -w "%{http_code}" "$url")
  [[ "$c" == "200" ]] && ok "GET $url → $c" || bad "GET $url → $c"
done
html=$(curl -s "$WEB/")
echo "$html" | rg -q 'name="robots" content="noindex' && ok "Web HTML has robots noindex" || bad "Web HTML missing robots noindex"
echo "$html" | rg -q 'name="description"' && ok "Web HTML has meta description" || bad "Web HTML missing description"
echo "$html" | rg -q 'property="og:title"' && ok "Web HTML has og:title" || bad "Web HTML missing og:title"
echo "$html" | rg -q 'rel="manifest"' && ok "Web HTML links manifest" || bad "Web HTML missing manifest"
robots_api=$(curl -s "$API/robots.txt")
echo "$robots_api" | rg -q 'Disallow: /' && ok "API robots Disallow: /" || bad "API robots missing Disallow: /"
hdr=$(curl -s -D - -o /dev/null -X POST "$API/api/auth/login" -H 'Content-Type: application/json' -H 'Accept: application/json' -d '{}')
echo "$hdr" | rg -qi 'X-Robots-Tag: noindex' && ok "API X-Robots-Tag noindex" || bad "API missing X-Robots-Tag"

# --- Auth ---
note ""
note "## Auth & session"
LOGIN=$(curl -s -X POST "$API/api/auth/login" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"device_name\":\"stress-$(date +%s)\"}")
TOKEN=$(echo "$LOGIN" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["token"])')
[[ -n "$TOKEN" ]] && ok "Login bearer token" || { bad "Login failed: $LOGIN"; printf '%s\n' "${lines[@]}" > "$LOG"; exit 1; }

c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/auth/register" -H 'Accept: application/json' -d '{}')
[[ "$c" == "404" ]] && ok "No public register ($c)" || bad "Register expected 404 got $c"

c=$(req GET /api/account)
[[ "$c" == "200" ]] && ok "GET /account" || bad "GET /account → $c"

# Logout then re-login for rest of probe
c=$(req POST /api/auth/logout)
[[ "$c" == "200" ]] && ok "POST /auth/logout (bearer)" || bad "Logout → $c"
c=$(curl -s -o /dev/null -w "%{http_code}" -X GET "$API/api/account" -H "Authorization: Bearer $TOKEN" -H 'Accept: application/json')
[[ "$c" == "401" ]] && ok "Token revoked after logout ($c)" || soft "After logout GET /account → $c (expected 401)"

LOGIN=$(curl -s -X POST "$API/api/auth/login" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"device_name\":\"stress-$(date +%s)\"}")
TOKEN=$(echo "$LOGIN" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["token"])')

# Cookie logout (SPA / TransientToken path)
COOKIE_JAR=$(mktemp)
xsrf_from_jar() {
  python3 - <<PY
import urllib.parse
from http.cookiejar import MozillaCookieJar
j=MozillaCookieJar("$COOKIE_JAR"); j.load(ignore_discard=True, ignore_expires=True)
for c in j:
    if c.name=="XSRF-TOKEN":
        print(urllib.parse.unquote(c.value)); break
PY
}
curl -s -c "$COOKIE_JAR" -b "$COOKIE_JAR" "$API/sanctum/csrf-cookie" \
  -H 'Origin: http://localhost:8081' -H 'Referer: http://localhost:8081/' -o /dev/null
XSRF=$(xsrf_from_jar)
COOKIE_LOGIN=$(curl -s -c "$COOKIE_JAR" -b "$COOKIE_JAR" -X POST "$API/api/auth/login" \
  -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -H "X-XSRF-TOKEN: $XSRF" -H 'Origin: http://localhost:8081' -H 'Referer: http://localhost:8081/' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
echo "$COOKIE_LOGIN" | python3 -c 'import sys,json; assert json.load(sys.stdin)["data"]["user"]["email"]' >/dev/null 2>&1 \
  && ok "Cookie/SPA login" || soft "Cookie/SPA login unexpected: $COOKIE_LOGIN"
# Session regenerate rotates CSRF — refresh cookie + token before logout
curl -s -c "$COOKIE_JAR" -b "$COOKIE_JAR" "$API/sanctum/csrf-cookie" \
  -H 'Origin: http://localhost:8081' -H 'Referer: http://localhost:8081/' -o /dev/null
XSRF=$(xsrf_from_jar)
c=$(curl -s -o /tmp/cookie_logout.json -w "%{http_code}" -c "$COOKIE_JAR" -b "$COOKIE_JAR" -X POST "$API/api/auth/logout" \
  -H 'Accept: application/json' -H "X-XSRF-TOKEN: $XSRF" -H 'Origin: http://localhost:8081' -H 'Referer: http://localhost:8081/')
[[ "$c" == "200" ]] && ok "Cookie/SPA logout (TransientToken path) → $c" || bad "Cookie logout → $c body=$(cat /tmp/cookie_logout.json)"
rm -f "$COOKIE_JAR"

# --- Domain flows ---
note ""
note "## Clients / vehicles / search"
SUF=$(date +%s)
BODY=$(curl -s -w "\n%{http_code}" -X POST "$API/api/clients" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"first_name\":\"Stress\",\"surname\":\"Client$SUF\",\"email\":\"stress$SUF@example.com\",\"phone\":\"+3569999$SUF\"}")
c=$(echo "$BODY" | tail -1); payload=$(echo "$BODY" | sed '$d')
CLIENT_ID=$(echo "$payload" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["id"])' 2>/dev/null || echo "")
[[ "$c" == "201" && -n "$CLIENT_ID" ]] && ok "Create client id=$CLIENT_ID" || bad "Create client → $c"

c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/clients" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"first_name":"No","surname":"Contact"}')
[[ "$c" == "422" ]] && ok "Client without contact → 422" || bad "Client without contact → $c"

PLATE="ST$SUF"
BODY=$(curl -s -w "\n%{http_code}" -X POST "$API/api/vehicles" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"client_id\":$CLIENT_ID,\"plate\":\"$PLATE\",\"make\":\"Toyota\",\"model\":\"Corolla\",\"odometer_value\":50000}")
c=$(echo "$BODY" | tail -1); payload=$(echo "$BODY" | sed '$d')
VEHICLE_ID=$(echo "$payload" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["id"])' 2>/dev/null || echo "")
VERSION=$(echo "$payload" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["version"])' 2>/dev/null || echo "1")
[[ "$c" == "201" && -n "$VEHICLE_ID" ]] && ok "Create vehicle id=$VEHICLE_ID" || bad "Create vehicle → $c"

c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/vehicles" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"client_id\":$CLIENT_ID,\"plate\":\"$PLATE\",\"make\":\"Toyota\",\"model\":\"Corolla\"}")
[[ "$c" == "422" ]] && ok "Duplicate plate → 422" || bad "Duplicate plate → $c"

SEARCH=$(curl -s "$API/api/search?q=$PLATE" -H "Authorization: Bearer $TOKEN" -H 'Accept: application/json')
echo "$SEARCH" | python3 -c 'import sys,json; v=json.load(sys.stdin)["data"]["vehicles"][0]; assert "active_job" in v and "next_service_status" in v and "odometer_value" in v' \
  && ok "Search enrichment fields present" || bad "Search enrichment missing"

c=$(req GET "/api/vehicles/$VEHICLE_ID")
[[ "$c" == "200" ]] && ok "GET vehicle" || bad "GET vehicle → $c"

c=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$API/api/vehicles/$VEHICLE_ID" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"make\":\"Toyota\",\"model\":\"Corolla\",\"version\":$VERSION,\"notes\":\"stress\"}")
[[ "$c" == "200" ]] && ok "PATCH vehicle" || bad "PATCH vehicle → $c"
VERSION=$((VERSION+1))

# --- Jobs ---
note ""
note "## Jobs / checklist / complete"
# Ensure at least one active template so checklist gate can be exercised
curl -s "$API/api/checklist-templates" -H "Authorization: Bearer $TOKEN" -H 'Accept: application/json' \
  | python3 -c '
import json,sys,urllib.request
api="'"$API"'"; token="'"$TOKEN"'"
templates=json.load(sys.stdin).get("data") or []
active=next((t for t in templates if t.get("is_active")), None)
if active:
  print("active_ok", active["id"]); raise SystemExit
if not templates:
  print("no_templates"); raise SystemExit
tid=templates[0]["id"]
req=urllib.request.Request(
  f"{api}/api/checklist-templates/{tid}",
  data=json.dumps({"is_active": True}).encode(),
  headers={"Authorization":f"Bearer {token}","Content-Type":"application/json","Accept":"application/json"},
  method="PATCH",
)
urllib.request.urlopen(req)
print("reactivated", tid)
'

BODY=$(curl -s -w "\n%{http_code}" -X POST "$API/api/work-jobs" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"vehicle_id\":$VEHICLE_ID,\"type\":\"service\",\"performed_on\":\"$(date +%Y-%m-%d)\"}")
c=$(echo "$BODY" | tail -1); payload=$(echo "$BODY" | sed '$d')
JOB_ID=$(echo "$payload" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["id"])' 2>/dev/null || echo "")
ITEM_COUNT=$(echo "$payload" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)["data"].get("checklist_items") or []))' 2>/dev/null || echo "0")
[[ "$c" == "201" && -n "$JOB_ID" ]] && ok "Create job id=$JOB_ID checklist_items=$ITEM_COUNT" || bad "Create job → $c"
[[ "$ITEM_COUNT" -gt 0 ]] && ok "Job seeded checklist ($ITEM_COUNT items)" || soft "Job has 0 checklist items — complete gate skipped when no active template"

c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/work-jobs/$JOB_ID/complete" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"mileage":51000}')
if [[ "$ITEM_COUNT" -gt 0 ]]; then
  [[ "$c" == "422" ]] && ok "Complete blocked on pending checklist" || bad "Complete expected 422 with pending items → $c"
  c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/work-jobs/$JOB_ID/complete" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
    -d '{"mileage":51000,"acknowledge_unresolved":true,"acknowledge_reason":"Stress probe acknowledge"}')
  [[ "$c" == "200" ]] && ok "Complete with acknowledge" || bad "Complete acknowledge → $c body check fields"
else
  [[ "$c" == "200" ]] && soft "Complete succeeded with empty checklist ($c)" || bad "Complete empty checklist → $c"
fi

c=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH "$API/api/work-jobs/$JOB_ID" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"notes":"nope"}')
[[ "$c" == "422" ]] && ok "Casual edit of completed job blocked" || soft "Edit completed → $c"

c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/work-jobs/$JOB_ID/amend" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"notes":"Amended in stress probe","reason":"Stress probe amend"}')
[[ "$c" == "200" ]] && ok "Developer amend completed job" || bad "Amend → $c"

# Second open job allowed
BODY=$(curl -s -w "\n%{http_code}" -X POST "$API/api/work-jobs" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d "{\"vehicle_id\":$VEHICLE_ID,\"type\":\"repair\",\"performed_on\":\"$(date +%Y-%m-%d)\",\"reported_issue\":\"noise\"}")
c=$(echo "$BODY" | tail -1)
[[ "$c" == "201" ]] && ok "Second open job allowed ($c)" || soft "Second job → $c"

# --- Attachments ---
note ""
note "## Attachments"
# tiny png
PNG=/tmp/mechfolio-stress.png
python3 - <<'PY'
import struct,zlib
def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
raw=b''.join([b'\x00'+b'\xff\x00\x00'*1 for _ in range(1)])
open('/tmp/mechfolio-stress.png','wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b''))
PY
ATT=$(curl -s -w "\n%{http_code}" -X POST "$API/api/attachments" -H "Authorization: Bearer $TOKEN" -H 'Accept: application/json' \
  -F "file=@$PNG;type=image/png" -F "attachable_type=vehicle" -F "attachable_id=$VEHICLE_ID" -F "category=other")
c=$(echo "$ATT" | tail -1); payload=$(echo "$ATT" | sed '$d')
ATT_ID=$(echo "$payload" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["id"])' 2>/dev/null || echo "")
[[ "$c" == "201" && -n "$ATT_ID" ]] && ok "Upload attachment id=$ATT_ID" || bad "Upload → $c"
c=$(curl -s -o /dev/null -w "%{http_code}" "$API/api/attachments/$ATT_ID/download" -H "Authorization: Bearer $TOKEN")
[[ "$c" == "200" ]] && ok "Download attachment auth" || bad "Download → $c"
c=$(curl -s -o /dev/null -w "%{http_code}" "$API/api/attachments/$ATT_ID/download")
[[ "$c" == "401" ]] && ok "Download unauth → 401" || soft "Download unauth → $c"

# --- Reminders / lists ---
note ""
note "## Lists & reminders"
for path in /api/work-jobs /api/reminders /api/clients /api/checklist-templates /api/users /api/invitations /api/garage-settings; do
  c=$(req GET "$path")
  [[ "$c" == "200" ]] && ok "GET $path" || bad "GET $path → $c"
done

# --- Rate / abuse edges ---
note ""
note "## Edge / abuse"
c=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API/api/auth/login" -H 'Content-Type: application/json' -H 'Accept: application/json' \
  -d '{"email":"nope@example.com","password":"wrong-password-here"}')
[[ "$c" == "422" || "$c" == "429" ]] && ok "Bad login rejected ($c)" || soft "Bad login → $c"

c=$(req GET "/api/vehicles/99999999")
[[ "$c" == "404" ]] && ok "Missing vehicle → 404" || soft "Missing vehicle → $c"

note ""
note "## Summary"
note ""
note "Passed: **$pass** · Failed: **$fail** · Warnings: **$warn**"
printf '%s\n' "${lines[@]}" > "$LOG"
echo "Wrote $LOG (pass=$pass fail=$fail warn=$warn)"
[[ "$fail" -eq 0 ]]
