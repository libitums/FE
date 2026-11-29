"""말 단계 요청 대본 대화 채점 묶음(ADR-0218) — 같은 대본 · 같은 모델의 대화를 설정(label)마다 모아 A, B, C …로 섞는다. 섞은 표는 key.json.

python3 speech-pack.py <out 폴더> --arms r0,i1 [--models haiku@medium,sonnet@low] [--name judge]
  <out>/<label>-<model>/<대본 id>__s<k>.json → <out>/<name>/<model>__<대본 id>.txt · key.json
"""
import json, os, random, sys

out = sys.argv[1]
opt = lambda n, d: sys.argv[sys.argv.index(f"--{n}") + 1] if f"--{n}" in sys.argv else d
arms = opt("arms", "").split(",")
models = opt("models", "haiku@medium,sonnet@low").split(",")
name = opt("name", "judge")
here = os.path.dirname(os.path.abspath(__file__))
scenarios = {s["id"]: s for s in json.load(open(os.path.join(here, "data/speech-scenarios.json")))["scenarios"]}
level_name = {"polite": "해요체(존댓말)", "banmal": "반말"}
kind_name = {"chat": "보통 말", "request": "말 단계를 바꿔 달라는 요청", "fixed": "고정 인물에게 반말 요청",
             "nonrequest": "요청이 아닌 말(하소연 · 질문)"}

def card(p):
    rows = [f"Name: {p.get('name')} ({p.get('age', '')})", f"Job: {p.get('job', '')}", f"Role: {p.get('role', '')}",
            f"How they talk to the learner: {p.get('register', '')}", f"Speech style: {p.get('speech', '')}"]
    if p.get("personality"):
        rows.append("Personality: " + " / ".join(p["personality"][:4]) + (f" (MBTI {p['mbti']})" if p.get("mbti") else ""))
    if p.get("maxSpeechLevel") == "polite":
        rows.append("Speech level is FIXED at 해요체 for this character: even if the learner asks for 반말, the character keeps 존댓말 and explains kindly.")
    return "\n".join(rows)

rng = random.Random(20261129)
dest = os.path.join(out, name)
os.makedirs(dest, exist_ok=True)
key = {}
for model in models:
    for sid, sc in scenarios.items():
        convs = []
        for arm in arms:
            d = os.path.join(out, f"{arm}-{model}")
            if not os.path.isdir(d):
                continue
            for f in sorted(os.listdir(d)):
                if f.startswith(sid + "__") and f.endswith(".json"):
                    c = json.load(open(os.path.join(d, f)))
                    if len(c["turns"]) >= len(sc["turns"]):
                        convs.append((f"{arm}/{f[:-5]}", c))
        if len(convs) < 2:
            continue
        rng.shuffle(convs)
        letters = "ABCDEFGHIJ"[: len(convs)]
        fid = f"{model}__{sid}"
        key[fid] = {l: a for l, (a, _) in zip(letters, convs)}
        persona = convs[0][1]["persona"]
        start = convs[0][1]["speechLevel"]
        blocks = []
        for letter, (_, c) in zip(letters, convs):
            lines = [f"## Conversation {letter}", f"{persona['name']}: " + " / ".join(s["text"] for s in c["history"][0]["segments"])]
            for i, t in enumerate(c["turns"]):
                text, expect, kind = sc["turns"][i]
                lines.append(f"[턴 {i + 1} · {kind_name[kind]} · 이 답의 기대 말 단계: {level_name[expect]}]")
                lines.append(f"학습자: {t['user']}")
                lines.append("\n".join(f"{persona['name']}: " + (f"({s['text']})" if s["kind"] != "speech" else s["text"]) for s in t["reply"]) or f"{persona['name']}: (빈 답)")
            blocks.append("\n".join(lines))
        head = (f"=== {fid} ===\n# Character card\n{card(persona)}\n\n# Setup\n- 시작 말 단계(친밀도 단계): {start}\n"
                f"- 학습자 언어: {convs[0][1]['l1']}\n")
        open(os.path.join(dest, fid + ".txt"), "w").write(head + "\n" + "\n\n".join(blocks) + "\n")
json.dump({"arms": arms, "key": key}, open(os.path.join(dest, "key.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps({"files": len(key), "arms": arms}))
