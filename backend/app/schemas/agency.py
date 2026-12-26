from typing import Annotated, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator
from pydantic.alias_generators import to_camel

Name = Annotated[str, Field(min_length=1, max_length=150)]
City = Annotated[str, Field(min_length=1, max_length=100)]


class ManagementInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, alias_generator=to_camel)


class AgencyCreate(ManagementInput):
    name: Name
    city: City
    description: str | None = None


class AgencyUpdate(ManagementInput):
    name: Name | None = None
    city: City | None = None
    description: str | None = None

    @model_validator(mode="after")
    def check_changes(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("Supply at least one change")
        for field in self.model_fields_set & {"name", "city"}:
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class AgencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, validate_by_name=True)

    id: int
    owner_id: int
    name: str
    city: str
    description: str | None
