from __future__ import annotations
import argparse, collections, json, pathlib, re, subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
BOARD = HERE.parent / "00 生产看板.md"
INDEX = HERE.parent / "创作成果" / "卷三成果索引.md"
LEDGER = HERE / "生产台账.json"
ROOT = next(p for p in HERE.parents if (p / ".git").exists())
PREFIX = HERE.parent.relative_to(ROOT).as_posix()
SCENE_DIR = ROOT / "StoryLine/逆世书/今生/Scenes/Act 3"

def git(*args):
    result = subprocess.run(["git", "-C", str(ROOT), *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if result.returncode:
        raise ValueError(result.stderr.decode("utf-8", "replace").strip())
    return result.stdout

def normalize(b):
    return b.replace(b"\r\n", b"\n")

def safe_path(path):
    p = (ROOT / path).resolve()
    if not p.is_relative_to(ROOT):
        raise ValueError(f"路径越界: {path}")
    return p

def compare(ref):
    """Compare current bytes (including local edits) with actual delivered commit/path."""
    p = safe_path(ref["path"])
    if not p.is_file():
        return "路径缺失"
    if not ref.get("commit"):
        return "未绑定提交"
    try:
        old = git("show", f'{ref["commit"]}:{ref.get("delivered_path", ref["path"])}')
    except ValueError:
        return "基准不可读取"
    return "一致" if normalize(p.read_bytes()) == normalize(old) else "版本漂移"

def md(v):
    return str(v if v is not None else "未知").replace("|", "\\|").replace("\n", "<br>")

def link(path):
    p = pathlib.PurePosixPath(path)
    return f"[[{p.stem}]]" if p.suffix == ".md" else f"`{path}`"

def table(lines, header, rows, empty="无"):
    rows = list(rows)
    if not rows:
        lines.extend([empty, ""])
        return
    lines.extend(["| " + " | ".join(header) + " |", "| " + " | ".join(["---"] * len(header)) + " |"])
    lines += ["| " + " | ".join(md(x) for x in row) + " |" for row in rows]
    lines.append("")

def validate(data):
    ids = {}
    for key in ("scenes", "artifacts", "facts", "runs", "issues", "decisions", "iterations"):
        rows = data[key]
        ids[key] = {r["id"] for r in rows}
        if len(ids[key]) != len(rows):
            raise ValueError(f"{key} 重复ID")
    if ids["artifacts"] & ids["facts"]:
        raise ValueError("成果与事实ID冲突")
    for a in data["artifacts"] + data["facts"]:
        if set(a.get("depends_on", [])) - (ids["artifacts"] | ids["facts"]):
            raise ValueError(f'{a["id"]} 未知依赖')
        if a.get("scene_id") and a["scene_id"] not in ids["scenes"]:
            raise ValueError(f'{a["id"]} 未知场景')
        if a.get("run_id") and a["run_id"] not in ids["runs"]:
            raise ValueError(f'{a["id"]} 未知任务')
    for scene in data["scenes"]:
        if set(scene.get("predecessors", [])) - ids["scenes"]:
            raise ValueError(f'{scene["id"]} 未知拆合场关联')
    for run in data["runs"]:
        if set(run.get("scene_ids", [])) - ids["scenes"]:
            raise ValueError(f'{run["id"]} 未知场景')
    for issue in data["issues"]:
        if set(issue.get("affected", [])) - ids["artifacts"]:
            raise ValueError(f'{issue["id"]} 未知成果')
    for dec in data["decisions"]:
        if dec.get("issue_id") and dec["issue_id"] not in ids["issues"]:
            raise ValueError(f'{dec["id"]} 未知问题')
    for it in data["iterations"]:
        if set(it.get("issue_ids", [])) - ids["issues"]:
            raise ValueError(f'{it["id"]} 未知问题')
    # Only one current result per delivery slot, for this round; historic/retired records are kept.
    slots = [a["slot"] for a in data["artifacts"] if a.get("current") and a.get("scope") == "V2"]
    if len(slots) != len(set(slots)):
        raise ValueError("同一交付位有多个当前成果")

def statuses(data):
    refs = {r["id"]:r for r in data["facts"] + data["artifacts"]}
    direct = {k:compare(v) for k,v in refs.items()}
    impacted = {k for k,v in direct.items() if v != "一致"}
    # Include invalidated upstream even when bytes are unchanged (e.g. author changes a locked fact).
    impacted.update(k for k,v in refs.items() if v.get("effect") in ("待修正","待核对","已被替代"))
    impacted.update(a for i in data["issues"] if i["status"] != "已关闭" for a in i.get("affected", []))
    upstream = {}
    while True:
        before = len(impacted)
        for k,v in refs.items():
            bad = set(v.get("depends_on", [])) & impacted
            if bad:
                upstream[k] = sorted(bad)
                impacted.add(k)
        if len(impacted) == before:
            break
    result = {}
    for k,v in refs.items():
        effect = v.get("effect","有效")
        # Rejected/superseded items retain their true state, with drift still shown separately.
        if effect != "已被替代":
            if direct[k] != "一致":
                effect = "待修正" if direct[k] in ("版本漂移","路径缺失") else "待核对"
            elif k in upstream:
                effect = "待核对"
            elif k in impacted and effect not in ("待修正","待核对"):
                effect = "待核对"
        result[k] = (effect,direct[k],upstream.get(k, []))
    return result

def scene_state(scene):
    if not scene.get("path"):
        return "未写回仓库"
    p = safe_path(scene["path"])
    if not p.is_file():
        return "路径缺失（待核对改序/合场）"
    raw = p.read_text(encoding="utf-8-sig")
    front = raw.split("---", 2)[1] if raw.startswith("---") else ""
    match = re.search(r"(?m)^status:\s*([^\r\n]+)", front)
    return match.group(1).strip() if match else "未标记"

def metrics(data):
    rows=[]
    for role in ("00","01","02","03","04","05","06"):
        runs=[r for r in data["runs"] if r.get("scope")=="V2" and r["role"]==role]
        closed=[r for r in runs if r["status"] in ("已放行","已完成","已定稿") and isinstance(r.get("rounds"),int) and isinstance(r.get("returns"),int)]
        n=len(closed)
        first=sum(r["rounds"]==1 and r["returns"]==0 for r in closed)
        issues=[i for i in data["issues"] if i.get("scope")=="V2" and i.get("role")==role]
        cats=collections.Counter(i["category"] for i in issues if i.get("category"))
        recurrences=sum(max(0,v-1) for v in cats.values())
        decisions=[d for d in data["decisions"] if d.get("scope")=="V2" and d.get("role")==role and d.get("status")=="已决定"]
        reviewed=[d for d in decisions if d.get("overturned") is not None]
        rows.append((role,len(runs),f"{first}/{n} ({first/n:.0%})" if n else "待采样",f"{sum(r['returns'] for r in closed)/n:.2f}" if n else "待采样",recurrences if issues else "待采样",len(decisions),sum(d["overturned"] is True for d in reviewed) if reviewed else "待采样"))
    return rows

def render(data):
    validate(data)
    state=statuses(data)
    lines=["# 卷三生产看板","","> 自动生成：以 [[生产数据台账]] 对应的 `内部管理/生产台账.json`、已登记的 Git 交付基线与当前仓库为依据。不要手改本页。","",f"**生产状态：{data['production_state']}。** 历史 R1 不计入 V2 生产；历史作者决定不等于重新批准成果。","",
           "[[01 创作流程]] · [[02 修改与迭代]] · [[任务与交接记录]] · [[卷三成果索引]] · [[岗位规则版本]] · [[生产数据台账]]","",
           "## 🔴 等我决定",""]
    for d in data["decisions"]:
        if d["status"] != "待决定": continue
        lines += [f"### {d['id']}｜{d['title']}","",f"- 原方案：{d.get('old','—')}",f"- 新方案：{d.get('new','—')}",f"- 影响范围：{d.get('impact','—')}",f"- 00 建议：{d.get('recommendation','—')}",f"- 需要决定：{d.get('options','—')}",f"- 依据：{d.get('evidence','—')}",""]
    if not any(d["status"]=="待决定" for d in data["decisions"]): lines+=["无当前待决事项。",""]
    lines += ["## 🟡 正在生产",""]
    active=[r for r in data["runs"] if r.get("scope")=="V2" and r["status"] not in ("已放行","已完成","已定稿","取消")]
    table(lines,["任务ID","岗位／规则","场次或批次","进度","实际轮次／退回"],[(r["id"],f'{r["role"]}／{r["rule"]}',r["title"],r["status"],f'{r.get("rounds","未知")}／{r.get("returns","未知")}') for r in active],"暂无 V2 在办生产任务。")
    lines += ["## 🟢 已经完成",""]
    done=[r for r in data["runs"] if r.get("scope")=="V2" and r["status"] in ("已放行","已完成","已定稿")]
    table(lines,["任务ID","岗位／规则","成果","实际放行状态"],[(r["id"],f'{r["role"]}／{r["rule"]}',r["title"],r["status"]) for r in done],"暂无 V2 已完成生产任务。")
    count=collections.Counter(scene_state(s) for s in data["scenes"] if s.get("path") and s.get("scope")=="原仓库")
    lines += ["原仓库场卡："+("；".join(f"{k} {v} 场" for k,v in sorted(count.items())) or "未登记")+"。此数不是本轮完成数。","", "### 单场进度",""]
    art_by_scene=collections.defaultdict(list)
    for a in data["artifacts"]:
        if a.get("scene_id"): art_by_scene[a["scene_id"]].append(a)
    tracked=[s for s in data["scenes"] if art_by_scene[s["id"]] or s.get("scope")=="V2"]
    def scene_row(s):
        arts=art_by_scene[s["id"]]
        current=[a for a in arts if a.get("scope")=="V2" and a.get("current")]
        hist=[a for a in arts if a.get("scope")!="V2"]
        running=[r for r in data["runs"] if r.get("scope")=="V2" and s["id"] in r.get("scene_ids",[])]
        progress="；".join(f'{r["role"]} {r["status"]}' for r in running) or "本轮未派"
        effects="；".join(f'{a["role"]} {link(a["path"])}：{state[a["id"]][0]}' for a in (current+hist)) or "无"
        return (s["id"],s["title"],scene_state(s),progress,effects)
    table(lines,["稳定ID","场次与标题","原仓库状态","本轮生产状态","成果效力（含历史）"],map(scene_row, tracked),"无已登记场景成果。")
    lines += ["完整场景 ID 与拆／合关系保存在机器台账；原仓库场号只是显示名称。","", "## 🔵 修改与迭代",""]
    table(lines,["问题ID","责任岗","问题与影响","状态","修正／复验"],[(i["id"],i.get("role","待定位"),i["title"],i["status"],i.get("verification","待处理")) for i in data["issues"] if i["status"]!="已关闭"],"无当前登记问题。")
    all_refs=data["facts"]+data["artifacts"]
    table(lines,["成果或事实","效力","与交付基线对照","受影响上游"],[(link(a["path"]),state[a["id"]][0],state[a["id"]][1],"、".join(state[a["id"]][2]) or "—") for a in all_refs if state[a["id"]][1]!="一致" or state[a["id"]][2]],"无检测到的漂移或依赖异常。")
    table(lines,["规则迭代","关联问题","验证状态"],[(i["id"],"、".join(i.get("issue_ids",[])),i.get("validation","待验证")) for i in data["iterations"]],"暂无实际规则验证记录。")
    lines += ["## ⚪ 生产统计","", "统计仅来自实际 V2 记录。通过率、平均返修只计算已放行且有可靠轮次／退回数据的任务；作者介入按已决定事项去重，推翻仅计有明确证据的建议；历史和待验证不混入。",""]
    table(lines,["岗位","任务数","首轮通过率","平均返修","同类复发","作者介入","建议被推翻"],metrics(data))
    lines += ["### 各规则版本实绩",""]
    groups=collections.defaultdict(list)
    for r in data["runs"]:
        if r.get("scope")=="V2":
            groups[(r["role"],r["rule"])].append(r)
    by_rule=[]
    for (role,rule),rs in sorted(groups.items()):
        done=[r for r in rs if r["status"] in ("已放行","已完成","已定稿") and isinstance(r.get("rounds"),int) and isinstance(r.get("returns"),int)]
        n=len(done)
        first=sum(r["rounds"]==1 and r["returns"]==0 for r in done)
        by_rule.append((role,rule,len(rs),n,f"{first/n:.0%}" if n else "待采样",f"{sum(r['returns'] for r in done)/n:.2f}" if n else "待采样"))
    table(lines,["岗位","规则号","实际任务","可证放行样本","首轮通过","平均返修"],by_rule,"暂无 V2 版本实绩；不能判断迭代成效。")
    lines += ["### 高频问题",""]
    by_cat=collections.Counter((i.get("role","待定位"),i["category"]) for i in data["issues"] if i.get("scope")=="V2" and i.get("category"))
    table(lines,["责任岗","问题类别","出现次数","复发次数"],[(r,c,n,max(0,n-1)) for (r,c),n in by_cat.most_common()],"暂无 V2 问题样本。")
    lines += ["详细证据及自动回执见 [[生产数据台账]]、[[02 修改与迭代]]、[[任务与交接记录]]。缺失时长不估算。",""]
    idx=["# 卷三成果索引","","自动生成自 [[生产数据台账]]；不把旧稿重新标为 V2 成果。","", "[[00 生产看板]] · [[任务与交接记录]]","", "## 实际交付与效力",""]
    table(idx,["成果ID / 岗位","范围","版本及实际路径","交付 Git revision","效力","当前核对"],[(a["id"]+" / "+a["role"],a.get("scope","V2"),f'{a["version"]} {link(a["path"])}',a.get("commit") or "待绑定",state[a["id"]][0],state[a["id"]][1]) for a in data["artifacts"]])
    idx+=["历史批准对象仍依 [[任务与交接记录]]；若当前文件与交付基线不一致，仅保留历史可追溯性，不可据此宣布原样保留或重新放行。",""]
    return "\n".join(lines),"\n".join(idx)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--check",action="store_true",help="仅核对生成文件是否最新，不写入")
    p.add_argument("--watch",action="store_true",help="本地持续刷新，Ctrl+C 停止；不派发任务")
    args=p.parse_args()
    def run():
        data=json.loads(LEDGER.read_text(encoding="utf-8-sig"))
        board,index=render(data)
        changed=[]
        for path,content in [(BOARD,board),(INDEX,index)]:
            if path.is_file() and path.read_text(encoding="utf-8-sig")==content: continue
            changed.append(path.name)
            if not args.check:
                with tempfile.NamedTemporaryFile(mode="w",encoding="utf-8",newline="\n",dir=path.parent,delete=False) as f:
                    f.write(content); tmp=pathlib.Path(f.name)
                tmp.replace(path)
        if changed: print(("待刷新: " if args.check else "已自动生成: ")+"、".join(changed))
        return bool(changed)
    if args.watch:
        if args.check: p.error("--watch 不与 --check 同用")
        try:
            while True:
                try: run()
                except (ValueError,OSError,KeyError,json.JSONDecodeError) as e: print(f"待核对: {e}",file=sys.stderr)
                time.sleep(15)
        except KeyboardInterrupt: return 0
    return 1 if run() and args.check else 0

if __name__=="__main__":
    sys.exit(main())
