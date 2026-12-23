"""Synchronize only one supervisor's reviewed game changes on main."""
import hashlib
import os
from pathlib import Path
import subprocess

PROJECT = "HaqiCombatSim/"
REMOTE = "LiXizhi/HaqiWebTools"


class SyncError(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise SyncError(reason)


class Repository:
    def __init__(self, root):
        self.root = root

    def git(self, *args):
        try:
            return subprocess.check_output(
                ["git", "--literal-pathspecs", *args], cwd=self.root,
                env={**os.environ, "GIT_TERMINAL_PROMPT": "0"},
                stdin=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=180
            ).decode().rstrip("\n")
        except (subprocess.SubprocessError, OSError) as exc:
            raise SyncError(f"git {args[0]} 失败，保留本地进度。核对网络、权限和分支状态。") from exc

    def verify(self):
        require(self.git("branch", "--show-current") == "main", "当前分支不是 main")
        for options in ([], ["--push"]):
            url = self.git("remote", "get-url", "--all", *options, "origin").removesuffix(".git")
            require(url in (f"https://github.com/{REMOTE}", f"git@github.com:{REMOTE}"),
                    "origin 与哈奇仓库不符")
        require(not self.git("ls-files", "-u"), "工作区有未解决的冲突")
        for marker in ("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"):
            require(not (self.root / self.git("rev-parse", "--git-path", marker)).exists(),
                    "已有 Git 操作正在进行")

    def changes(self):
        # Include new files, deletions and staged edits. Never follow symlinks.
        paths = self.git("diff", "HEAD", "--no-renames", "--name-only", "-z", "--", PROJECT)
        paths += self.git("ls-files", "-oz", "--exclude-standard", "--", PROJECT)
        result = {}
        for name in sorted(set(paths.split("\0")) - {""}):
            path = self.root / name
            require(not path.is_symlink(), "改动包含符号链接，暂停自动提交")
            if path.is_file():
                with path.open("rb") as stream:
                    result[name] = f"{path.stat().st_mode}:" + hashlib.file_digest(stream, "sha256").hexdigest()
            else:
                result[name] = "deleted"
        return result

    def start(self):
        self.verify()
        require(not self.git("diff", "--cached", "--name-only"), "已有暂存内容，保留现场")
        self.git("pull", "--ff-only", "--no-rebase", "--no-autostash", "origin", "main")
        head = self.git("rev-parse", "HEAD")
        require(head == self.git("rev-parse", "FETCH_HEAD"), "本地有未推送提交，不能并入当天成果")
        return {"base": head, "existing": self.changes()}

    def snapshot(self, sync):
        require(self.git("rev-parse", "HEAD") == sync["base"], "迭代期间 HEAD 已变化")
        changes = self.changes()
        for path, digest in sync["existing"].items():
            require(changes.pop(path, None) == digest, f"迭代前的改动发生变化，保留现场 · {path}")
        for path in changes:
            parts = Path(path).parts
            require(not any(part.startswith(".") for part in parts)
                    and Path(path).suffix.lower() in {
                        ".js", ".mjs", ".css", ".html", ".md", ".json", ".txt", ".py",
                        ".csv", ".webp", ".svg", ".xml", ".yml", ".yaml",
                    }, f"含非游戏交付文件，保留现场 · {path}")
        return changes

    def publish(self, sync, slot, checkpoint):
        self.verify()
        head = self.git("rev-parse", "HEAD")
        if not sync.get("commit"):
            paths = self.snapshot(sync)
            require(paths and paths == sync.get("reviewed"), "验收后文件有变化或缺少已验收改动")
            require(not self.git("diff", "--cached", "--name-only"), "存在其他暂存内容")
            self.git("add", "-A", "--", *paths)
            staged = self.git("diff", "--cached", "--name-only", "--no-renames", "-z")
            require(set(staged.split("\0")) - {""} == paths.keys()
                    and self.snapshot(sync) == paths and not self.git("diff", "--name-only", "--", *paths),
                    "暂存内容与验收版本不一致")
            self.git("commit", "-m", f"Haqi RSI {slot}: verified gameplay, tests and devlog")
            head = sync["commit"] = self.git("rev-parse", "HEAD")
            checkpoint()
        require(head == sync["commit"] and self.git("rev-parse", "HEAD^") == sync["base"],
                "本地提交已变化，停止推送")
        # Pin the source object. A concurrent remote update must never be overwritten.
        self.git("push", "origin", f"{head}:refs/heads/main")
        require(self.git("ls-remote", "--exit-code", "origin", "refs/heads/main").split()[0] == head,
                "远端 main 未确认本次提交")
        sync["pushed"] = head
        checkpoint()
