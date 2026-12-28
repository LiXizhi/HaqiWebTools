"""Run the real supervisor Git path against a local bare repository, without network."""
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import daily
import git_sync


class LocalRepository(git_sync.Repository):
    def git(self, *args):
        if args[:2] == ("remote", "get-url"):
            return "https://github.com/LiXizhi/HaqiWebTools.git"
        return super().git(*args)


class GitSyncTests(unittest.TestCase):
    def setUp(self):
        temp = self.enterContext(tempfile.TemporaryDirectory())
        root = Path(temp)
        self.remote = root / "remote.git"
        self.folder = root / "2026-12-24"
        self.folder.mkdir()
        self.git(root, "init", "--bare", "-b", "main", str(self.remote))
        self.local = root / "local"
        self.peer = root / "peer"
        for repo in (self.local, self.peer):
            self.git(root, "clone", str(self.remote), str(repo))
            self.git(repo, "config", "user.name", "RSI Test")
            self.git(repo, "config", "user.email", "rsi@example.invalid")
        self.advance("first")
        self.git(self.local, "pull", "origin", "main")
        self.repo = LocalRepository(self.local)
        self.file = self.local / "HaqiCombatSim/game.js"

    @staticmethod
    def git(folder, *args):
        return subprocess.run(["git", *args], cwd=folder, check=True, capture_output=True,
                              text=True).stdout.strip()

    def advance(self, value):
        game = self.peer / "HaqiCombatSim"
        game.mkdir(exist_ok=True)
        (game / "game.js").write_text(value)
        self.git(self.peer, "add", ".")
        self.git(self.peer, "commit", "-m", value)
        self.git(self.peer, "push", "origin", "main")

    def test_pull_review_publish_and_restart(self):
        self.advance("peer")
        extra = self.file.parent / "outside.md"
        extra.write_text("private local work")
        phases = []
        def worker(folder, state, runner, step, name):
            phases.append(step)
            if step == "develop":
                self.assertEqual(self.file.read_text(), "peer")
                pair = folder / "comparisons" / name
                pair.mkdir(parents=True)
                (pair / "before.webm").write_bytes(b"old")
                self.file.write_text("new")
                (self.file.parent / "new.js").write_text("new feature")
                (folder / "changed").touch()
                (pair / "after.webm").write_bytes(b"new")
                (folder / "qa").touch()
            if step == "report":
                self.assertEqual(self.git(self.remote, "rev-parse", "main"), state["git"]["pushed"])
                state["active"] = {"name": name, "step": step, "revision": "test", "elapsed": 0}
                for item in ("highlight.mp4", "summary.txt"):
                    (folder / "final-report" / item).touch()
            (folder / (name + ".md")).write_text("PASS")
            return 0, 3000
        self.enterContext(patch.object(daily.quota, "read_limits", return_value={}))
        self.enterContext(patch.object(daily, "video_size", return_value=(390, 844)))
        self.enterContext(patch.object(daily, "worker", side_effect=worker))
        self.enterContext(patch.object(daily, "game_revision", return_value="test"))
        def deliver(folder, ready):
            self.assertTrue(ready())
            (folder / "reported").touch()
        self.enterContext(patch.object(daily.group_report, "deliver", side_effect=deliver))
        self.enterContext(patch.object(daily.group_report, "confirmed", return_value=True))
        self.assertEqual(daily.run(self.folder, None, self.repo), 0)
        self.assertTrue((self.folder / "finished").exists())
        self.assertEqual(daily.run(self.folder, None, self.repo), 0)
        self.assertEqual(phases, ["develop", "review", "report"])
        self.assertEqual(self.git(self.remote, "show", "main:HaqiCombatSim/game.js"), "new")
        self.assertEqual(self.git(self.remote, "show", "main:HaqiCombatSim/new.js"), "new feature")
        self.assertEqual(self.git(self.local, "status", "--porcelain"), "?? HaqiCombatSim/outside.md")
        state = daily.ledger(self.folder)
        self.repo.publish(state["git"], self.folder.name, lambda: None)
        self.assertEqual(self.git(self.remote, "rev-list", "--count", "main"), "3")

    def test_changed_after_review_cannot_be_committed(self):
        sync = self.repo.start()
        self.file.write_text("reviewed")
        sync["reviewed"] = self.repo.snapshot(sync)
        self.file.write_text("unreviewed")
        with self.assertRaises(git_sync.SyncError):
            self.repo.publish(sync, self.folder.name, lambda: None)
        self.assertEqual(self.git(self.local, "rev-parse", "HEAD"), sync["base"])

    def test_reject_dirty_overlap_and_staged_work(self):
        self.file.write_text("already here")
        sync = self.repo.start()
        self.assertEqual(self.repo.snapshot(sync), {})
        self.file.write_text("mixed edits")
        with self.assertRaises(git_sync.SyncError):
            self.repo.snapshot(sync)
        self.git(self.local, "add", ".")
        with self.assertRaises(git_sync.SyncError):
            self.repo.start()

    def test_remote_race_retains_both_histories(self):
        sync = self.repo.start()
        self.file.write_text("reviewed")
        sync["reviewed"] = self.repo.snapshot(sync)
        self.advance("concurrent")
        with self.assertRaises(git_sync.SyncError):
            self.repo.publish(sync, self.folder.name, lambda: None)
        self.assertEqual(self.git(self.remote, "show", "main:HaqiCombatSim/game.js"), "concurrent")
        self.assertEqual(self.git(self.local, "rev-parse", "HEAD"), sync["commit"])
        self.assertNotIn("pushed", sync)

    def test_different_branch_and_remote_are_rejected(self):
        with self.assertRaises(git_sync.SyncError):
            git_sync.Repository(self.local).start()
        self.git(self.local, "switch", "-c", "draft")
        with self.assertRaises(git_sync.SyncError):
            self.repo.start()
