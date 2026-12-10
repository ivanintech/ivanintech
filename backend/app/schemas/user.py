from pydantic import BaseModel, EmailStr, Field
from typing import Optional

# Propiedades compartidas
class UserBase(BaseModel):
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = True
    is_superuser: bool = False
    full_name: Optional[str] = None
    # Podrías añadir más campos como full_name aquí

# Propiedades para recibir en creación
class UserCreate(UserBase):
    email: EmailStr
    # Antes era `str` libre: el registro público aceptaba contraseñas de un
    # carácter, y el reset también. 8 es el mínimo razonable.
    password: str = Field(min_length=8, max_length=128)

# Propiedades para recibir en actualización
class UserUpdate(UserBase):
    password: Optional[str] = None

# Propiedades almacenadas en DB pero no necesariamente retornadas
class UserInDBBase(UserBase):
    id: int | str  # Podría ser int si es autoincremental

    class Config:
        from_attributes = True  # Pydantic V2+


# Propiedades adicionales para retornar al cliente (lectura).
# Antes heredaba de UserInDBBase, que declaraba `hashed_password`: el hash bcrypt
# de CADA usuario salía en GET /users/ y en cualquier respuesta de usuario.
class User(UserInDBBase):
    pass


# Uso interno: incluye el hash, nunca se usa como response_model.
class UserInDB(UserInDBBase):
    hashed_password: str

# --- Nuevo Schema para cambio de contraseña ---
class NewPassword(BaseModel):
    token: str
    new_password: str

# Propiedades adicionales almacenadas en DB (no expuestas)
# class UserInDB(UserInDBBase):
#     pass 