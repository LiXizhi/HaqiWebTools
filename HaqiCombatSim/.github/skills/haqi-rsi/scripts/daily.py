#!/usr/bin/env python3
"""One Beijing cycle, one writer. Only the supervisor can complete the time ledger."""
import argparse
import filecmp
from contextlib import suppress
from datetime import date, datetime, timedelta
import fcntl
import hashlib
import json
import os
from pathlib import Path
import signal
import subprocess
import time
from zoneinfo import ZoneInfo

import group_report
import git_sync
import quota

BEIJING = ZoneInfo("Asia/Shanghai")
GAME = Path(__file__).resolve().parents[4]
CACHE = GAME / ".cache/rsi"
BUDGET = 90 * 60
EXTENDED = 180 * 60
QUIET_LIMIT = 5 * 60
POLL = 15
DELIVERY = "report"
STEPS = {
    "develop": (
        "选题前先执行 HaqiCombatSim/.github/skills/haqi-game-design/SKILL.md。用户方向和审查返工优先。"
        "每日沿玩家任务检查游戏 UI、游戏交互、社交体验、游戏可玩性、沉浸感和语言学习，同日续轮承接设计复盘。"
        "主动查手机界面与触屏障碍，UI 或交互可独立立项。改前录实机，参考优秀游戏说明取舍再实现。"
        "改完立即更新 changed，执行 haqi-player-qa 同条件录改后视频。将两段路径、时码和实际差异写进设计复盘，复测通过后更新 qa。"
    ),
    "qa": "按 haqi-player-qa 补测，继承原始改前录像。需要修复时直接改，更新 changed 再录改后视频。对照同一任务，写设计复盘再更新 qa。证据不足不标通过。",
    "review": (
        "你是独立验收智能体。只读审查自拉取基线以来的本轮全部改动、交接、测试和录屏，排除无关文件、凭据及个人数据。"
        "核实用户方向、六方向发现、手机 UI 和交互问题、参考取舍。逐项回看同任务前后原片，按时码核对差异与退步。核查无可见变化的理由。"
        "不要改代码或标记。可只读验证。最后一行只写 PASS 或 REWORK。缺证据、不可比或有阻塞写 REWORK，说明如何复现和补救。"
        "仅缺对比证据时在 REWORK 上一行单列「补录实机对比」交给 qa。通过时提供下轮最值得改善的具体问题。"
    ),
    "check": "余量较短，在不改玩法的前提下选上一轮一个尚未覆盖的边界实测，例如手机旋转、重进、换人或中途掉线。保留新证据，追加开发日志。若发现问题，说明复现并在最后一行写 REWORK。不要空等或重复已通过的用例。",
    DELIVERY: (
        "本轮已达标并通过验收。通读 D/progress.md 和全天交接，选最精彩且仍成立的同任务实机对比。"
        "将改进前、改进后剪进唯一的 D/final-report/highlight.mp4。全天仅内部改动时用实机回归片段并说明范围。"
        "核验成片，summary.txt 写明实际变化与实测范围。交接写选片理由，末行通过写 PASS，否则写 REWORK。由监督器发群，你只准备文件。"
    ),
}


def slot(now, manual=False):
    if manual and now.hour >= 2:
        now += timedelta(days=1)
    return now.date().isoformat()


def stamp(path):
    return path.stat().st_mtime_ns if path.exists() else 0


def pending(folder):
    return stamp(folder / "changed") > stamp(folder / "qa")


def game_revision():
    """Fingerprint changed game sources, not the worker's own done flags or docs."""
    raw = subprocess.check_output(
        ["git","ls-files","-z","-m","-d","-o","--exclude-standard","--",
         "js","css","data","tests","*.html"], cwd=GAME)
    digest = hashlib.sha256()
    for name in sorted(set(raw.split(b"\0")) - {b""}):
        path = GAME / os.fsdecode(name)
        digest.update(name+b"\0")
        if path.is_symlink():
            digest.update(os.fsencode(os.readlink(path)))
        elif path.is_file():
            with path.open("rb") as f:
                digest.update(hashlib.file_digest(f, "sha256").digest())
        else:
            digest.update(b"-")
    return digest.hexdigest()


def ledger(folder):
    path = folder / "work.json"
    if path.exists():
        state = json.loads(path.read_text())
        # Completed cycles from the former three-hour schedule keep their original target.
        if state["seconds"] >= EXTENDED and (folder / "finished").exists():
            state.setdefault("extend", True)
        return state
    return dict(seconds=0, approved=0, rounds=[], failures=0)


def target(state):
    return EXTENDED if state.get("extend") else BUDGET


