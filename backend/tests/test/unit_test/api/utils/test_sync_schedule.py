import pytest

from api.utils.sync_schedule import cron_to_minutes, normalize_sync_schedule


def test_cron_interval_maps_to_existing_worker_frequency():
    assert cron_to_minutes("*/15 * * * *") == 15
    assert cron_to_minutes("0 */2 * * *") == 120
    assert cron_to_minutes("@daily") == 1440


def test_normalize_schedule_preserves_incremental_and_uses_cron():
    schedule, refresh_freq, prune_freq = normalize_sync_schedule(
        {"enabled": True, "cron": "*/30 * * * *", "incremental": False},
        refresh_freq=5,
        prune_freq=60,
    )

    assert schedule == {"enabled": True, "cron": "*/30 * * * *", "incremental": False}
    assert refresh_freq == 30
    assert prune_freq == 60


def test_normalize_schedule_rejects_unsupported_cron():
    with pytest.raises(ValueError, match="Unsupported cron expression"):
        normalize_sync_schedule({"enabled": True, "cron": "15 3 * * 1"})


def test_normalize_schedule_rejects_invalid_interval():
    with pytest.raises(ValueError, match="between"):
        normalize_sync_schedule({"enabled": True}, refresh_freq=0)
