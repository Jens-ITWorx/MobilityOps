"""Nightly rebuild of the shared public demo.

Seeded dates are shifted to the reset day, so a demo that is never reset slowly turns
into a museum: scenario bookings drift into the past and visitors' changes pile up. Every
API replica runs this loop; the shared reset lock and the "already reset tonight" check
make sure only one of them rebuilds the data per night.
"""

from __future__ import annotations

import logging
import threading
from datetime import UTC, datetime, time
from zoneinfo import ZoneInfo

from app.core.config import get_settings
from app.core.db import SessionLocal
from app.services.demo_reset import (
    DemoResetBusyError,
    DemoResetCoolingDownError,
    last_demo_reset_at,
    perform_demo_reset,
)

logger = logging.getLogger("mobilityops.demo_reset_scheduler")
settings = get_settings()

CHECK_INTERVAL_SECONDS = 300
NIGHTLY_RESET_ACTOR = "Nightly demo reset"
_stop_event = threading.Event()


def nightly_reset_due(
    now: datetime, last_reset_at: datetime | None, *, hour: int, timezone: str
) -> bool:
    """True once tonight's local reset time has passed and no reset happened since."""
    local_now = now.astimezone(ZoneInfo(timezone))
    scheduled = datetime.combine(local_now.date(), time(hour), tzinfo=ZoneInfo(timezone))
    if local_now < scheduled:
        return False
    return last_reset_at is None or last_reset_at < scheduled


def run_nightly_reset_check(now: datetime | None = None) -> bool:
    """Reset the demo when it is due. Returns whether this call performed the reset."""
    now = now or datetime.now(UTC)
    with SessionLocal() as db:
        due = nightly_reset_due(
            now,
            last_demo_reset_at(db),
            hour=settings.demo_nightly_reset_hour,
            timezone=settings.demo_timezone,
        )
        if not due:
            return False
        try:
            perform_demo_reset(db, actor_type="system", actor_label=NIGHTLY_RESET_ACTOR)
        except (DemoResetBusyError, DemoResetCoolingDownError):
            # Another replica (or a visitor) is resetting right now; that reset counts.
            return False
    logger.info("Nightly demo reset completed")
    return True


def _loop() -> None:
    while not _stop_event.is_set():
        try:
            run_nightly_reset_check()
        except Exception:  # noqa: BLE001
            logger.exception("Nightly demo reset check failed")
        _stop_event.wait(CHECK_INTERVAL_SECONDS)


def start_nightly_demo_reset() -> None:
    if not (
        settings.mobilityops_demo_mode
        and settings.demo_allow_reset
        and settings.demo_nightly_reset_hour >= 0
    ):
        return
    _stop_event.clear()
    thread = threading.Thread(target=_loop, name="nightly-demo-reset", daemon=True)
    thread.start()


def stop_nightly_demo_reset() -> None:
    _stop_event.set()