def update_target(folder, state, step, limits):
    # Decide at an approved stopping point. A stopped extension stays stopped on restart.
    if (state.get("extend") is False or not BUDGET <= state["seconds"] < EXTENDED
            or state.get("rework") or step not in (DELIVERY, "develop", "check")
            or not stamp(folder / "changed") or (folder / "reported").exists()
            or (folder / "report-started").exists()):
        return step
    state["extend"] = quota.abundant(limits)
    save(folder, state)
    return next_step(folder, state)


def complete(folder, state):
    return (not state.get("quota_skipped") and state["seconds"] >= target(state)
            and not state.get("rework") and stamp(folder / "changed") > 0
            and not pending(folder) and state["approved"] == stamp(folder / "qa"))


def delivered(folder):
    return (folder / "reported").exists() and group_report.confirmed(folder)


def next_step(folder, state):
    if state.get("quota_skipped"):
        return "quota-skip"
    if pending(folder):
        return "qa"
    if state.get("rework"):
        return "develop"
    changed = stamp(folder / "changed")
    if changed and state["approved"] != stamp(folder / "qa"):
        return "review"
    if complete(folder, state):
        if delivered(folder):
            return "skip"
        if (folder / "report-started").exists() or (folder / "reported").exists():
            return "check-receipts"
        return DELIVERY
    if changed and target(state) - state["seconds"] <= 300:
        return "check"
    return "develop"


def duration(seconds):
    h, rem = divmod(max(0, int(seconds)), 3600)
    return f"{h:02d}:{rem//60:02d}:{rem%60:02d}"


def atomic(path, text):
    tmp = path.with_name(f".{path.name}.{os.getpid()}.tmp")
    tmp.write_text(text)
    tmp.replace(path)


def now():
    return datetime.now(BEIJING)


def summary(folder, state, running):
    if state.get("quota_skipped"):
        return f"已跳过 · Codex 可用额度已耗尽 · 已核计 {duration(state['seconds'])} · 下个迭代日重新检查"
    active = state.get("active") if running else None
    step = active["step"] if active else next_step(folder, state)
    elapsed = active["elapsed"] if active and step != DELIVERY else 0
    left = target(state) - state["seconds"] - elapsed
    status = "监督中" if running else "已完成" if step == "skip" else "未完成"
    return (f"{status} · {step} · 目标 {duration(target(state))} · 已核计 {duration(state['seconds'])} · "
            f"本段待核计 {duration(elapsed)} · 预计剩余 {duration(left)} · "
            f"日报{'已确认' if delivered(folder) else '未确认'}")


def save(folder, state):
    atomic(folder / "work.json", json.dumps(state, ensure_ascii=False, indent=2)+"\n")
    lines = [f"# 哈奇迭代 · {folder.name}", "", summary(folder, state, bool(state.get("active"))),
             "", "北京时间 "+now().strftime("%Y-%m-%d %H:%M:%S")+" 更新。中断、重试等待及无交接的失败轮次不抵扣余量。",
             "", "| 子轮 | 核计时长 | 结果 | 交接 |", "|---|---|---|---|"]
    for r in state["rounds"]:
        name=r["name"]
        link=f"[{name}]({name}.md)" if (folder/f"{name}.md").exists() else "—"
        lines.append(f"| {name} | {duration(r['credit'])} | {r['result']} | {link} |")
    if state.get("active"):
        lines.extend(["","当前子轮 "+state["active"]["name"]])
    if state.get("error"):
        lines.extend(["","待处理 · "+state["error"]])
    sync = state.get("git", {})
    if sync:
        lines.extend(["", "拉取基线 · " + sync["base"]])
        if sync.get("commit"):
            lines.append(("远端 main 已核对" if sync.get("pushed") else "本地提交，待推送") + " · " + sync["commit"])
    atomic(folder / "progress.md", "\n".join(lines)+"\n")


