from pydantic import BaseModel, Field


class ResumeSuggestions(BaseModel):
    overall_feedback: str
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)
    missing_sections: list[str] = Field(default_factory=list)
    suggested_bullet_points: list[str] = Field(default_factory=list)