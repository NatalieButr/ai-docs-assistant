from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class GenerateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=4000)


class GenerateResponse(BaseModel):
    success: bool
    message: str
    content: str | None = None
    file_path: str | None = None


class SearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=4000)


class SearchResponse(BaseModel):
    found: bool
    content: str | None = None
    message: str | None = None
    source: str | None = None
    score: float | None = None


class HistoryItem(BaseModel):
    id: int
    query: str
    type: Literal['search', 'generate']
    result: str | None = None
    score: float | None = None
    created_at: str


class DocumentSummary(BaseModel):
    name: str
    title: str
    size: int


class DocumentContent(BaseModel):
    name: str
    file_path: str
    content: str


class DocumentUpdate(BaseModel):
    content: str = Field(min_length=1, max_length=20000)