def instructions(folder, state, step, seconds):
    last = [r["name"]+".md" for r in state["rounds"][-4:] if (folder/(r["name"]+".md")).exists()]
    until = now()+timedelta(seconds=seconds)
    return (
        "这是用户授权的哈奇 2D RSI 监督器子轮。阅读 AGENTS.md、HaqiCombatSim/AGENTS.md、"
        "HaqiCombatSim/.github/skills/haqi-rsi/SKILL.md。只执行这一个子轮，禁止递归调度或改动技能和监督器。"
        f"本轮 D 为 {folder}，阶段 {step}。优先读取 D/direction.md（如有）、当日开发日志和近期交接 {last}。"
        f"总预算还剩 {duration(target(state)-state['seconds'])}。本子轮截止北京时间 {until:%F %T}。"
        "给实测和交接留时间，完成当前目标即可交接给下一个智能体。禁止空等、刷标记、重复测试凑时间。"
        "仅在 HaqiCombatSim 内工作，保留既有改动，不提交、不推送、不部署。"
        "所有子轮均禁止外发、调用钉钉、读取账号或回执、覆盖已发视频。"
        "禁止写入 manual、finished、work.json、progress.md、report-started、reported。仅 report 可以准备 final-report 下的成片与总结。"
        "所有新素材用独立文件名保存在 D 中。最后给出实测结果、证据相对路径、遗留项与下一步。"
        + STEPS[step]
        + (" 对照原片放 D/comparisons/任务名/before.webm 和 after.webm（也可 MP4）。按玩家 QA 技能交接。"
           if step in ("develop", "qa") else "")
    )


def limit(step, left):
    if step == DELIVERY:
        return 1200
    # A soft deadline for handoff and a separate hard stop. Never terminate
    # an active verification just because an earlier worker returned early.
    if step == "check":
        return max(90, left)
    if step == "review":
        return 420
    return min(1500, max(600, left))


def worker(folder, state, runner, step, name):
    seconds = limit(step, target(state)-state["seconds"])
    prompt = instructions(folder, state, step, seconds)
    log = folder / (name+".log")
    output = folder / (name+".md")
    started = time.monotonic()
    state["active"] = dict(step=step, name=name, elapsed=0, revision=game_revision())
    state.pop("error", None)
    save(folder, state)
    print(name, "start", now().isoformat(), flush=True)
    with log.open("x") as stream:
        proc = subprocess.Popen([runner, "-o", output, prompt], cwd=GAME.parent,
                                stdin=subprocess.DEVNULL, stdout=stream, stderr=subprocess.STDOUT,
                                start_new_session=True)
        last_size, last_output = 0, started
        try:
            while True:
                try:
                    code = proc.wait(timeout=POLL)
                    return code, time.monotonic()-started
                except subprocess.TimeoutExpired:
                    current = time.monotonic()
                    size = log.stat().st_size
                    if size != last_size:
                        last_size, last_output = size, current
                    elapsed = int(current-started)
                    state["active"]["elapsed"] = elapsed
                    save(folder, state)
                    if elapsed >= seconds+90 or current-last_output >= QUIET_LIMIT:
                        return 124, elapsed
        finally:
            # Do not leave a stale agent or its browser/servers writing into the next round.
            with suppress(ProcessLookupError):
                os.killpg(proc.pid, signal.SIGTERM)
            if proc.poll() is None:
                try:
                    proc.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    with suppress(ProcessLookupError):
                        os.killpg(proc.pid, signal.SIGKILL)
                    proc.wait()


def video_size(path):
    """Check that at least one frame decodes before handing clips to the reviewer."""
    try:
        raw = subprocess.check_output([
            "ffprobe", "-v", "error", "-select_streams", "v:0", "-read_intervals", "%+#8",
            "-count_frames", "-show_entries", "stream=width,height,nb_read_frames",
            "-of", "json", path
        ], stderr=subprocess.DEVNULL, timeout=12)
        [video] = json.loads(raw)["streams"]
        if int(video["nb_read_frames"]) > 0:
            return video["width"], video["height"]
    except (OSError, subprocess.SubprocessError, ValueError, TypeError, KeyError):
        return None


def has_comparison(folder, since):
    """Allow QA to reuse an earlier baseline. The reviewer checks task and footage."""
    root = folder / "comparisons"
    if not root.is_dir() or root.is_symlink():
        return False
    for case in root.iterdir():
        if case.is_symlink() or not case.is_dir():
            continue
        videos = [p for p in case.iterdir() if p.suffix.lower() in (".webm", ".mp4")
                  and not p.is_symlink() and p.is_file() and p.stat().st_size]
        for new in videos:
            if not (new.stem == "after" or new.stem.startswith("after-")) or stamp(new) < since:
                continue
            for old in videos:
                if old.stem != "before" or stamp(old) > stamp(new) or filecmp.cmp(old, new, shallow=False):
                    continue
                size = video_size(old)
                if size and video_size(new) == size:
                    return True
    return False


