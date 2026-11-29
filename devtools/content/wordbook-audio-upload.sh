#!/usr/bin/env bash
# 단어장 음성(staging 2026-11-28판)을 운영 버킷으로 옮깁니다(ADR-0214). **사람이 실행합니다** — 에이전트는 운영 버킷에 쓰지 않습니다.
#
#   DRY_RUN=1 bash devtools/content/wordbook-audio-upload.sh      # 받기 · 겹침 검사 · 합친 정보 파일만 만듭니다(쓰지 않음)
#   bash devtools/content/wordbook-audio-upload.sh                # 운영 버킷 content
#   BUCKET=content-test bash devtools/content/wordbook-audio-upload.sh
#
# 목록: docs/content/wordbook-audio-upload-2026-11-28.txt(음성 id 한 줄씩). 원본 staging/audio/<id>.m4a → 대상 <버킷>/audio/level-3/<id>.m4a.
# 덮어쓰지 않습니다(ADR-0145 D3 · ADR-0214 D5): 대상에 같은 이름이 있으면 아무것도 올리지 않고 멈추고, 올릴 때도 x-upsert: false라
# 그 사이 생긴 파일도 409로 멈춥니다. 음성 정보 파일(audio/manifest.json)만은 지금 판을 받아 `level-3/<id>` 키를 **더하기만** 하고
# 덮어씁니다(기존 키는 그대로).
# service_role 키는 `supabase projects api-keys`에서 셸 변수로만 받습니다 — 출력 · 파일에 남기지 않습니다.
set -euo pipefail

REF="${SUPABASE_PROJECT_REF:-wgwnitgyotyvixozwrzu}"
BUCKET="${BUCKET:-content}"
BASE="https://${REF}.supabase.co/storage/v1/object"
HERE="$(cd "$(dirname "$0")" && pwd)"
LIST="${LIST:-$HERE/../../docs/content/wordbook-audio-upload-2026-11-28.txt}"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/wordbook-audio.XXXXXX")"
# DRY_RUN은 받은 파일 · 합친 정보 파일을 살펴보라고 남깁니다. 그 밖에는 끝날 때(오류 포함) 지웁니다.
[ "${DRY_RUN:-0}" = 1 ] || trap 'rm -rf "$WORK"' EXIT

case "$BUCKET" in
  content | content-*) ;;
  *) echo "BUCKET은 content 또는 content-*만 됩니다: $BUCKET" >&2; exit 2 ;;
esac
for tool in curl shasum node supabase; do command -v "$tool" >/dev/null || { echo "$tool 없음" >&2; exit 1; }; done

SERVICE_KEY="$(supabase projects api-keys --project-ref "$REF" -o json \
  | node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{const k=JSON.parse(s).find((e)=>e.name==="service_role");if(!k)process.exit(1);process.stdout.write(k.api_key);});')"
[ -n "$SERVICE_KEY" ] || { echo "service_role 키를 못 받았습니다" >&2; exit 1; }
auth() { printf 'header = "Authorization: Bearer %s"\nheader = "apikey: %s"\n' "$SERVICE_KEY" "$SERVICE_KEY"; }

sed -e '/^#/d' -e '/^$/d' "$LIST" > "$WORK/ids.txt"
COUNT="$(wc -l < "$WORK/ids.txt" | tr -d ' ')"
echo "목록 ${COUNT}개 → ${BUCKET}/audio/level-3/"

echo "1) staging에서 받기 · 대상 겹침 검사"
mkdir -p "$WORK/files"
while read -r id; do
  out="$WORK/files/${id//\//__}.m4a"
  auth | curl -fsS --config - "${BASE}/staging/audio/${id}.m4a" -o "$out"
  code="$(curl -s -o /dev/null -w '%{http_code}' -I "${BASE}/public/${BUCKET}/audio/level-3/${id}.m4a")"
  [ "$code" = 400 ] || [ "$code" = 404 ] || { echo "   이미 있음(${code}): audio/level-3/${id}.m4a — 멈춥니다" >&2; exit 1; }
done < "$WORK/ids.txt"
auth | curl -fsS --config - "${BASE}/staging/audio/manifest.json" -o "$WORK/staging-manifest.json"
curl -fsS "${BASE}/public/${BUCKET}/audio/manifest.json?wb=$(date +%s)" -o "$WORK/live-manifest.json"
node -e '
const fs = require("fs");
const [ids, staging, live, out] = process.argv.slice(1);
const want = fs.readFileSync(ids, "utf8").split("\n").filter(Boolean);
const s = JSON.parse(fs.readFileSync(staging, "utf8")).audio;
const m = JSON.parse(fs.readFileSync(live, "utf8"));
let added = 0;
for (const id of want) {
  if (s[id] === undefined) { console.error("staging 정보 파일에 없음: " + id); process.exit(1); }
  const key = "level-3/" + id;
  if (m.audio[key] !== undefined) { console.error("정보 파일에 이미 있음: " + key); process.exit(1); }
  m.audio[key] = s[id];
  added += 1;
}
m.generated_at = new Date().toISOString().replace(/\.\d+Z$/, "Z");
fs.writeFileSync(out, JSON.stringify(m));
console.log("   정보 파일 +" + added + " 키(전체 " + Object.keys(m.audio).length + ")");
' "$WORK/ids.txt" "$WORK/staging-manifest.json" "$WORK/live-manifest.json" "$WORK/manifest.merged.json"

if [ "${DRY_RUN:-0}" = 1 ]; then
  echo "DRY_RUN — 올리지 않았습니다. 받은 파일 · 합친 정보 파일: $WORK"
  unset SERVICE_KEY
  exit 0
fi

upload() { # <버킷 상대 경로> <로컬 파일> <content-type> <cache-control> <upsert>
  auth | curl -fsS -o /dev/null --config - -X POST "${BASE}/${BUCKET}/$1" \
    -H "x-upsert: $5" -H "content-type: $3" -H "cache-control: $4" --data-binary "@$2"
}
public_sha() { curl -fsS "${BASE}/public/${BUCKET}/$1?v=$2" | shasum -a 256 | cut -d' ' -f1; }

echo "2) 소리 파일 올리기(덮어쓰기 없음) · 공개 주소 sha256 확인"
STAMP="$(date +%s)"
while read -r id; do
  file="$WORK/files/${id//\//__}.m4a"
  path="audio/level-3/${id}.m4a"
  upload "$path" "$file" "audio/mp4" "max-age=31536000" false
  [ "$(public_sha "$path" "$STAMP")" = "$(shasum -a 256 "$file" | cut -d' ' -f1)" ] || { echo "   sha256 다름: $path" >&2; exit 1; }
done < "$WORK/ids.txt"
echo "   ${COUNT}개 OK"

echo "3) 음성 정보 파일 — 더한 판 올리기 · 확인"
upload "audio/manifest.json" "$WORK/manifest.merged.json" "application/json" "max-age=60" true
want="$(shasum -a 256 "$WORK/manifest.merged.json" | cut -d' ' -f1)"
[ "$(public_sha "audio/manifest.json" "$STAMP")" = "$want" ] || { echo "   정보 파일 sha256 다름 — 캐시일 수 있으니 1분 뒤 다시 확인하세요" >&2; exit 1; }
unset SERVICE_KEY
echo "끝 — 소리 ${COUNT}개 + 정보 파일. 본문(words 표)을 가리키는 판은 ADR-0214 D2 절차로 따로 올립니다."
