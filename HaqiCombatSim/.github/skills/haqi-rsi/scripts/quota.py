"""Read subscription limits without starting a model turn or storing account data."""
import json
import subprocess
import time

WEEK_MINUTES = 7 * 24 * 60


def weekly_threshold(seconds_left):
    # Reserve the pro-rata share of the remaining week plus ten percentage points.
    return min(80, 100 * seconds_left / (WEEK_MINUTES * 60) + 10)


def abundant(result):
    limits = result["rateLimits"]
    if (result.get("ordinaryUsageAllowed") is False or limits.get("limitId") != "codex"
            or limits.get("rateLimitReachedType")):
        return False
    windows = [limits["primary"]]
    if limits.get("secondary") is not None:
        windows.append(limits["secondary"])
    now = time.time()
    weekly_seen = False
    for window in windows:
        used = window.get("usedPercent")
        reset = window.get("resetsAt")
        minutes = window.get("windowDurationMins")
        if (type(used) not in (int, float) or not 0 <= used <= 100
                or type(reset) not in (int, float) or type(minutes) is not int
                or not 0 < reset - now <= minutes * 60):
            return False
        threshold = 80
        if minutes == WEEK_MINUTES:
            weekly_seen = True
            threshold = weekly_threshold(reset - now)
        if 100 - used < threshold:
            return False
    return weekly_seen


def can_extend():
    try:
        # Keep stdin open until the response arrives. Bound startup and RPC together.
        with subprocess.Popen(
            ["timeout", "-k", "2s", "12s", "codex", "app-server", "--listen", "stdio://"],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True
        ) as proc:
            def send(**request):
                print(json.dumps(request), file=proc.stdin, flush=True)

            send(id=1, method="initialize", params={"clientInfo":{"name":"haqi_rsi","version":"1.0"}})
            for line in proc.stdout:
                message = json.loads(line)
                if message.get("id") == 1 and "result" in message:
                    send(method="initialized", params={})
                    send(id=2, method="account/rateLimits/read")
                elif message.get("id") == 2:
                    return abundant(message["result"])
    except (OSError, ValueError, AttributeError, KeyError, TypeError):
        pass
    return False
