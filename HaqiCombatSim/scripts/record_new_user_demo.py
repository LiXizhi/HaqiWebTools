#!/usr/bin/env python3
"""
Reusable new-user gameplay MP4 demo recorder for MagicHaqi Open Battle Ring & AI Social Playground.

Launches a fresh (zero-storage) Chromium session against a local no-cache HTTP server,
plays through the real new-user journey (character creation -> Magic Camp bustling AI plaza
-> teaming up with an AI buddy -> spectating & walking into an open battle ring -> casting
golden-enchanted combo spells with AI teammate banter -> winning & chatting/playing post-battle),
captures labeled keyframes, and encodes a crisp H.264 MP4 via Playwright ffmpeg + macOS AVAssetWriter.

Usage:
    python3 scripts/record_new_user_demo.py --out tmp/demo/new_user_demo.mp4
"""

import argparse
import glob
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent

SWIFT_MP4_ENCODER = r"""
import Foundation
import AVFoundation
import CoreGraphics
import ImageIO

guard CommandLine.arguments.count >= 5 else {
    fputs("Usage: encode <frames_dir> <out_mp4> <fps> <width> <height>\n", stderr)
    exit(2)
}

let framesDir = CommandLine.arguments[1]
let outPath = CommandLine.arguments[2]
let fps = Int32(CommandLine.arguments[3]) ?? 25
let width = Int(CommandLine.arguments[4]) ?? 1280
let height = Int(CommandLine.arguments[5]) ?? 720

let fm = FileManager.default
let files = try fm.contentsOfDirectory(atPath: framesDir)
    .filter { $0.hasSuffix(".png") }
    .sorted()

guard !files.isEmpty else {
    fputs("No PNG frames found in \(framesDir)\n", stderr)
    exit(1)
}

let outURL = URL(fileURLWithPath: outPath)
try? fm.removeItem(at: outURL)

let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let videoSettings: [String: Any] = [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: 5_500_000,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
        AVVideoMaxKeyFrameIntervalKey: Int(fps * 2),
    ],
]
let input = AVAssetWriterInput(mediaType: .video, outputSettings: videoSettings)
input.expectsMediaDataInRealTime = false

let adaptorAttrs: [String: Any] = [
    kCVPixelBufferPixelFormatTypeKey as String: Int(kCVPixelFormatType_32ARGB),
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
]
let adaptor = AVAssetWriterInputPixelBufferAdaptor(
    assetWriterInput: input,
    sourcePixelBufferAttributes: adaptorAttrs
)

writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let colorSpace = CGColorSpaceCreateDeviceRGB()
var frameIndex: Int64 = 0

for name in files {
    autoreleasepool {
        while !input.isReadyForMoreMediaData {
            Thread.sleep(forTimeInterval: 0.005)
        }
        let frameURL = URL(fileURLWithPath: framesDir).appendingPathComponent(name)
        guard let src = CGImageSourceCreateWithURL(frameURL as CFURL, nil),
              let cgImage = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
            return
        }
        var maybeBuffer: CVPixelBuffer?
        let status = CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &maybeBuffer)
        guard status == kCVReturnSuccess, let buffer = maybeBuffer else { return }
        CVPixelBufferLockBaseAddress(buffer, [])
        if let ctx = CGContext(
            data: CVPixelBufferGetBaseAddress(buffer),
            width: width,
            height: height,
            bitsPerComponent: 8,
            bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
            space: colorSpace,
            bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
        ) {
            ctx.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
        CVPixelBufferUnlockBaseAddress(buffer, [])
        let pts = CMTime(value: frameIndex, timescale: fps)
        adaptor.append(buffer, withPresentationTime: pts)
        frameIndex += 1
    }
}

input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()

if writer.status != .completed {
    fputs("AVAssetWriter failed: \(writer.error?.localizedDescription ?? "unknown")\n", stderr)
    exit(1)
}
print("Encoded \(frameIndex) frames -> \(outPath)")
"""


