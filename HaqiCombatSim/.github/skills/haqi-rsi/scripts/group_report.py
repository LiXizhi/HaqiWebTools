"""DingTalk delivery for one verified Haqi cycle. Only the supervisor sends."""
import json
import subprocess
import time
import uuid

GROUP = "玩学研发群"


def read(path):
    return json.loads(path.read_text())


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def call(directory, name, *args):
    # Keep potentially sensitive IDs and diagnostics out of the journal.
    with (directory / (name + ".err")).open("w") as err:
        result = subprocess.run(["dws", *args], cwd=directory, stdout=subprocess.PIPE,
                                stderr=err, timeout=180)
    if name not in ("profiles", "self", "group"):
        (directory / (name + ".json")).write_bytes(result.stdout)
    require(result.returncode == 0, name + " 调用失败")
    return json.loads(result.stdout)


def verify_target(directory, target):
    profile = target["profile"]
    require(call(directory, "profiles", "profile", "list")["currentProfile"] == profile,
            "当前账号已切换")
    identity = call(directory, "self", "contact", "user", "get-self", "--profile", profile)
    [user] = identity["result"]
    employee = user["orgEmployeeModel"]
    require(identity["success"] and employee["corpId"] + ":" + employee["userId"] == profile,
            "账号与已核验身份不符")
    groups = call(directory, "group", "chat", "+chat-search", "--query", GROUP,
                  "--page-all", "--page-limit", "5", "--profile", profile)
    matches = [g["openConversationId"] for g in groups["chats"]
               if (g.get("title") or g.get("name")) == GROUP]
    require(groups["complete"] and matches == [target["chat"]], "群名不唯一或群已变更")


def check_video(directory, chat):
    status = read(directory / "video-status.json")
    ref = status["messageRef"]
    [message] = read(directory / "video-check.json")["messages"]
    return (status["result"]["sendStatus"] == "SUCCESS"
            and ref["openConversationId"] == message["conversationId"] == chat
            and ref["openMessageId"] and ref["openMessageId"] == message["messageId"]
            and (message.get("msgType") == "video" or any(
                item.get("name") == "highlight.mp4" for item in message.get("resourceRefs", []))))


def confirmed(folder):
    directory = folder / "final-report"
    try:
        chat = read(folder.parent / "ding-target.json")["chat"]
        receipt = read(directory / "text.json")
        return (receipt["deliveryStatus"] == "delivered" and receipt["conversationId"] == chat
                and bool(receipt["openMessageId"]) and check_video(directory, chat))
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return False


def validate_video(video):
    subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", video,
                    "-map", "0:v:0", "-f", "null", "-"], check=True, timeout=120)


def deliver(folder, ready):
    directory = folder / "final-report"
    video, summary = directory / "highlight.mp4", directory / "summary.txt"
    require(directory.resolve() == directory and video.is_file() and not video.is_symlink()
            and summary.is_file() and not summary.is_symlink(), "缺少本轮成片或总结")
    text = summary.read_text().strip()
    require(0 < len(text) <= 600, "请准备简短中文总结")
    validate_video(video)
    target = read(folder.parent / "ding-target.json")
    verify_target(directory, target)
    profile, chat = target["profile"], target["chat"]
    send = ("chat", "+messages-send", "--as", "user", "--profile", profile,
            "--chat-id", chat, "--yes", "--idempotency-key")
    # Check again after rendering/identity queries. An interrupted send must never replay.
    require(ready(), "迭代或验收状态已变更")
    (folder / "report-started").touch(exist_ok=False)
    keys = {part: str(uuid.uuid4()) for part in ("video", "text")}
    for part, key in keys.items():
        (directory / (part + ".uuid")).write_text(key + "\n")
    video_send = call(directory, "video", *send, keys["video"], "--msg-type", "video",
                      "--file", "./highlight.mp4")
    task = video_send["sendReceipt"]["openTaskId"]
    for delay in (0, 2, 4, 8, 15):
        time.sleep(delay)
        status = call(directory, "video-status", "chat", "+messages-query-send-status",
                      "--profile", profile, "--open-task-id", task)
        if status["result"]["sendStatus"] == "SUCCESS":
            break
    require(status["result"]["sendStatus"] == "SUCCESS"
            and status["messageRef"]["openConversationId"] == chat, "视频投递待核对")
    call(directory, "video-check", "chat", "+messages-mget", "--profile", profile,
         "--msg-ids", status["messageRef"]["openMessageId"], "--no-reactions", "--no-threads")
    require(check_video(directory, chat), "未查到对应群视频")
    call(directory, "text", *send, keys["text"], "--text", text, "--wait-delivery")
    require(confirmed(folder), "文字回执待核对")
    (folder / "reported").touch()
