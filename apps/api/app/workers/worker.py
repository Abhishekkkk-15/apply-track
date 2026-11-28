from typing import Any

from arq import cron
from arq.connections import RedisSettings

from app.core import models_registry  # noqa: F401
from app.core.config import get_settings
from app.core.database import async_session_factory
from app.workers.email_tasks import renew_gmail_watch, sync_gmail
from app.workers.outbox_tasks import dispatch_outbox_batch
from app.workers.reminder_tasks import process_reminders
from app.workers.sheets_tasks import (
    handle_application_upserted_outbox,
    sync_application_to_sheet,
)


async def startup(ctx: dict[str, Any]) -> None:
    ctx["session_factory"] = async_session_factory


async def process_outbox(ctx: dict[str, Any]) -> dict[str, int]:
    session_factory = ctx["session_factory"]
    async with session_factory() as db:
        return await dispatch_outbox_batch(
            db,
            handlers={"application.upserted": handle_application_upserted_outbox},
        )


class WorkerSettings:
    redis_settings = RedisSettings.from_dsn(get_settings().redis_url)
    on_startup = startup
    functions = [
        process_outbox,
        sync_application_to_sheet,
        sync_gmail,
        renew_gmail_watch,
        process_reminders,
    ]
    cron_jobs = [
        cron(process_outbox, second={0, 15, 30, 45}),
        cron(process_reminders, minute={0, 15, 30, 45}),
        cron(renew_gmail_watch, hour=3, minute=0),
    ]
