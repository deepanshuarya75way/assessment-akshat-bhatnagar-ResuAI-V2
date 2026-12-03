from pydantic import BaseModel, Field


class VaultRenameRequest(BaseModel):
    new_name: str = Field(min_length=1, max_length=100)


class VaultMoveRequest(BaseModel):
    vault: str = Field(min_length=1, max_length=100)


class VaultResponse(BaseModel):
    name: str
    resume_count: int