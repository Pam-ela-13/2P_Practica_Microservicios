# Medidas de seguridad seleccionadas

## Obligatorias

1. **Autenticación mediante JWT:** el gateway emite tokens firmados en `/api/auth/login` y exige un token válido para las rutas `/api/**`, excepto el login.
2. **Autorización RBAC:** los roles configurados son `ADMINISTRADOR` y `USUARIO`. Ambos pueden consultar; solo `ADMINISTRADOR` puede crear, actualizar o eliminar.

## Adicionales

3. **Rate limiting:** el gateway limita cada dirección IP a 30 solicitudes por ventana de 60 segundos. El frontend reenvía la IP del cliente al gateway dentro de la red privada.
4. **Gestión de secretos y credenciales:** el servicio PostgreSQL y el microservicio de clientes reciben sus variables desde `servicio-cliente/.env`; el gateway recibe sus variables desde `api-gateway/.env`. Ambos archivos están ignorados por Git. Los archivos `.env.example` solo contienen valores de plantilla.
5. **HTTPS/TLS:** el frontend termina TLS en Nginx y publica HTTPS en `8443`. En desarrollo genera un certificado autofirmado para `localhost`; el navegador mostrará una advertencia. Para producción, reemplazarlo por un certificado de una CA confiable. El gateway y los microservicios no publican puertos al host y se comunican por la red privada de Docker.
6. **Registro y auditoría:** el gateway escribe eventos de inicio de sesión exitoso/fallido, token inválido, denegación RBAC y limitación de solicitudes en sus logs. No registra contraseñas ni tokens.

## Configuración local

1. Copiar `api-gateway/.env.example` a `api-gateway/.env`. Si ya existe el archivo real, conservarlo y añadir las variables JWT que falten.
2. Copiar `servicio-cliente/.env.example` a `servicio-cliente/.env` solo si aún no existe.
3. En `servicio-cliente/.env`, configurar `POSTGRES_DB` igual que `DB_NAME`, `POSTGRES_USER` igual que `DB_USERNAME` y `POSTGRES_PASSWORD` igual que `DB_PASSWORD`.
4. Reemplazar los valores `replace_with_...` por secretos largos y únicos. `JWT_SECRET` debe tener al menos 32 caracteres aleatorios.
5. Iniciar con `docker compose up -d --build`.
6. Abrir `https://localhost:8443`. Aceptar la advertencia del certificado autofirmado solo en este entorno local.

Las contraseñas de inicio de sesión no se incluyen en el repositorio; se configuran como `JWT_ADMIN_PASSWORD` y `JWT_USER_PASSWORD` en `.env`.
