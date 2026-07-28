#!/usr/bin/env python3
"""
tracker_ai.py — the AI layer on top of the progress + documentation tracker.

Goal (AGU-5): make the tracker "independent" by giving the CEO, on demand:
  1. an auto-generated status summary,
  2. slippage / staleness flags surfaced from real tracker data, and
  3. drafted / updated documentation derived from the work items.

Design notes
------------
* Data source is pluggable. Today the *real* tracker is the company's live
  Paperclip board, so the default adapter reads issues straight from the
  Paperclip API. It also accepts a generic JSON export (`--from-json`) so it
  drops straight onto tracker v0 (AGU-4) once that ships its own store.
* The narrative summary and doc drafting use Claude when ANTHROPIC_API_KEY is
  set, and fall back to a deterministic, rule-based writer when it is not — so
  the CEO always gets output, key or no key.

Usage
-----
  python3 tracker_ai.py report            # full status report -> stdout
  python3 tracker_ai.py report --out FILE  # ... and write markdown to FILE
  python3 tracker_ai.py slippage           # just the slippage flags
  python3 tracker_ai.py docs --out-dir DIR # draft docs from work items
  python3 tracker_ai.py --from-json export.json report
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys
import urllib.request
import urllib.error

# ----------------------------------------------------------------------------
# Config / clock
# ----------------------------------------------------------------------------

STALE_DAYS = int(os.environ.get("TRACKER_STALE_DAYS", "5"))
LONG_WIP_DAYS = int(os.environ.get("TRACKER_LONG_WIP_DAYS", "10"))


def now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def parse_ts(value):
    if not value:
        return None
    try:
        return dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None


def age_days(value) -> float | None:
    ts = parse_ts(value)
    if ts is None:
        return None
    return (now() - ts).total_seconds() / 86400.0


# ----------------------------------------------------------------------------
# Data source adapters -> normalized work items
# ----------------------------------------------------------------------------
# A normalized work item is a dict with at least:
#   id, identifier, title, description, status, priority, owner,
#   created_at, updated_at, target_date, blocked (bool), parent_id


def _norm_from_paperclip(raw: dict) -> dict:
    return {
        "id": raw.get("id"),
        "identifier": raw.get("identifier") or raw.get("id"),
        "title": raw.get("title") or "(untitled)",
        "description": raw.get("description") or "",
        "status": (raw.get("status") or "unknown").lower(),
        "priority": raw.get("priority") or "none",
        "owner": raw.get("assigneeAgentName")
        or raw.get("executionAgentNameKey")
        or ("agent" if raw.get("assigneeAgentId") else None)
        or ("user" if raw.get("assigneeUserId") else "unassigned"),
        "created_at": raw.get("createdAt"),
        "updated_at": raw.get("updatedAt") or raw.get("createdAt"),
        "completed_at": raw.get("completedAt"),
        "target_date": raw.get("targetDate") or raw.get("dueDate"),
        "blocked": bool((raw.get("blockedBy") or [])) or raw.get("status") == "blocked",
        "parent_id": raw.get("parentId"),
    }


def _norm_generic(raw: dict) -> dict:
    """Best-effort mapping for a tracker v0 JSON export with snake/camel keys."""

    def g(*keys, default=None):
        for k in keys:
            if k in raw and raw[k] is not None:
                return raw[k]
        return default

    return {
        "id": g("id"),
        "identifier": g("identifier", "key", "id"),
        "title": g("title", "name", default="(untitled)"),
        "description": g("description", "body", default=""),
        "status": str(g("status", "state", default="unknown")).lower(),
        "priority": g("priority", default="none"),
        "owner": g("owner", "assignee", "assigneeName", default="unassigned"),
        "created_at": g("created_at", "createdAt"),
        "updated_at": g("updated_at", "updatedAt", "created_at", "createdAt"),
        "completed_at": g("completed_at", "completedAt"),
        "target_date": g("target_date", "targetDate", "due_date", "dueDate"),
        "blocked": bool(g("blocked", default=False)),
        "parent_id": g("parent_id", "parentId"),
    }


def load_from_paperclip() -> list[dict]:
    base = (os.environ.get("PAPERCLIP_API_URL") or "").rstrip("/")
    if base.endswith("/api"):
        base = base[: -len("/api")]
    key = os.environ.get("PAPERCLIP_API_KEY")
    company = os.environ.get("PAPERCLIP_COMPANY_ID")
    if not (base and key and company):
        raise RuntimeError(
            "Paperclip env not set (PAPERCLIP_API_URL / API_KEY / COMPANY_ID). "
            "Use --from-json to read a tracker export instead."
        )
    url = f"{base}/api/companies/{company}/issues"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode())
    items = data if isinstance(data, list) else data.get("issues", data.get("items", []))
    return [_norm_from_paperclip(i) for i in items]


def load_from_json(path: str) -> list[dict]:
    with open(path) as fh:
        data = json.load(fh)
    items = data if isinstance(data, list) else data.get("issues", data.get("items", []))
    return [_norm_generic(i) for i in items]


# ----------------------------------------------------------------------------
# Slippage detection
# ----------------------------------------------------------------------------

OPEN_STATUSES = {"in_progress", "in_review", "blocked", "todo", "backlog", "open", "unknown"}
DONE_STATUSES = {"done", "completed", "closed", "cancelled"}


def detect_slippage(items: list[dict]) -> list[dict]:
    """Return flags, most severe first. Each flag: {item, kind, severity, detail}."""
    flags: list[dict] = []
    for it in items:
        status = it["status"]
        if status in DONE_STATUSES:
            continue
        updated_age = age_days(it["updated_at"])
        created_age = age_days(it["created_at"])

        # Blocked work is the most urgent.
        if it["blocked"] or status == "blocked":
            flags.append(
                {
                    "item": it,
                    "kind": "blocked",
                    "severity": 3,
                    "detail": "Work item is blocked and cannot progress.",
                }
            )

        # Overdue target date.
        if it["target_date"]:
            td = parse_ts(it["target_date"])
            if td and td < now():
                overdue = (now() - td).days
                flags.append(
                    {
                        "item": it,
                        "kind": "overdue",
                        "severity": 3,
                        "detail": f"Past target date by {overdue}d.",
                    }
                )

        # Stale: open but untouched.
        if status in OPEN_STATUSES and updated_age is not None and updated_age >= STALE_DAYS:
            flags.append(
                {
                    "item": it,
                    "kind": "stale",
                    "severity": 2,
                    "detail": f"No update in {updated_age:.0f}d (threshold {STALE_DAYS}d).",
                }
            )

        # Long-running WIP: in progress far longer than expected.
        if status == "in_progress" and created_age is not None and created_age >= LONG_WIP_DAYS:
            flags.append(
                {
                    "item": it,
                    "kind": "long_wip",
                    "severity": 1,
                    "detail": f"In progress for {created_age:.0f}d.",
                }
            )

        # Unassigned but active.
        if status in {"in_progress", "in_review"} and it["owner"] in (None, "unassigned"):
            flags.append(
                {
                    "item": it,
                    "kind": "unowned",
                    "severity": 1,
                    "detail": "Active work item has no owner.",
                }
            )

    flags.sort(key=lambda f: (-f["severity"], f["item"]["identifier"]))
    return flags


# ----------------------------------------------------------------------------
# Status roll-up
# ----------------------------------------------------------------------------


def rollup(items: list[dict]) -> dict:
    by_status: dict[str, int] = {}
    by_owner: dict[str, dict[str, int]] = {}
    for it in items:
        by_status[it["status"]] = by_status.get(it["status"], 0) + 1
        o = it["owner"] or "unassigned"
        by_owner.setdefault(o, {"open": 0, "done": 0})
        if it["status"] in DONE_STATUSES:
            by_owner[o]["done"] += 1
        else:
            by_owner[o]["open"] += 1

    total = len(items)
    done = sum(v for k, v in by_status.items() if k in DONE_STATUSES)
    return {
        "total": total,
        "done": done,
        "open": total - done,
        "pct_done": round(100 * done / total) if total else 0,
        "by_status": dict(sorted(by_status.items(), key=lambda kv: -kv[1])),
        "by_owner": by_owner,
    }


# ----------------------------------------------------------------------------
# Narrative (Claude when available, deterministic otherwise)
# ----------------------------------------------------------------------------


def _claude_narrative(prompt: str) -> str | None:
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        return None
    body = json.dumps(
        {
            "model": os.environ.get("TRACKER_MODEL", "claude-sonnet-5"),
            "max_tokens": 1024,
            "messages": [{"role": "user", "content": prompt}],
        }
    ).encode()
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages",
        data=body,
        headers={
            "x-api-key": key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            data = json.loads(resp.read().decode())
        return "".join(b.get("text", "") for b in data.get("content", [])).strip()
    except (urllib.error.URLError, KeyError, ValueError):
        return None


def narrative_summary(items: list[dict], stats: dict, flags: list[dict]) -> str:
    facts = {
        "totals": {k: stats[k] for k in ("total", "open", "done", "pct_done")},
        "by_status": stats["by_status"],
        "top_flags": [
            {"id": f["item"]["identifier"], "kind": f["kind"], "detail": f["detail"]}
            for f in flags[:8]
        ],
        "open_items": [
            {"id": it["identifier"], "title": it["title"], "status": it["status"]}
            for it in items
            if it["status"] not in DONE_STATUSES
        ][:20],
    }
    prompt = (
        "You are the company's tracking agent. Write a crisp 4-6 sentence status "
        "summary for the CEO from this tracker data. Lead with overall progress, "
        "then call out what is slipping and what needs a decision. Plain English, "
        "no fluff.\n\nDATA:\n" + json.dumps(facts, indent=2)
    )
    llm = _claude_narrative(prompt)
    if llm:
        return llm

    # Deterministic fallback.
    lines = []
    lines.append(
        f"Overall: {stats['done']}/{stats['total']} work items complete "
        f"({stats['pct_done']}%); {stats['open']} still open."
    )
    status_bits = ", ".join(f"{n} {s}" for s, n in stats["by_status"].items())
    lines.append(f"Breakdown by status: {status_bits}.")
    if flags:
        blocked = [f for f in flags if f["kind"] in ("blocked", "overdue")]
        stale = [f for f in flags if f["kind"] == "stale"]
        if blocked:
            lines.append(
                "Needs attention now: "
                + ", ".join(f"{f['item']['identifier']} ({f['kind']})" for f in blocked[:5])
                + "."
            )
        if stale:
            lines.append(
                "Going stale: "
                + ", ".join(f"{f['item']['identifier']}" for f in stale[:5])
                + f" — untouched ≥{STALE_DAYS}d."
            )
    else:
        lines.append("No slippage flags: everything open is fresh and moving.")
    return " ".join(lines)


# ----------------------------------------------------------------------------
# Report / docs rendering
# ----------------------------------------------------------------------------


def render_report(items: list[dict]) -> str:
    stats = rollup(items)
    flags = detect_slippage(items)
    stamp = now().strftime("%Y-%m-%d %H:%M UTC")

    out = []
    out.append(f"# Company Status Summary\n\n_Auto-generated by the tracker AI layer · {stamp}_\n")
    out.append("## For the CEO\n")
    out.append(narrative_summary(items, stats, flags) + "\n")

    out.append("## Progress at a glance\n")
    out.append(f"- **{stats['pct_done']}% complete** — {stats['done']} of {stats['total']} items done, {stats['open']} open")
    for s, n in stats["by_status"].items():
        out.append(f"- {n} × `{s}`")
    out.append("")

    out.append("## ⚠️ Slippage & staleness flags\n")
    if not flags:
        out.append("_None. All open work is fresh, owned, and unblocked._\n")
    else:
        sev_label = {3: "🔴 High", 2: "🟠 Medium", 1: "🟡 Low"}
        out.append("| Sev | Item | Title | Flag | Detail |")
        out.append("|---|---|---|---|---|")
        for f in flags:
            it = f["item"]
            out.append(
                f"| {sev_label.get(f['severity'], f['severity'])} | `{it['identifier']}` | "
                f"{it['title'][:50]} | {f['kind']} | {f['detail']} |"
            )
        out.append("")

    out.append("## Open work by owner\n")
    for owner, c in sorted(stats["by_owner"].items(), key=lambda kv: -kv[1]["open"]):
        out.append(f"- **{owner}** — {c['open']} open, {c['done']} done")
    out.append("")

    out.append("## All work items\n")
    out.append("| Item | Status | Owner | Title |")
    out.append("|---|---|---|---|")
    for it in sorted(items, key=lambda i: i["identifier"]):
        out.append(f"| `{it['identifier']}` | {it['status']} | {it['owner']} | {it['title'][:60]} |")
    out.append("")
    return "\n".join(out)


def draft_docs(items: list[dict], out_dir: str) -> list[str]:
    """Draft/update a documentation set from the work items."""
    os.makedirs(out_dir, exist_ok=True)
    written = []

    # 1. A living project overview doc synthesized from items.
    overview = ["# Project Documentation (auto-drafted)\n"]
    overview.append(f"_Drafted from {len(items)} work items · {now().strftime('%Y-%m-%d')}_\n")
    overview.append("## What we're building\n")
    for it in sorted(items, key=lambda i: i["identifier"]):
        desc = (it["description"] or "").strip().replace("\n", " ")
        overview.append(f"### {it['identifier']} — {it['title']}")
        overview.append(f"*Status:* {it['status']} · *Owner:* {it['owner']}\n")
        overview.append((desc[:500] + ("…" if len(desc) > 500 else "")) if desc else "_No description yet._")
        overview.append("")
    p = os.path.join(out_dir, "project-overview.md")
    with open(p, "w") as fh:
        fh.write("\n".join(overview))
    written.append(p)

    # 2. A changelog / done-log.
    done = [it for it in items if it["status"] in DONE_STATUSES]
    log = ["# Delivered work log (auto-drafted)\n"]
    if done:
        for it in sorted(done, key=lambda i: i.get("completed_at") or ""):
            when = (it.get("completed_at") or "")[:10]
            log.append(f"- {when} — **{it['identifier']}** {it['title']}")
    else:
        log.append("_Nothing delivered yet._")
    p = os.path.join(out_dir, "delivered-log.md")
    with open(p, "w") as fh:
        fh.write("\n".join(log) + "\n")
    written.append(p)

    return written


# ----------------------------------------------------------------------------
# CLI
# ----------------------------------------------------------------------------


def load_items(args) -> list[dict]:
    if args.from_json:
        return load_from_json(args.from_json)
    return load_from_paperclip()


def main(argv=None):
    ap = argparse.ArgumentParser(description="AI layer over the progress tracker")
    ap.add_argument("--from-json", help="Read a tracker JSON export instead of the live board")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_rep = sub.add_parser("report", help="Full status report")
    p_rep.add_argument("--out", help="Also write markdown to this file")

    sub.add_parser("slippage", help="Print slippage flags only")

    p_sum = sub.add_parser("summary", help="One-paragraph CEO summary only")

    p_docs = sub.add_parser("docs", help="Draft docs from work items")
    p_docs.add_argument("--out-dir", default="docs", help="Where to write drafted docs")

    args = ap.parse_args(argv)
    items = load_items(args)

    if args.cmd == "report":
        report = render_report(items)
        if getattr(args, "out", None):
            with open(args.out, "w") as fh:
                fh.write(report)
            print(f"[wrote {args.out}]", file=sys.stderr)
        print(report)
    elif args.cmd == "summary":
        stats = rollup(items)
        flags = detect_slippage(items)
        print(narrative_summary(items, stats, flags))
    elif args.cmd == "slippage":
        flags = detect_slippage(items)
        if not flags:
            print("No slippage flags — all open work is fresh, owned, and unblocked.")
        for f in flags:
            it = f["item"]
            print(f"[sev {f['severity']}] {it['identifier']:<8} {f['kind']:<9} — {f['detail']} ({it['title'][:50]})")
    elif args.cmd == "docs":
        written = draft_docs(items, args.out_dir)
        for p in written:
            print(f"drafted {p}")


if __name__ == "__main__":
    main()
