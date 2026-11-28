from pydantic import BaseModel, Field


class SheetsConnectResponse(BaseModel):
    authorization_url: str


class SheetsConfigureRequest(BaseModel):
    spreadsheet_id: str = Field(min_length=1, max_length=255)
    worksheet_name: str = Field(default="Applications", min_length=1, max_length=255)
    auto_sync: bool = True


class SyncAcceptedResponse(BaseModel):
    status: str = "accepted"
    message: str
