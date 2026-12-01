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
