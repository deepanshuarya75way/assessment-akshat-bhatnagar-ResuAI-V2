from pydantic import BaseModel, Field


class ResumeLabelsUpdate(BaseModel):
    labels: list[str] = Field(default_factory=list)