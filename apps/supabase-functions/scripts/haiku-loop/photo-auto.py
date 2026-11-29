"""스냅샷 회귀(ADR-0215) 자동 지표 — 설정마다 말풍선 수 분포 · 행동 줄 비율 · 물음 둘 이상 · 말풍선 평균 길이 · 사진 낱말을 먼저 꺼낸 답.

python3 photo-auto.py <run 폴더> [arm ...]
"""
import json, os, re, sys
run = sys.argv[1]
arms = sys.argv[2:] or sorted(d for d in os.listdir(run) if os.path.isfile(os.path.join(run, d, "results.json")))
photo = re.compile(r"사진|그림|찍었|찍은|셀카|photo", re.I)
for arm in arms:
    rows = [r for r in json.load(open(os.path.join(run, arm, "results.json")))["rows"] if r["ok"]]
    bubbles, actions, q2, lens, mention, n = {}, 0, 0, [], [], len(rows)
    for r in rows:
        segs = r.get("reply") or []
        speech = [s for s in segs if s["kind"] == "speech"]
        bubbles[len(speech)] = bubbles.get(len(speech), 0) + 1
        actions += any(s["kind"] == "action" for s in segs)
        text = " ".join(s["text"] for s in speech)
        q2 += text.count("?") >= 2
        lens += [len(s["text"]) for s in speech]
        learner = (r.get("judgeContent") or "").split("# Learner's new message")[-1].split("(인물에게")[0]
        if photo.search(text) and not photo.search(learner):
            mention.append(r["id"])
    dist = " ".join(f"{k}:{100*v//n}%" for k, v in sorted(bubbles.items()))
    print(f"{arm:20} n={n} 말풍선[{dist}] 행동줄 {100*actions//n}% 물음2+ {q2} 평균길이 {sum(lens)/max(1,len(lens)):.1f} 사진먼저 {len(mention)} {mention}")
