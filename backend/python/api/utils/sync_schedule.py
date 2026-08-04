"""Validation helpers for connector schedules.

The connector worker currently schedules by minute intervals.  This module
accepts the UI's optional cron field, translates the supported interval forms
to those existing fields, and rejects expressions that would otherwise look
saved but never execute.
"""

from __future__ import annotations

import re
from typing import Any


MIN_SCHEDULE_MINUTES = 1
MAX_SCHEDULE_MINUTES = 30 * 24 * 60


def _bounded_minutes(value: Any, field: str, default: int) -> int:
    try:
        minutes = int(value if value is not None else default)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{field} must be a whole number of minutes.") from exc
    if not MIN_SCHEDULE_MINUTES <= minutes <= MAX_SCHEDULE_MINUTES:
        raise ValueError(f"{field} must be between {MIN_SCHEDULE_MINUTES} and {MAX_SCHEDULE_MINUTES} minutes.")
    return minutes


def cron_to_minutes(expression: str) -> int:
    """Convert the safe interval subset supported by the existing scheduler."""
    value = expression.strip().lower()
    aliases = {"@hourly": 60, "@daily": 24 * 60}
    if value in aliases:
        return aliases[value]

    match = re.fullmatch(r"\*/(\d+)\s+\*\s+\*\s+\*\s+\*", value)
    if match:
        return _bounded_minutes(match.group(1), "cron interval", 60)

    match = re.fullmatch(r"0\s+\*/(\d+)\s+\*\s+\*\s+\*", value)
    if match:
        return _bounded_minutes(int(match.group(1)) * 60, "cron interval", 60)

    if value in {"0 0 * * *", "@midnight"}:
        return 24 * 60

    raise ValueError("Unsupported cron expression. Use */N * * * *, 0 */N * * * *, @hourly, or @daily.")


def normalize_sync_schedule(value: Any, refresh_freq: Any = 60, prune_freq: Any = 60) -> tuple[dict[str, Any], int, int]:
    """Return normalized schedule config and the worker's minute intervals."""
    if value is None:
        value = {}
    if not isinstance(value, dict):
        raise ValueError("sync_schedule must be an object.")

    schedule = dict(value)
    enabled = schedule.get("enabled", True)
    if not isinstance(enabled, bool):
        raise ValueError("sync_schedule.enabled must be a boolean.")

    cron = str(schedule.get("cron") or "").strip()
    if cron:
        refresh_minutes = cron_to_minutes(cron)
    else:
        refresh_minutes = _bounded_minutes(refresh_freq, "refresh_freq", 60)
    prune_minutes = _bounded_minutes(prune_freq, "prune_freq", refresh_minutes)

    incremental = schedule.get("incremental", True)
    if not isinstance(incremental, bool):
        raise ValueError("sync_schedule.incremental must be a boolean.")

    schedule.update({"enabled": enabled, "cron": cron, "incremental": incremental})
    return schedule, refresh_minutes, prune_minutes
