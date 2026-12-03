from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.modules.integrations.models import Integration
from app.modules.integrations.schemas import IntegrationSummaryResponse
from app.modules.users.models import User
from app.shared.enums import IntegrationProvider, IntegrationStatus

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("", response_model=list[IntegrationSummaryResponse])
async def list_integrations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[IntegrationSummaryResponse]:
    rows = list(
        (
            await db.execute(
                select(Integration).where(Integration.user_id == current_user.id)
            )
        )
        .scalars()
        .all()
    )
    by_provider = {row.provider: row for row in rows}
    summaries: list[IntegrationSummaryResponse] = []
    for provider in (
        IntegrationProvider.GMAIL,
        IntegrationProvider.GOOGLE_SHEETS,
        IntegrationProvider.GOOGLE_DOCS,
    ):
        row = by_provider.get(str(provider))
        if row is not None:
            summaries.append(IntegrationSummaryResponse.model_validate(row))
        else:
            summaries.append(
                IntegrationSummaryResponse(
                    provider=str(provider),
                    status=str(IntegrationStatus.DISCONNECTED),
                )
            )
    return summaries
