from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from sqlalchemy import select

import app.services.demo_reset_scheduler as scheduler
from app.core.db import SessionLocal
from app.models.audit import AuditEvent

BRUSSELS = "Europe/Brussels"


def _utc(value: str) -> datetime:
    return datetime.fromisoformat(value).astimezone(UTC)


def test_reset_is_not_due_before_the_local_reset_hour():
    # 03:59 Brussels summer time.
    now = _utc("2026-10-22T01:59:00+00:00")
    assert not scheduler.nightly_reset_due(now, None, hour=4, timezone=BRUSSELS)


def test_reset_is_due_after_the_local_hour_when_the_last_reset_was_yesterday():
    now = _utc("2026-10-22T02:05:00+00:00")  # 04:05 Brussels (CEST)
    yesterday = _utc("2026-10-21T02:01:00+00:00")
    assert scheduler.nightly_reset_due(now, yesterday, hour=4, timezone=BRUSSELS)
    assert scheduler.nightly_reset_due(now, None, hour=4, timezone=BRUSSELS)


def test_reset_is_not_repeated_once_it_ran_tonight():
    now = _utc("2026-10-22T09:00:00+00:00")
    tonight = _utc("2026-10-22T02:01:00+00:00")
    assert not scheduler.nightly_reset_due(now, tonight, hour=4, timezone=BRUSSELS)


def test_reset_hour_follows_brussels_winter_time():
    # After the switch to CET, 04:00 Brussels is 03:00 UTC.
    assert not scheduler.nightly_reset_due(
        _utc("2026-11-02T02:59:00+00:00"), None, hour=4, timezone=BRUSSELS
    )
    assert scheduler.nightly_reset_due(
        _utc("2026-11-02T03:00:00+00:00"), None, hour=4, timezone=BRUSSELS
    )


def test_nightly_check_rebuilds_the_demo_once_as_a_system_actor(monkeypatch):
    monkeypatch.setattr(scheduler.settings, "demo_reset_cooldown_seconds", 0)
    now = datetime.now(UTC)
    monkeypatch.setattr(
        scheduler.settings, "demo_nightly_reset_hour", now.astimezone(ZoneInfo(BRUSSELS)).hour
    )

    # Pretend the demo was never reset, so tonight's run is due.
    with monkeypatch.context() as never_reset:
        never_reset.setattr(scheduler, "last_demo_reset_at", lambda _db: None)
        assert scheduler.run_nightly_reset_check(now) is True

    with SessionLocal() as db:
        latest = db.scalar(
            select(AuditEvent)
            .where(AuditEvent.action == "demo_reset")
            .order_by(AuditEvent.occurred_at.desc())
            .limit(1)
        )
    assert latest is not None
    assert latest.actor_type == "system"
    assert latest.actor_label == scheduler.NIGHTLY_RESET_ACTOR
    assert latest.metadata_json["scenario_integrity"]["all_ready"] is True

    # The reset that just ran counts for tonight: another replica's check is a no-op.
    assert scheduler.run_nightly_reset_check(now) is False
