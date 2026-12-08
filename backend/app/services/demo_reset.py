"""The one demo reset implementation, shared by the reset button and the nightly schedule.

Both paths take the same in-process guard, cross-replica advisory lock, exclusive data
barrier, shared cooldown and scenario integrity check, so a scheduled reset can never
interleave with a visitor's reset or with an in-flight mutation.
"""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.db import begin_exclusive_demo_reset, end_exclusive_demo_reset, engine
from app.models.audit import AuditEvent
from app.seed_loader import reset_and_seed
from app.services.audit import record_audit_event
from app.services.demo_manifest import scenario_integrity_report

settings = get_settings()
_reset_guard = threading.Lock()
RESET_ADVISORY_LOCK_ID = 706_533_149


class DemoResetBusyError(RuntimeError):
    """Another reset is running in this process or on another replica."""


class DemoResetCoolingDownError(RuntimeError):
    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__(f"Demo reset is cooling down. Retry in {retry_after_seconds} seconds.")
        self.retry_after_seconds = retry_after_seconds


@dataclass
class DemoResetOutcome:
    counts: dict[str, int]
    anchor_date: str
    seeded_at: str
    scenario_integrity: dict


def last_demo_reset_at(db: Session) -> datetime | None:
    return db.scalar(
        select(AuditEvent.occurred_at)
        .where(AuditEvent.action == "demo_reset")
        .order_by(AuditEvent.occurred_at.desc())
        .limit(1)
    )


def perform_demo_reset(db: Session, *, actor_type: str, actor_label: str) -> DemoResetOutcome:
    if not _reset_guard.acquire(blocking=False):
        raise DemoResetBusyError("A demo reset is already running.")
    replica_lock_connection = None
    try:
        # A session-level lock on its own connection rejects another replica immediately;
        # the main DB session can then safely end its auth read transaction and wait on
        # the normal shared/exclusive data barrier without releasing this replica guard.
        replica_lock_connection = engine.connect()
        locked = replica_lock_connection.scalar(
            select(func.pg_try_advisory_lock(RESET_ADVISORY_LOCK_ID))
        )
        if not locked:
            raise DemoResetBusyError("A demo reset is already running.")
        begin_exclusive_demo_reset(db)
        # The audit timestamp is shared by every replica. A process-local monotonic
        # timestamp cannot protect a multi-replica deployment.
        last_reset_at = last_demo_reset_at(db)
        elapsed = (datetime.now(UTC) - last_reset_at).total_seconds() if last_reset_at else None
        if elapsed is not None and elapsed < settings.demo_reset_cooldown_seconds:
            raise DemoResetCoolingDownError(
                max(1, int(settings.demo_reset_cooldown_seconds - elapsed + 0.999))
            )
        result = reset_and_seed(db, preserve_integration_telemetry=True, commit=False)
        integrity = scenario_integrity_report(db)
        record_audit_event(
            db,
            actor_type=actor_type,
            actor_label=actor_label,
            action="demo_reset",
            entity_type="system",
            metadata={
                "counts": result.counts,
                "anchor_date": result.anchor_date.isoformat(),
                "scenario_integrity": integrity,
            },
        )
        db.commit()
        end_exclusive_demo_reset(db)
    finally:
        if replica_lock_connection is not None:
            try:
                replica_lock_connection.scalar(
                    select(func.pg_advisory_unlock(RESET_ADVISORY_LOCK_ID))
                )
            finally:
                replica_lock_connection.close()
        _reset_guard.release()
    return DemoResetOutcome(
        counts=result.counts,
        anchor_date=result.anchor_date.isoformat(),
        seeded_at=result.seeded_at.isoformat(),
        scenario_integrity=integrity,
    )
