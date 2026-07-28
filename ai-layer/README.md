# Tracker AI Layer (AGU-5)

The AI layer that makes the progress tracker *independent*: it reads real work-item
data and gives the CEO, on demand, three things —

1. **Auto status summary** — a plain-English roll-up of where the company stands.
2. **Slippage / staleness flags** — surfaces what is blocked, overdue, stale, or unowned.
3. **Doc drafting** — drafts/updates project documentation straight from the work items.

## Data source

It's pluggable. Today the *real* tracker is the live Paperclip board, so by default it
reads issues from the Paperclip API (`PAPERCLIP_API_URL`, `PAPERCLIP_API_KEY`,
`PAPERCLIP_COMPANY_ID`). It also reads a generic JSON export via `--from-json`, so it drops
straight onto **tracker v0 (AGU-4)** once that ships its own store — no code change needed,
just point it at the export.

## Usage

```bash
python3 tracker_ai.py report                 # full status report (summary + flags + tables)
python3 tracker_ai.py report --out FILE.md   # ... and save markdown
python3 tracker_ai.py summary                # one-paragraph CEO summary only
python3 tracker_ai.py slippage               # slippage flags only
python3 tracker_ai.py docs --out-dir DIR     # draft docs from work items
python3 tracker_ai.py --from-json export.json report   # run against a tracker v0 export
```

## Slippage rules

| Flag | Severity | Fires when |
|---|---|---|
| `blocked` | 🔴 high | item is blocked / has open blockers |
| `overdue` | 🔴 high | past its target date |
| `stale` | 🟠 med | open and untouched ≥ `TRACKER_STALE_DAYS` (default 5) |
| `long_wip` | 🟡 low | in progress ≥ `TRACKER_LONG_WIP_DAYS` (default 10) |
| `unowned` | 🟡 low | active but no owner |

Thresholds are env-tunable: `TRACKER_STALE_DAYS`, `TRACKER_LONG_WIP_DAYS`.

## Narrative quality

The CEO summary and doc drafting use Claude when `ANTHROPIC_API_KEY` is set
(`TRACKER_MODEL`, default `claude-sonnet-5`), and fall back to a deterministic rule-based
writer when it isn't — so output is produced key or no key. No external deps; standard
library only.

## Files

- `tracker_ai.py` — the tool.
- `status-report.md` — a report generated from the live board (sample output).
- `drafted-docs/` — docs auto-drafted from the current work items.
- `fixture.json` — a self-test fixture that exercises every slippage rule.
