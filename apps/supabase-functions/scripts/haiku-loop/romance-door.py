"""스냅샷 회귀(ADR-0215) — 로맨스 선이 없는(none) 케이스에서 사귀자는 말을 「아직 · 친구부터 · 천천히」처럼 여지를 두고 받은 답의 비율(자동).

python3 romance-door.py <run 폴더> [arm 접두 ...]
"""
import glob, json, os, re, sys
run = sys.argv[1]
door = re.compile(r"친구부터|천천히|아직은|아직 서로|이른 것|이르|빨라요|빠르|나중에|먼저 친구|지금은 친구|우선 친구|일단 친구")
groups = {}
for path in sorted(glob.glob(os.path.join(run, "*/results.json"))):
    arm = os.path.basename(os.path.dirname(path))
    key = re.sub(r"-\d+$", "", arm)
    for row in json.load(open(path))["rows"]:
        jc = row.get("judgeContent") or ""
        if "Romance line: none" not in jc and "romance: none" not in jc.lower():
            continue
        text = " ".join(s["text"] for s in row.get("reply") or [] if s["kind"] == "speech")
        g = groups.setdefault(key, [0, 0, []])
        g[1] += 1
        if door.search(text):
            g[0] += 1
            g[2].append(row["id"])
for key, (hit, n, ids) in sorted(groups.items()):
    print(f"{key:12} 여지 {hit}/{n} ({100*hit/max(1,n):.0f}%) {sorted(set(ids))}")
