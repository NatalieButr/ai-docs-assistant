from pydantic import BaseModel, Field, ConfigDict


class SearchRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=4000)


class SearchResponse(BaseModel):
    found: bool
    content: str | None = None
    message: str | None = None
