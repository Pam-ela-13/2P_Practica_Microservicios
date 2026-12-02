from pydantic import BaseModel, ConfigDict, Field, field_validator

class ProductoCreate(BaseModel):
    nombre: str
    descripcion: str
    precio: float = Field(ge=0, allow_inf_nan=False)
    stock: int = Field(ge=0, strict=True)

    @field_validator("nombre", "descripcion", mode="before")
    @classmethod
    def validar_texto_obligatorio(cls, value: str) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError("El campo es obligatorio")
        return value.strip()

class ProductoUpdate(BaseModel):
    nombre: str | None = None
    descripcion: str | None = None
    precio: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    stock: int | None = Field(default=None, ge=0, strict=True)

    @field_validator("nombre", "descripcion", mode="before")
    @classmethod
    def validar_texto_si_proporcionado(cls, value: str | None) -> str:
        if not isinstance(value, str) or not value.strip():
            raise ValueError("El campo no puede estar vacío")
        return value.strip()

    @field_validator("precio", "stock", mode="before")
    @classmethod
    def rechazar_nulos(cls, value: float | int | None) -> float | int:
        if value is None:
            raise ValueError("El campo no puede ser null")
        return value

class ProductoResponse(BaseModel):
    codigo: int
    nombre: str
    descripcion: str
    precio: float
    stock: int
    model_config= ConfigDict(from_attributes=True)

