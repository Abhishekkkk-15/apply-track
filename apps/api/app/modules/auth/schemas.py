from uuid import UUID

from pydantic import BaseModel, ConfigDict


class UserMeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    name: str
    avatar_url: str | None = None


class TokenRefreshResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class ExtensionTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_days: int


class GoogleUserInfo(BaseModel):
    sub: str
    email: str
    name: str
    picture: str | None = None
