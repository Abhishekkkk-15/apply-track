from uuid import UUID

from pydantic import BaseModel, Field


class DocsConnectResponse(BaseModel):
    authorization_url: str


class DocsConfigureRequest(BaseModel):
    document_url_or_id: str = Field(min_length=1, max_length=1024)


class DocsConfigureResponse(BaseModel):
    template_document_id: str
    template_title: str


class DocsStyledRun(BaseModel):
    text: str
    bold: bool = False
    italic: bool = False


class DocsTemplateResponse(BaseModel):
    document_id: str
    title: str
    paragraphs: list[str]
    full_text: str
    runs: list[DocsStyledRun] = Field(default_factory=list)


class DocsReplacement(BaseModel):
    find: str = Field(min_length=1, max_length=2000)
    replace: str = Field(max_length=4000)


class DocsTailorRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    replacements: list[DocsReplacement] = Field(default_factory=list, max_length=100)
    application_id: UUID | None = None
    source_document_id: str | None = Field(default=None, max_length=255)


class DocsTailorResponse(BaseModel):
    document_id: str
    title: str
    document_url: str
    replacements_applied: int