def find_ffmpeg():
    system_ffmpeg = shutil.which("ffmpeg")
    if system_ffmpeg:
        return system_ffmpeg
    candidates = sorted(
        glob.glob(os.path.expanduser("~/Library/Caches/ms-playwright/ffmpeg-*/ffmpeg-mac")),
        reverse=True,
    )
    if candidates:
        return candidates[0]
    raise RuntimeError("Could not find ffmpeg binary (system or Playwright cache).")


class QuietNoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(REPO_ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def log_message(self, format, *args):
        pass


class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_local_server():
    server = ThreadedTCPServer(("127.0.0.1", 0), QuietNoCacheHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def smooth_click(page, locator, *, pause_before=0.25, pause_after=0.35):
    locator.wait_for(state="visible", timeout=15000)
    box = locator.bounding_box()
    if box:
        cx = box["x"] + box["width"] * 0.5
        cy = box["y"] + box["height"] * 0.5
        page.mouse.move(cx, cy, steps=10)
        if pause_before > 0:
            page.wait_for_timeout(int(pause_before * 1000))
    locator.click()
    if pause_after > 0:
        page.wait_for_timeout(int(pause_after * 1000))


def smooth_click_point(page, x, y, *, pause_before=0.2, pause_after=0.3):
    page.mouse.move(x, y, steps=12)
    if pause_before > 0:
        page.wait_for_timeout(int(pause_before * 1000))
    page.mouse.click(x, y)
    if pause_after > 0:
        page.wait_for_timeout(int(pause_after * 1000))


def convert_webm_to_mp4(webm_path: Path, mp4_path: Path, width: int, height: int, fps: int = 25):
    ffmpeg = find_ffmpeg()
    mp4_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="haqi_mp4_") as tmpdir:
        frames_dir = Path(tmpdir) / "frames"
        frames_dir.mkdir(parents=True, exist_ok=True)
        # Decode VP8 webm cleanly at exact frame rate into PNG frames (Playwright's ffmpeg has scale, not fps filter)
        cmd = [
            ffmpeg,
            "-y",
            "-i",
            str(webm_path),
            "-r",
            str(fps),
            "-vf",
            f"scale={width}:{height}:flags=lanczos",
            str(frames_dir / "frame_%06d.png"),
        ]
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"ffmpeg decode failed:\n{res.stderr}")

        swift_file = Path(tmpdir) / "encode_mp4.swift"
        swift_file.write_text(SWIFT_MP4_ENCODER, encoding="utf-8")
        enc = subprocess.run(
            ["swift", str(swift_file), str(frames_dir), str(mp4_path), str(fps), str(width), str(height)],
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
        )
        if enc.returncode != 0:
            raise RuntimeError(f"Swift AVAssetWriter encode failed:\n{enc.stderr}")
        return enc.stdout.strip()