def assessment(folder, state, step, name, before, code):
    if code:
        return f"进程异常 {code}"
    handoff = folder / (name+".md")
    if not handoff.exists() or not handoff.read_text().strip():
        return "未写交接"
    lines = handoff.read_text().strip().splitlines()
    verdict = lines[-1].strip().strip('*` ')
    if step == DELIVERY:
        if verdict != "PASS":
            return "成片未确认通过"
        return "通过" if all(stamp(folder/"final-report"/f) for f in
                           ("highlight.mp4", "summary.txt")) else "缺少成片或总结"
    if step == "review":
        if verdict not in ("PASS", "REWORK"):
            return "未给验收结论"
        if stamp(folder/"qa") != before[1] or stamp(folder/"changed") != before[0]:
            return "审查时版本改变"
        if verdict == "PASS":
            state["approved"] = before[1]
        elif len(lines) >= 2 and lines[-2].strip() == "补录实机对比":
            # Route evidence-only rework to QA without demanding another code edit.
            invalidate_qa(folder)
    if step in ("develop", "qa", "check") and not pending(folder):
        # A marker alone is not a player test. An independent agent checks the content.
        internal = any(line.startswith("无可见变化 ") and line.removeprefix("无可见变化 ").strip()
                       for line in lines)
        if step != "check" and not internal:
            if not has_comparison(folder, max(before[2], stamp(folder / "changed"))):
                return "缺少本轮同任务实机视频证据，检查 comparisons 下的前后片、解码、尺寸和改后片时间"
        elif not any(p.suffix.lower() in (".mp4", ".webm", ".jpg", ".png", ".jpeg") and
                     stamp(p) >= before[2] and p.stat().st_size > 0 for p in folder.rglob("*")):
            return "缺少本轮新实机证据"
    if step == "develop" and stamp(folder/"changed") <= before[0]:
        return "未产生新改动"
    if step == "qa" and (pending(folder) or stamp(folder/"qa") <= before[1]):
        return "仍待复测"
    state["rework"] = verdict == "REWORK"
    return "需改进" if state["rework"] else "通过"


def invalidate_qa(folder):
    changed=folder/"changed"
    changed.touch()
    # Two writes can land in the same tick. NTFS rounds a 1 ns increment away.
    if not pending(folder):
        t=max(time.time_ns(),stamp(folder/"qa")+100)
        os.utime(changed,ns=(t,t))


def reconcile(folder, active):
    # If a worker dies between editing and marking "changed", QA still runs.
    if not active or not active.get("revision") or game_revision() == active["revision"]:
        return False
    if not pending(folder):
        invalidate_qa(folder)
    return True


def skip_quota(folder, state):
    state["quota_skipped"] = now().isoformat()
    state.pop("error", None)
    (folder/"finished").unlink(missing_ok=True)
    save(folder, state)
    print(summary(folder, state, False), flush=True)
    return 0


def usage_error(path):
    # Only match a CLI error, never arbitrary game text or an agent's own summary.
    if not path.is_file():
        return False
    with path.open("rb") as stream:
        stream.seek(max(0, path.stat().st_size - 8192))
        lines = stream.read().decode(errors="replace").lower().splitlines()
    return any(line.startswith("error:") and any(token in line for token in (
        "usage_limit_reached", "insufficient_quota", "you've hit your usage limit",
        "you have exhausted your credits", "you have run out of credits",
    )) for line in lines)


def run(folder, runner, repository=None):
    state = ledger(folder)
    try:
        return supervise(folder, runner, state, repository)
    except git_sync.SyncError as error:
        state["error"] = "Git 同步暂停 · " + str(error)
        save(folder, state)
        print(state["error"], flush=True)
        return 78


