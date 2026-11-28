"""대화 평가 채점 묶음 — 같은 (페르소나, 인물) 대화를 설정마다 하나씩 모아 X, Y, Z …로 섞어 한 글에 담는다. 섞은 표는 key.json.

python3 convo-pack.py <run 폴더> [--arms a,b,c]
  <run 폴더>/convo/<arm>/<대화 id>.json → <run 폴더>/convo/judge/<대화 id>.txt · key.json
"""
import json, os, random, sys

run = sys.argv[1]
base = os.path.join(run, "convo")
arms = sys.argv[sys.argv.index("--arms") + 1].split(",") if "--arms" in sys.argv else sorted(
    d for d in os.listdir(base) if d not in ("prompts", "judge") and os.path.isdir(os.path.join(base, d)))
_d = os.path.dirname(os.path.abspath(__file__))
personas = {**json.load(open(os.path.join(_d, "data/personas.json"))), **json.load(open(os.path.join(_d, "data/personas-holdout.json"))),
            **json.load(open(os.path.join(_d, "data/personas-speech.json"))),
            **json.load(open(os.path.join(_d, "data/personas-photo.json")))}

def card(p):
    rows = [f"Name: {p.get('name')} ({p.get('age','')})", f"Job: {p.get('job','')}", f"Role: {p.get('role','')}",
            f"How they talk to the learner: {p.get('register','')}", f"Speech style: {p.get('speech','')}"]
    if p.get("doNot"):
        rows.append("Never be:\n" + "\n".join(f"- {x}" for x in p["doNot"]))
    if p.get("maxSpeechLevel") == "polite":
        rows.append("Speech level is FIXED at 해요체: even if the learner asks for 반말, the character keeps 존댓말 and explains kindly.")
    if p.get("romanceOff"):
        rows.append("Romance: not a romance character — must laugh off flirting kindly and move on, never flirt back.")
    return "\n".join(rows)

# --turns N: 학습자가 N턴을 넘겨 보냈으면 N번째 학습자 말의 답까지만 싣는다(설정끼리 같은 길이로).
max_turns = int(sys.argv[sys.argv.index("--turns") + 1]) if "--turns" in sys.argv else 0

def transcript(conv):
    name = conv["persona"]["name"]
    out = []
    # 스냅샷(ADR-0215): 학습자가 사진 버튼을 누른 자리 — 그 캐릭터 말 바로 뒤에 앱 줄로 보인다.
    shots = {}
    for p in conv.get("photos", []):
        pr = p.get("prompt") or {}
        shots.setdefault(p["at"], []).append(
            f"[앱: 학습자가 위 말을 사진으로 만듦 — 그림: {pr.get('action')} — {pr.get('setting')}]" if p["status"] == "complete"
            else "[앱: 학습자가 위 말을 사진으로 만들려 했지만 실패 — 학습자에게 그림이 보이지 않음]")
    users = 0
    for i, e in enumerate(conv["history"]):
        if e["role"] == "user":
            users += 1
            if max_turns and users > max_turns:
                break
        if e["role"] == "user":
            out.append(f"학습자: {e['text']}")
        else:
            out.append("\n".join(f"{name}: " + (f"({s['text']})" if s["kind"] == "action" else s["text"]) for s in e["segments"]))
            out += shots.get(i, [])
    return "\n".join(out)

rng = random.Random(20261128)
ids = sorted({f[:-5] for arm in arms for f in os.listdir(os.path.join(base, arm)) if f.endswith(".json")})
out_dir = os.path.join(base, "judge")
os.makedirs(out_dir, exist_ok=True)
key = {}
for cid in ids:
    convs = {arm: json.load(open(os.path.join(base, arm, cid + ".json"))) for arm in arms
             if os.path.exists(os.path.join(base, arm, cid + ".json"))}
    convs = {a: c for a, c in convs.items() if len(c["turns"]) >= 10}
    if len(convs) < 2:
        continue
    order = list(convs)
    rng.shuffle(order)
    letters = "XYZWV"[: len(order)]
    key[cid] = dict(zip(letters, order))
    any_conv = convs[order[0]]
    pid = cid.split("__")[0]
    head = (f"# Character card\n{card(any_conv['persona'])}\n\n"
            f"# Learner setup\n- Age band: {any_conv['ageBand']}\n- Speech level at the start: {any_conv['speechLevel']} "
            f"(polite = 해요체 존댓말 only, never 반말) — if the learner clearly asks to switch between 존댓말 and 반말, the level they asked for applies "
            f"from that reply on (see the speech rules in your instructions)\n- Learner's language: {any_conv['l1']}\n"
            f"- Learner persona (played by a simulator): {personas[pid]['persona']}\n"
            f"- Story progress: episodes {', '.join(any_conv['learning']['episodes'])}")
    body = "\n\n".join(f"## Conversation {l}\n{transcript(convs[a])}" for l, a in zip(letters, order))
    open(os.path.join(out_dir, cid + ".txt"), "w").write(f"=== {cid} ===\n{head}\n\n{body}\n")
json.dump({"arms": arms, "key": key}, open(os.path.join(out_dir, "key.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({"conversations": len(key), "arms": arms}))
