"""Central import registry so Alembic and tests discover all ORM models."""

from app.modules.applications.models import Application
from app.modules.companies.models import Company
from app.modules.events.models import ApplicationEvent
from app.modules.integrations.models import (
    EmailRecord,
    EmailSyncState,
    Integration,
    SheetSyncState,
    SyncOutbox,
)
from app.modules.jobs.models import Job
from app.modules.reminders.models import FollowUpReminder
from app.modules.users.models import User

__all__ = [
    "Application",
    "ApplicationEvent",
    "Company",
    "EmailRecord",
    "EmailSyncState",
    "FollowUpReminder",
    "Integration",
    "Job",
    "SheetSyncState",
    "SyncOutbox",
    "User",
]
