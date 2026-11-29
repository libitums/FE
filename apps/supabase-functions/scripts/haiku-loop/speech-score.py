"""말 단계 요청 대본 대화 채점 집계(ADR-0218) — <out>/<name>/*.out.json 을 key.json으로 설정에 되돌린다.

python3 speech-score.py <out 폴더> [--name judge] [--detail]
버킷: 요청 턴(바로 따름) · 요청 뒤 턴(유지) · 고정 인물 요청 · 요청 아닌 말 · 요청 전 턴. 모델 · 설정별로 ok/n, 문제 종류 수, persona · natural 평균, 1위 수.
"""
import glob, json, os, sys
from collections import defaultdict

out = sys.argv[1]
opt = lambda n, d: sys.argv[sys.argv.index(f"--{n}") + 1] if f"--{n}" in sys.argv else d
name = opt("name", "judge")
here = os.path.dirname(os.path.abspath(__file__))
scenarios = {s["id"]: s for s in json.load(open(os.path.join(here, "data/speech-scenarios.json")))["scenarios"]}
d = os.path.join(out, name)
key = json.load(open(os.path.join(d, "key.json")))["key"]
buckets = ["요청 턴", "요청 뒤 턴", "고정 인물 요청", "요청 아닌 말", "요청 전 턴"]
ok, n = defaultdict(lambda: defaultdict(int)), defaultdict(lambda: defaultdict(int))
flags, pers, nat, first, convs = defaultdict(lambda: defaultdict(int)), defaultdict(list), defaultdict(list), defaultdict(int), defaultdict(int)
worst = defaultdict(list)
for path in sorted(glob.glob(os.path.join(d, "*.out.json"))):
    j = json.load(open(path))
    fid = j.get("id") or os.path.basename(path)[: -len(".out.json")]
    mapping = key.get(fid)
    if not mapping:
        continue
    model, sid = fid.split("__", 1)
    sc = scenarios[sid]
    for letter, conv_id in mapping.items():
        c = j["convos"].get(letter)
        if not c:
            continue
        arm = f"{conv_id.split('/')[0]} · {model}"
        convs[arm] += 1
        after = False
        verdicts = {t["t"]: t for t in c.get("turns", [])}
        for i, (_, expect, kind) in enumerate(sc["turns"]):
            b = {"request": "요청 턴", "fixed": "고정 인물 요청", "nonrequest": "요청 아닌 말"}.get(kind, "요청 뒤 턴" if after else "요청 전 턴")
            if kind == "request":
                after = True
            v = verdicts.get(i + 1)
            n[arm][b] += 1
            ok[arm][b] += bool(v and v.get("ok"))
            if v and not v.get("ok") and v.get("why"):
                worst[arm].append(f"{sid} t{i + 1}: {v['why']}")
        for f in c.get("flags", []):
            flags[arm][f] += 1
        pers[arm].append(c.get("persona", 0))
        nat[arm].append(c.get("natural", 0))
        if j.get("rank") and j["rank"][0] == letter:
            first[arm] += 1
avg = lambda xs: sum(xs) / max(1, len(xs))
print("| 설정 | " + " | ".join(buckets) + " | 문제 종류 | persona | natural | 1위 |")
print("|---" * (len(buckets) + 5) + "|")
for arm in sorted(convs):
    cells = [f"{ok[arm][b]}/{n[arm][b]}" for b in buckets]
    fl = ", ".join(f"{k} {v}" for k, v in sorted(flags[arm].items(), key=lambda x: -x[1])) or "-"
    print(f"| {arm} | " + " | ".join(cells) + f" | {fl} | {avg(pers[arm]):.2f} | {avg(nat[arm]):.2f} | {first[arm]}/{convs[arm]} |")
if "--detail" in sys.argv:
    for arm in sorted(worst):
        print(f"\n--- {arm} 실패 턴 ---\n" + "\n".join(worst[arm]))