def record_demo(out_mp4: Path, frames_dir: Path, width: int = 1280, height: int = 720, fps: int = 25, hero_name: str = "小星"):
    frames_dir.mkdir(parents=True, exist_ok=True)
    server, port = start_local_server()
    base_url = f"http://127.0.0.1:{port}/Haqi.html?assets=local"
    timeline = []
    console_errors = []
    page_errors = []
    started = time.monotonic()

    def snap(page, label):
        elapsed = round(time.monotonic() - started, 2)
        idx = len(timeline) + 1
        fname = f"{idx:02d}_{label}.png"
        fpath = frames_dir / fname
        page.screenshot(path=str(fpath))
        timeline.append({"step": idx, "t": elapsed, "label": label, "file": str(fpath)})
        print(f"[{elapsed:5.2f}s] snap {fname}", flush=True)

    video_tmp = Path(tempfile.mkdtemp(prefix="haqi_webm_"))
    webm_file = None

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                viewport={"width": width, "height": height},
                record_video_dir=str(video_tmp),
                record_video_size={"width": width, "height": height},
                locale="zh-CN",
            )
            page = context.new_page()
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on(
                "console",
                lambda msg: console_errors.append(msg.text) if msg.type == "error" else None,
            )

            # 1. Load fresh game (brand-new user, zero save)
            page.goto(base_url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_selector(".entry-screen", state="visible", timeout=20000)
            page.wait_for_timeout(1200)
            snap(page, "01_title_entry")

            # Choose guest mode if account-choice screen is shown
            guest_btn = page.locator("button:has-text('本地访客')")
            if guest_btn.count() > 0 and guest_btn.first.is_visible():
                smooth_click(page, guest_btn.first, pause_before=0.35, pause_after=0.5)

            # Step 1: Enter hero name
            name_input = page.locator("#hero-name")
            name_input.wait_for(state="visible", timeout=15000)
            snap(page, "02_create_name")
            smooth_click(page, name_input, pause_before=0.2, pause_after=0.15)
            name_input.fill("")
            name_input.type(hero_name, delay=90)
            page.wait_for_timeout(450)
            next_btn = page.locator(".character-form button[type='submit'], .character-form button.primary").last
            smooth_click(page, next_btn, pause_before=0.25, pause_after=0.6)

            # Step 2: Pick starter dragon
            page.wait_for_selector(".companion-scene", state="visible", timeout=10000)
            page.wait_for_timeout(800)
            snap(page, "03_create_pet")
            next_btn = page.locator(".character-form button[type='submit'], .character-form button.primary").last
            smooth_click(page, next_btn, pause_before=0.3, pause_after=0.7)

            # Step 3: Pick Fire school & enter Magic Camp!
            page.wait_for_selector(".school-step", state="visible", timeout=10000)
            page.wait_for_timeout(900)
            snap(page, "04_create_school")
            start_btn = page.locator(".character-form button[type='submit'], .character-form button.primary").last
            smooth_click(page, start_btn, pause_before=0.3, pause_after=1.0)

            # 2. First arrival in Magic Camp! Clean entry straight into the living social plaza (zero blocking modals!)
            page.wait_for_selector("#hud:not([hidden])", state="visible", timeout=20000)
            page.wait_for_timeout(1600)
            snap(page, "05_world_arrival")

            # Let bustling English AI plaza chatter & natural world routines play out cleanly!
            page.wait_for_timeout(1800)
            snap(page, "06_plaza_bustling_and_invite")

            # Walk gently south toward the visible Plaza Open Battle Ring WITHOUT teaming first (staying solo!)
            smooth_click_point(page, width * 0.50, height * 0.65, pause_before=0.2, pause_after=1.9)
            snap(page, "08_spectating_ambient_ring")

            # Click straight onto the glowing golden Plaza Open Battle Ring just below to step in & fight together!
            entered_battle = False
            ring_clicks = [
                (width * 0.51, height * 0.63),
                (width * 0.50, height * 0.68),
                (width * 0.48, height * 0.60),
                (width * 0.52, height * 0.74),
            ]
            for rx, ry in ring_clicks:
                if page.locator(".battle-layer.visible").count() > 0:
                    entered_battle = True
                    break
                smooth_click_point(page, rx, ry, pause_before=0.2, pause_after=1.8)
                if page.locator(".battle-layer.visible").count() > 0:
                    entered_battle = True
                    break

            if entered_battle:
                # 3. Active Open-World Battle!
                page.wait_for_selector(".battle-layer.visible .hand-card:not([hidden])", state="visible", timeout=15000)
                # Wait ~2.6s so proactive AI ally drop-in & turn bubbles happen naturally!
                page.wait_for_timeout(2600)
                snap(page, "09_battle_round1_clean")

                # Open the compact [💬 EN] bilingual command popover briefly & send "Hit together!"
                chat_trigger = page.locator("summary.open-ring-chat-trigger")
                if chat_trigger.count() > 0 and chat_trigger.first.is_visible():
                    smooth_click(page, chat_trigger.first, pause_before=0.25, pause_after=0.7)
                    snap(page, "10_battle_bilingual_menu")
                    cmd_btn = page.locator(".open-ring-cmd-btn:has-text('Hit together')")
                    if cmd_btn.count() == 0:
                        cmd_btn = page.locator(".open-ring-cmd-btn").first
                    if cmd_btn.count() > 0 and cmd_btn.first.is_visible():
                        smooth_click(page, cmd_btn.first, pause_before=0.3, pause_after=1.1)
                        snap(page, "11_battle_squad_callout")

                # Select a playable combo attack card!
                playable = page.locator(".hand-card:not([hidden]):not(.unavailable) .card-select")
                if playable.count() > 0:
                    # Prefer a high-impact card (火焰爆 / 火凤焚天 / 烈火术) if available
                    preferred = page.locator(
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='火焰爆'], "
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='火凤'], "
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='烈火魔光']"
                    )
                    target_card = preferred.first if preferred.count() > 0 else playable.first
                    smooth_click(page, target_card, pause_before=0.3, pause_after=0.8)
                    snap(page, "12_battle_card_selected")

                    # Click voluntary Golden Chant Enchantment (+12%)!
                    chant_btn = page.locator(".open-ring-chant-btn")
                    if chant_btn.count() > 0 and chant_btn.first.is_visible():
                        smooth_click(page, chant_btn.first, pause_before=0.35, pause_after=1.2)
                        snap(page, "13_battle_golden_enchanted")

                    # Cast spell! Click primary cast button ("对敌方施法" / "对自己施法")
                    cast_btn = page.locator(".battle-actions > button.primary:not([hidden])").first
                    if cast_btn.count() > 0 and cast_btn.is_visible():
                        smooth_click(page, cast_btn, pause_before=0.3, pause_after=0.5)
                        # Capture mid-cinematic cast!
                        page.wait_for_timeout(1200)
                        snap(page, "14_battle_cinematic_cast")
                        # Wait for full round resolution (player + AI allies + monster)
                        for _ in range(28):
                            if page.locator(".result-card").count() > 0:
                                break
                            if page.locator(".battle-layer:not(.battle-playing) .hand-card:not([hidden])").count() > 0:
                                break
                            page.wait_for_timeout(450)
                        page.wait_for_timeout(800)
                        snap(page, "15_battle_after_round1")

                # Play up to 2 more quick rounds to reach victory (or cleanly finish)
                for r in range(2, 5):
                    if page.locator(".result-card").count() > 0:
                        break
                    playable = page.locator(".hand-card:not([hidden]):not(.unavailable) .card-select")
                    if playable.count() == 0:
                        page.wait_for_timeout(700)
                        continue
                    # Pick big damage card if available
                    preferred = page.locator(
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='火凤'], "
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='火焰爆'], "
                        ".hand-card:not([hidden]):not(.unavailable) .card-select[aria-label*='烈火魔光']"
                    )
                    card_btn = preferred.first if preferred.count() > 0 else playable.first
                    smooth_click(page, card_btn, pause_before=0.2, pause_after=0.4)
                    chant_btn = page.locator(".open-ring-chant-btn")
                    if r == 2 and chant_btn.count() > 0 and chant_btn.first.is_visible():
                        smooth_click(page, chant_btn.first, pause_before=0.2, pause_after=0.45)
                    cast_btn = page.locator(".battle-actions > button.primary:not([hidden])").first
                    if cast_btn.count() > 0 and cast_btn.is_visible():
                        smooth_click(page, cast_btn, pause_before=0.15, pause_after=0.4)
                    else:
                        # Click enemy on canvas if multi-target
                        smooth_click_point(page, width * 0.72, height * 0.48, pause_before=0.15, pause_after=0.4)
                    for _ in range(30):
                        if page.locator(".result-card").count() > 0:
                            break
                        if page.locator(".battle-layer:not(.battle-playing) .hand-card:not([hidden])").count() > 0:
                            break
                        page.wait_for_timeout(450)

                if page.locator(".result-card").count() > 0:
                    page.wait_for_timeout(1200)
                    snap(page, "16_battle_victory")
                    cont_btn = page.locator(".result-card button.primary").first
                    if cont_btn.count() > 0 and cont_btn.is_visible():
                        smooth_click(page, cont_btn, pause_before=0.35, pause_after=1.6)
                else:
                    # Retreat cleanly if battle lasted >4 rounds
                    retreat_btn = page.locator(".battle-heading-actions button:has-text('撤退')").first
                    if retreat_btn.count() > 0 and retreat_btn.is_visible():
                        smooth_click(page, retreat_btn, pause_before=0.3, pause_after=1.5)

            # 4. Post-battle: non-team co-fighters push out separately to safe spots and act independently (NO duckling line!)
            page.wait_for_selector("#hud:not([hidden])", state="visible", timeout=15000)
            page.wait_for_timeout(1200)
            snap(page, "17_post_battle_dispersed_solo")

            # Wait ~2.4s & walk slightly east so viewer clearly sees co-fighters walking off independently on their own!
            smooth_click_point(page, width * 0.62, height * 0.52, pause_before=0.15, pause_after=2.2)
            snap(page, "18_cofighters_acting_independently")

            # Now explicitly choose to team up with 1 co-fighter via optional post-battle 组队 pill, then chat!
            invite_accept = page.locator(".open-ring-welcome-bar button.primary")
            if invite_accept.count() > 0 and invite_accept.first.is_visible():
                smooth_click(page, invite_accept.first, pause_before=0.25, pause_after=1.1)

            chat_pill = page.locator(".open-ring-companion-bar button")
            if chat_pill.count() > 0 and chat_pill.first.is_visible():
                smooth_click(page, chat_pill.first, pause_before=0.3, pause_after=0.9)
                chat_input = page.locator(".open-ring-companion-input")
                if chat_input.count() > 0 and chat_input.first.is_visible():
                    smooth_click(page, chat_input.first, pause_before=0.2, pause_after=0.15)
                    chat_input.first.type("wanna fight life scout?", delay=45)
                    page.wait_for_timeout(300)
                    send_btn = page.locator(".open-ring-send-btn")
                    smooth_click(page, send_btn.first, pause_before=0.2, pause_after=1.35)
                    snap(page, "19_explicit_buddy_boss_reply")
                    page.wait_for_timeout(2200)
                    snap(page, "20_heading_to_boss_explicit_duo")

            video = page.video
            context.close()
            if video:
                webm_file = Path(video.path())
            browser.close()
    finally:
        server.shutdown()

    if not webm_file or not webm_file.exists():
        raise RuntimeError("Playwright did not produce a recorded video file.")

    encode_info = convert_webm_to_mp4(webm_file, out_mp4, width, height, fps)
    shutil.rmtree(video_tmp, ignore_errors=True)

    manifest = {
        "mp4": str(out_mp4),
        "sizeBytes": out_mp4.stat().st_size,
        "width": width,
        "height": height,
        "fps": fps,
        "durationSec": round(time.monotonic() - started, 2),
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "timeline": timeline,
        "encodeInfo": encode_info,
    }
    manifest_path = frames_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDONE: {encode_info} ({out_mp4.stat().st_size / 1024 / 1024:.2f} MB)")
    print(f"Page errors: {len(page_errors)}, Console errors: {len(console_errors)}")
    print(f"Manifest: {manifest_path}")
    return manifest


def main():
    parser = argparse.ArgumentParser(description="Record a new-user gameplay MP4 demo for MagicHaqi.")
    parser.add_argument("--out", default="tmp/demo/new_user_demo.mp4", help="Output MP4 path")
    parser.add_argument("--frames-dir", default="tmp/demo/frames", help="Directory for labeled review keyframes")
    parser.add_argument("--width", type=int, default=1280, help="Viewport/video width")
    parser.add_argument("--height", type=int, default=720, help="Viewport/video height")
    parser.add_argument("--fps", type=int, default=25, help="Output MP4 frame rate")
    parser.add_argument("--name", default="小星", help="New hero name")
    args = parser.parse_args()

    out_mp4 = Path(args.out)
    if not out_mp4.is_absolute():
        out_mp4 = REPO_ROOT / out_mp4
    frames_dir = Path(args.frames_dir)
    if not frames_dir.is_absolute():
        frames_dir = REPO_ROOT / frames_dir

    record_demo(out_mp4, frames_dir, width=args.width, height=args.height, fps=args.fps, hero_name=args.name)


if __name__ == "__main__":
    main()
