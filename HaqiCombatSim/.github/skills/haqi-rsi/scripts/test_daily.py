"""Offline checks. Never use the real cache, systemd, agent, or DingTalk."""
from datetime import datetime
import json
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch

import daily
import group_report
import quota


class SupervisorTests(unittest.TestCase):
    def setUp(self):
        self.extension = self.enterContext(patch.object(quota, "can_extend", return_value=False))
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.folder = Path(t.name)/'2026-12-19'
        self.folder.mkdir()
        self.runner = Path(t.name)/"worker"
        self.runner.write_text("""#!/usr/bin/env python3
import sys,time
from pathlib import Path
o=Path(sys.argv[2])
folder=o.parent
phase=o.stem.split('-')[-1]
if phase=='develop':
    (folder/'changed').touch()
    (folder/'finished').touch()
    (folder/(o.stem+'.webm')).write_bytes(b'fixture')
    (folder/'qa').touch()
if phase=='report':
    (folder/'final-report'/'highlight.mp4').write_bytes(b'fixture')
    (folder/'final-report'/'summary.txt').write_text('两人再战')
time.sleep(.55)
o.write_text('PASS')
""")
        self.runner.chmod(0o700)

    def test_quota_policy(self):
        def window(minutes, usage):
            return dict(windowDurationMins=minutes, usedPercent=usage, resetsAt=time.time()+100)
        limits = dict(limitId="codex", primary=window(10080,20))
        data = dict(rateLimits=limits)
        self.assertTrue(quota.abundant(data))
        limits["primary"] = window(10080,96)
        self.assertFalse(quota.abundant(data))
        limits.update(primary=window(300,2))
        self.assertFalse(quota.abundant(data))
        limits["secondary"] = window(10080,12)
        self.assertTrue(quota.abundant(data))
        limits["primary"]["usedPercent"] = 21
        self.assertFalse(quota.abundant(data))
        limits["primary"]["usedPercent"] = 0
        limits["secondary"]["resetsAt"] = 1
        self.assertFalse(quota.abundant(data))

    @patch.object(quota.time, "time", return_value=1_800_000_000)
    def test_weekly_pacing(self, clock):
        week = dict(windowDurationMins=10080)
        limits = dict(limitId="codex", primary=week)
        for days, remaining, expected in [
                (7, 80, True), (6, 79, False), (4, 40, False),
                (2.5, 40, False), (2, 40, True), (2, 39, True), (2, 38, False),
                (1, 25, True), (0.01, 10, False), (0, 100, False), (8, 100, False)]:
            with self.subTest(days=days, remaining=remaining):
                week.update(usedPercent=100-remaining, resetsAt=clock()+days*86400)
                self.assertEqual(quota.abundant(dict(rateLimits=limits)),expected)

    def test_extend_only_after_approved_minimum(self):
        self.extension.return_value = True
        d = self.folder
        s = self.approved_cycle()
        def step():
            return daily.update_target(d,s,daily.next_step(d,s))
        s.update(seconds=5399)
        self.assertEqual(step(),"check")
        s.update(seconds=5400,rework=True)
        self.assertEqual(step(),"develop")
        self.extension.assert_not_called()
        s.update(rework=False)
        self.assertEqual(step(),"develop")
        self.assertEqual(daily.target(daily.ledger(d)),10800)
        s.update(seconds=10799)
        self.assertEqual(step(),"check")
        s.update(seconds=10800)
        self.assertEqual(step(),"report")
        self.assertEqual(self.extension.call_count,2)

    def test_extension_stops_if_quota_drops(self):
        d = self.folder
        s = self.approved_cycle()
        s.update(seconds=7200,extend=True)
        self.assertEqual(daily.update_target(d,s,daily.next_step(d,s)),"report")
        s = daily.ledger(d)
        self.extension.return_value = True
        self.assertEqual(daily.update_target(d,s,daily.next_step(d,s)),"report")
        self.extension.assert_called_once()

    def test_slot(self):
        self.assertEqual(daily.slot(datetime(2026,12,31,21),True),'2027-01-01')
        self.assertEqual(daily.slot(datetime(2027,1,1,1,59),True),'2027-01-01')
        self.assertEqual(daily.slot(datetime(2027,1,1,2)),'2027-01-01')

    def test_original_early_finish(self):
        d=self.folder
        for flag in ('manual','changed','qa','reported','finished'):
            (d/flag).touch()
        s=daily.ledger(d)
        s.update(seconds=1430,approved=daily.stamp(d/'qa'))
        self.assertEqual(daily.next_step(d,s),'develop')
        self.assertFalse(daily.complete(d,s))
        s.update(seconds=5399)
        self.assertEqual(daily.next_step(d,s),'check')
        s.update(seconds=5400)
        self.assertEqual(daily.next_step(d,s),'check-receipts')
        (d/'qa').unlink()
        self.assertEqual(daily.next_step(d,s),'qa')

    def test_fresh_verdict_required(self):
        d=self.folder
        (d/'changed').touch()
        (d/'qa').touch()
        s=daily.ledger(d)
        s.update(seconds=daily.BUDGET)
        self.assertEqual(daily.next_step(d,s),'review')
        (d/'read.md').write_text('mock verdict\nREWORK')
        before=(daily.stamp(d/'changed'),daily.stamp(d/'qa'),time.time_ns())
        self.assertEqual(daily.assessment(d,s,'review','read',before,0),'需改进')
        self.assertEqual(daily.next_step(d,s),'develop')
        (d/'read.md').write_text('PASS')
        self.assertEqual(daily.assessment(d,s,'review','read',before,0),'通过')
        self.assertEqual(daily.next_step(d,s),'report')
        (d/'report-started').touch()
        self.assertEqual(daily.next_step(d,s),'check-receipts')
        daily.save(d,s)
        self.assertEqual(daily.run(d,self.runner),78)
        self.assertFalse((d/'finished').exists())

    def test_no_evidence_no_credit(self):
        d=self.folder
        before=(0,0,time.time_ns())
        for flag in ('changed','qa'):
            (d/flag).touch()
        (d/'a.md').write_text('done')
        self.assertIn("证据",daily.assessment(d,daily.ledger(d),'develop','a',before,0))

    def test_retries_cannot_fill_budget(self):
        d=self.folder
        with patch.object(daily,'worker',return_value=(1,500)),patch.object(daily.time,'sleep'):
            self.assertEqual(daily.run(d,self.runner),78)
        self.assertEqual(daily.ledger(d)['seconds'],0)
        self.assertEqual(len(daily.ledger(d)['rounds']),3)
        self.assertFalse((d/'finished').exists())

    def test_single_writer(self):
        with (self.folder/'run.lock').open('a') as a,(self.folder/'run.lock').open() as b:
            self.assertFalse(daily.held(a))
            self.assertTrue(daily.held(b))

    @patch.object(group_report,'confirmed',return_value=True)
    def test_short_processes_keep_going(self,confirmed):
        d=self.folder
        (d/'manual').touch()
        (d/'reported').touch()
        seq=[]
        def dispatch(folder,state,runner,step,name):
            seq.append(step)
            self.assertFalse((folder/'finished').exists())
            if step=='develop':
                (d/'changed').touch()
                (d/'finished').touch()
            elif step=='qa':
                (d/'qa').touch()
                (d/(name+'.jpg')).write_bytes(b'fixture')
            (d/(name+'.md')).write_text('PASS')
            return 0, 900
        with patch.object(daily,'worker',side_effect=dispatch):
            self.assertEqual(daily.run(d,self.runner),0)
        self.assertEqual(seq,['develop','qa','review']*2)
        self.assertEqual(daily.ledger(d)['seconds'],5400)
        self.assertTrue((d/'finished').exists())
        self.assertEqual(daily.run(d,self.runner),0)
        self.assertEqual(len(daily.ledger(d)['rounds']),6)

    def test_interrupted_source_edit_not_marked_is_sent_to_qa(self):
        d=self.folder
        (d/'qa').touch()
        with patch.object(daily,'game_revision',return_value='new'):
            self.assertTrue(daily.reconcile(d,dict(revision='old')))
            self.assertTrue(daily.pending(d))
            self.assertEqual(daily.next_step(d,daily.ledger(d)),'qa')

    def mock_ding(self, duplicate=False, status="delivered", message_id="v"):
        d = self.folder
        (d.parent/'ding-target.json').write_text('{"profile":"corp:user","chat":"team"}')
        self.sent = []
        def command(directory, name, *args):
            if "+messages-send" in args:
                self.assertTrue((d/'report-started').exists())
                self.assertTrue(daily.complete(d,daily.ledger(d)))
                self.assertEqual(args[args.index('--chat-id')+1], 'team')
                self.assertEqual(args[args.index('--profile')+1], 'corp:user')
                self.sent.append(name)
            reply = {
                "profiles": {"currentProfile":"corp:user"},
                "self": {"success":True,"result":[{"orgEmployeeModel":{"corpId":"corp","userId":"user"}}]},
                "group": {"complete":True,"chats":[{"title":"玩学研发群","openConversationId":"team"}]*(2 if duplicate else 1)},
                "video": {"sendReceipt":{"openTaskId":"task"}},
                "video-status": {"result":{"sendStatus":"SUCCESS"},
                                 "messageRef":{"openConversationId":"team","openMessageId":"v"}},
                "video-check": {"messages":[{"conversationId":"team","messageId":message_id,
                                             "resourceRefs":[{"name":"highlight.mp4"}]}]},
                "text": {"deliveryStatus":status,"conversationId":"team","openMessageId":"t"},
            }[name]
            (directory/(name+'.json')).write_text(json.dumps(reply))
            return reply
        self.enterContext(patch.object(group_report,'call',side_effect=command))
        self.enterContext(patch.object(group_report,'validate_video'))

    def approved_cycle(self):
        d = self.folder
        (d/'changed').touch()
        (d/'qa').touch()
        s = daily.ledger(d)
        s.update(seconds=daily.BUDGET, approved=daily.stamp(d/'qa'))
        daily.save(d,s)
        return s

    def test_report_requires_full_time_and_approval(self):
        s = self.approved_cycle()
        s['seconds'] -= 1
        self.assertEqual(daily.next_step(self.folder,s),'check')
        s['seconds'] += 1
        s['rework'] = True
        self.assertEqual(daily.next_step(self.folder,s),'develop')
        s['rework'] = False
        self.assertEqual(daily.next_step(self.folder,s),'report')

    def test_ambiguous_group_no_send(self):
        self.mock_ding(duplicate=True)
        self.approved_cycle()
        self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertEqual(self.sent,[])
        self.assertFalse((self.folder/'report-started').exists())

    def test_uncertain_text_never_replays_video(self):
        self.mock_ding(status="unknown")
        self.approved_cycle()
        self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertEqual(self.sent,['video','text'])
        self.assertFalse((self.folder/'finished').exists())

    def test_wrong_video_receipt_stops_before_text(self):
        self.mock_ding(message_id="unrelated")
        self.approved_cycle()
        self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertEqual(self.sent,['video'])
        self.assertFalse((self.folder/'reported').exists())

    def test_edit_during_target_verification_invalidates_qa(self):
        self.mock_ding()
        self.approved_cycle()
        with patch.object(daily,'game_revision',side_effect=['old','old','new']):
            self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertTrue(daily.pending(self.folder))
        self.assertEqual(self.sent,[])

    def test_changed_while_preparing_report(self):
        self.mock_ding()
        self.approved_cycle()
        with patch.object(daily,'game_revision',side_effect=['old','new','new']):
            self.assertEqual(daily.run(self.folder,self.runner),78)
        self.assertTrue(daily.pending(self.folder))
        self.assertEqual(self.sent,[])

    @patch.object(daily,"game_revision",side_effect=["original","changed"]+["changed"]*10)
    def test_real_process_and_clock(self,revision):
        d=self.folder
        self.mock_ding()
        original=self.runner.read_text()
        self.runner.write_text(original.replace('time.sleep(.55)','time.sleep(1.05)'))
        with patch.object(daily,'BUDGET',2),patch.object(daily,'POLL',.1):
            self.assertEqual(daily.run(d,self.runner),0)
            state=json.loads((d/'work.json').read_text())
            self.assertEqual([r['name'].split('-')[-1] for r in state['rounds']],['develop','review','report'])
            self.assertGreaterEqual(state['seconds'],2)
            self.assertEqual(state['rounds'][-1]['credit'],0)
            self.assertTrue((d/'finished').exists())
            self.assertEqual(daily.run(d,self.runner),0)
            self.assertEqual(self.sent,['video','text'])

    def test_silent_worker_is_reaped(self):
        self.runner.write_text('#!/bin/sh\nsleep 60\n')
        with patch.object(daily,'POLL',.1),patch.object(daily,'QUIET_LIMIT',.2):
            code,_=daily.worker(self.folder,daily.ledger(self.folder),self.runner,'develop','watchdog')
        self.assertEqual(code,124)


class QuotaFallbackTests(unittest.TestCase):
    def test_missing_cli_and_invalid_responses(self):
        with patch.object(quota.subprocess,"Popen",side_effect=FileNotFoundError):
            self.assertFalse(quota.can_extend())
        for line in ('invalid', '{"id":2,"error":{}}', '{"id":2,"result":{"rateLimits":null}}'):
            with patch.object(quota.subprocess,"Popen") as proc:
                proc.return_value.__enter__.return_value.stdout = [line]
                self.assertFalse(quota.can_extend())


if __name__=='__main__':
    unittest.main()
