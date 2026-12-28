"""Join two verified screen recordings at normal speed, with labels above the game."""
import argparse
import filecmp
import json
from pathlib import Path
import shutil
import subprocess
import tempfile


def probe(path):
    info = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
        "stream=width,height:format=duration", "-of", "json", path
    ])
    data = json.loads(info)
    if not data["streams"]:
        raise ValueError(f"没有视频画面 {path}")
    video = data["streams"][0]
    return (video["width"], video["height"]), float(data["format"]["duration"])


def compare(before, after, output, ranges=(None, None), notes=("", ""), font=None):
    if output.suffix.lower() != ".mp4" or output.exists():
        raise ValueError("请指定未使用的 MP4 文件名")
    if filecmp.cmp(before, after, shallow=False):
        raise ValueError("改前、改后不能使用同一份录像")
    (size, first), (other, second) = probe(before), probe(after)
    if size != other:
        raise ValueError("两段录制尺寸不同，请核对视口和方向")
    fonts = [font] if font else [
        Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"),
        Path("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
        Path("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"),
        Path("C:/Windows/Fonts/msyhbd.ttc"), Path("/System/Library/Fonts/PingFang.ttc"),
    ]
    chosen = next((p for p in fonts if p.is_file()), None)
    if not chosen:
        raise ValueError("请用 --font 指定中文字体文件")
    output.parent.mkdir(parents=True, exist_ok=True)
    width, height = size
    unit = max(14, min(width // 22, height // 12))
    bar = 3 * unit + unit % 2
    labels = [("改进前", "0xFFD189"), ("改进后", "0x80E8CA")]
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        work = Path(tmp).resolve()
        shutil.copyfile(chosen, work / "font.ttc")
        filters = []
        expected = 0
        for i, (label, color) in enumerate(labels):
            duration = (first, second)[i]
            start, end = ranges[i] or (0, duration)
            if not 0 <= start < end <= duration:
                raise ValueError(f"{label}区间超出原片，原片长 {duration:.2f} 秒")
            expected += end - start
            note = notes[i]
            if len(note) > width // unit - 7 or any(c in note for c in "\r\n"):
                raise ValueError(f"{label}说明过长，请缩短为一行")
            # Text files keep user-provided captions out of the filter syntax.
            (work / f"note{i}.txt").write_text(note, encoding="utf8")
            text = f"drawtext=fontfile=font.ttc:expansion=none:fontsize={unit}:y=({bar}-text_h)/2"
            filters.append(
                f"[{i}:v]setpts=PTS-STARTPTS,trim=start={start}:end={end},setpts=PTS-STARTPTS,"
                f"fps=30,setsar=1,pad=ceil(iw/2)*2:ceil(ih/2)*2+{bar}:0:{bar}:color=0x102D38,"
                f"drawbox=x=0:y=0:w=5:h={bar}:color={color}:t=fill,"
                f"{text}:x={unit}:fontcolor={color}:text={label},"
                f"{text}:x={unit*5}:fontcolor=white:textfile=note{i}.txt[v{i}]"
            )
        filters.append("[v0][v1]concat=n=2:v=1:a=0[out]")
        result = work / "video.mp4"
        subprocess.run([
            "ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", before.resolve(),
            "-i", after.resolve(), "-filter_complex", ";".join(filters), "-map", "[out]",
            "-an", "-c:v", "libx264", "-crf", "17", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", result,
        ], cwd=work, check=True)
        if abs(probe(result)[1] - expected) > 0.2:
            raise ValueError("成片时长与两段选区不符，请检查原片")
        subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i",
                        result, "-map", "0:v:0", "-f", "null", "-"], check=True)
        with result.open("rb") as source, output.open("xb") as dest:
            shutil.copyfileobj(source, dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("original", type=Path)
    parser.add_argument("revised", type=Path)
    parser.add_argument("output", type=Path)
    for side in ("before", "after"):
        parser.add_argument("--" + side, nargs=2, type=float, metavar=("START", "END"))
    parser.add_argument("--notes", nargs=2, default=("", ""), metavar=("BEFORE", "AFTER"))
    parser.add_argument("--font", type=Path)
    args = parser.parse_args()
    try:
        compare(args.original, args.revised, args.output, (args.before, args.after),
                args.notes, args.font)
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        parser.error(str(exc))
    print(args.output)
