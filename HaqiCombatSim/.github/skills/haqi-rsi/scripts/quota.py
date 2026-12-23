"""Read subscription limits without starting a model turn or storing account data."""
import json
import math
import subprocess
import time

WEEK_MINUTES = 7 * 24 * 60


def weekly_threshold(seconds_left):
    # Reserve the pro-rata share of the remaining week plus ten percentage points.
    return min(80, 100 * seconds_left / (WEEK_MINUTES * 60) + 10)


def _window_valid(window, now):
    if not isinstance(window, dict):
        return False
    used, reset, minutes = (window.get(k) for k in ("usedPercent", "resetsAt", "windowDurationMins"))
    return (type(used) in (int, float) and 0 <= used <= 100
            and type(reset) in (int, float) and type(minutes) is int
            and 0 < reset - now <= minutes * 60)


def exhausted(result):
    """Require affirmative evidence. A spent subscription may still have credits."""
    limits = result.get("rateLimits") or {}
    if limits.get("limitId") != "codex" or result.get("ordinaryUsageAllowed") is True:
        return False
    reason = limits.get("rateLimitReachedType")
    if reason in ("workspace_owner_credits_depleted", "workspace_member_credits_depleted",
                  "workspace_owner_usage_limit_reached", "workspace_member_usage_limit_reached"):
        return True
    credits = limits.get("credits") or {}
    if credits.get("unlimited") is True:
        return False
    balance = credits.get("balance")
    if balance is not None:
        try:
            value = float(balance)
        except (TypeError, ValueError, OverflowError):
            return False
        if not math.isfinite(value) or value > 0:
            return False
    elif credits.get("hasCredits") is True:
        return False
    if result.get("ordinaryUsageAllowed") is False or reason == "rate_limit_reached":
        return True
    now = time.time()
    return any(_window_valid(w, now) and w["usedPercent"] == 100
               for w in (limits.get("primary"), limits.get("secondary")))


def abundant(result):
    limits = result.get("rateLimits") or {}
    if (result.get("ordinaryUsageAllowed") is False or limits.get("limitId") != "codex"
            or limits.get("rateLimitReachedType")):
        return False
    windows = [limits.get("primary")]
    if limits.get("secondary") is not None:
        windows.append(limits["secondary"])
    now = time.time()
    weekly_seen = False
    for window in windows:
        if not _window_valid(window, now):
            return False
        used = window.get("usedPercent")
        reset = window.get("resetsAt")
        minutes = window.get("windowDurationMins")
        threshold = 80
        if minutes == WEEK_MINUTES:
            weekly_seen = True
            threshold = weekly_threshold(reset - now)
        if 100 - used < threshold:
            return False
    return weekly_seen


def read_limits():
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
                    result = message["result"]
                    limits = result.get("rateLimits")
                    if isinstance(limits, dict) and isinstance(limits.get("credits") or {}, dict):
                        return result
                    break
    except (OSError, ValueError, AttributeError, KeyError, TypeError):
        pass
    return {}