def supervise(folder, runner, state, repository):
    if state.get("quota_skipped"):
        print(summary(folder, state, False), flush=True)
        return 0
    interrupted=state.pop("active",None)
    if interrupted:
        reconcile(folder,interrupted)
        state["rounds"].append(dict(name=interrupted["name"],credit=0,
                                    elapsed=interrupted["elapsed"],result="中断，重新核验"))
    if not complete(folder, state):
        (folder/"finished").unlink(missing_ok=True)
    # A manual restart after a diagnosed failure can retry the same unfinished cycle.
    state["failures"] = 0
    while True:
        step = next_step(folder, state)
        if step == "skip":
            (folder/"finished").touch(exist_ok=True)
            save(folder, state)
            print(summary(folder, state, False), flush=True)
            return 0
        if step == "check-receipts":
            state["error"]="已有投递尝试，核对原消息后再处理。禁止自动重发。"
            save(folder, state)
            return 78
        limits = quota.read_limits()
        if quota.exhausted(limits):
            return skip_quota(folder, state)
        if repository and "git" not in state:
            state["git"] = repository.start()
            save(folder, state)
        step = update_target(folder, state, step, limits)
        if repository:
            sync = state["git"]
            if step == DELIVERY and not sync.get("pushed"):
                repository.publish(sync, folder.name, lambda: save(folder, state))
            if step in ("review", "check"):
                candidate = repository.snapshot(sync)
        name = now().strftime("%H%M%S-%f")+"-"+step
        before = stamp(folder/"changed"), stamp(folder/"qa"), time.time_ns()
        if step == DELIVERY:
            (folder/"final-report").mkdir(exist_ok=True)
        code, elapsed = worker(folder, state, runner, step, name)
        if step != DELIVERY:
            (folder/"finished").unlink(missing_ok=True)
        active=state.pop("active", None)
        result = assessment(folder, state, step, name, before, code)
        if step == DELIVERY and result == "通过":
            def ready():
                return (active and not reconcile(folder, active)
                        and next_step(folder, state) == DELIVERY)

            if not ready():
                result = "交付前版本或验收改变，未发送"
            else:
                try:
                    group_report.deliver(folder, ready)
                except (OSError, ValueError, KeyError, TypeError, AttributeError,
                        subprocess.SubprocessError) as error:
                    result = "日报未确认，核对本地文件及回执 · " + type(error).__name__
        elif active and step == DELIVERY:
            reconcile(folder, active)
        if active and step != DELIVERY:
            if code or step in ("check", "review") or result not in ("通过", "需改进"):
                if reconcile(folder,active) and step in ("check", "review"):
                    result="审查期间代码变动，转复测"
            elif step == "develop" and game_revision() == active["revision"]:
                result="没有可核对的游戏或测试改动"
        if repository and step in ("review", "check") and result == "通过":
            current = repository.snapshot(sync)
            if step == "review" and candidate == current:
                sync["reviewed"] = current
            elif current != sync.get("reviewed") or step == "review":
                # A check can add evidence to the devlog. Review the final delta too.
                state["approved"] = 0
                result = "变更待复审"
        ok = result in ("通过", "需改进", "变更待复审")
        credit = elapsed if ok and step != DELIVERY else 0
        state["seconds"] += credit
        state["rounds"].append(dict(name=name, credit=credit, elapsed=elapsed, result=result))
        state["failures"] = 0 if ok else state["failures"]+1
        print(name, result, "credit", credit, flush=True)
        if not ok and step in ("develop", "qa") and stamp(folder/"qa") > before[1]:
            # A failed validation cannot certify a new build.
            invalidate_qa(folder)
        if not ok:
            if code and (usage_error(folder / (name+".log")) or quota.exhausted(quota.read_limits())):
                return skip_quota(folder, state)
            state["error"]=name+" · "+result
        save(folder, state)
        if not ok:
            if step == DELIVERY or state["failures"] >= 3:
                return 78
            time.sleep(15*state["failures"])


def held(lock):
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return False
    except BlockingIOError:
        return True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("manual", "night", "status", "supervise"))
    parser.add_argument("--runner", type=Path)
    parser.add_argument("--slot", type=lambda value: date.fromisoformat(value).isoformat())
    parser.add_argument("--direction")
    args = parser.parse_args()
    os.umask(0o077)
    folder = CACHE / (args.slot or slot(now(), args.mode != "night"))
    if args.mode == "status":
        if not args.slot and CACHE.is_dir():
            for active in sorted(CACHE.glob("????-??-??/run.lock"),reverse=True):
                with active.open() as lock:
                    if held(lock):
                        folder = active.parent
                        break
        running = False
        if (folder/"run.lock").exists():
            with (folder/"run.lock").open() as lock:
                running = held(lock)
        state=ledger(folder)
        print(folder, summary(folder, state, running))
        if state.get("error"):
            print(state["error"])
        return 0
    folder.mkdir(parents=True, exist_ok=True)
    if args.mode in ("manual","night"):
        if args.mode == "manual":
            if not (folder/"manual").exists():
                (folder/"manual").touch()
            if args.direction:
                with (folder/"direction.md").open("a") as f:
                    print(now().isoformat(), args.direction, file=f)
        if next_step(folder, ledger(folder)) not in ("skip", "quota-skip"):
            # Day and night target the exact same unit. systemd coalesces concurrent starts.
            subprocess.run(["systemctl","--user","start",f"haqi-rsi@{folder.name}.service"],check=True)
        print(folder)
        return 0
    if not args.slot or not args.runner or not args.runner.is_absolute():
        parser.error("supervise requires --slot and absolute --runner")
    with (folder/"run.lock").open("a") as lock, (CACHE/"writer.lock").open("a") as writer:
        if held(lock):
            print("Already supervised.")
            return 0
        fcntl.flock(writer, fcntl.LOCK_EX)
        return run(folder, args.runner, git_sync.Repository(GAME.parent))


if __name__ == "__main__":
    raise SystemExit(main())
