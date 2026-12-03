from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi
from config.database import Base, engine
import os
ENVIRONMENT = os.getenv("ENVIRONMENT", "production")
enable_debug = ENVIRONMENT == "development"
ENABLE_DOCs = ENVIRONMENT == "development" #VA A LMACENAR TRUE O FALSE


from router.producto_route import router as producto_router
app = FastAPI(
    title="servicio Productos",
    description="Servicio desarrollado en Clases de Arquitectura de software",
    version="1.0.0",
    redirect_slashes=False,
    docs_url="/docs" if ENABLE_DOCs else None,
    openapi_url="/openapi.json" if ENABLE_DOCs else None,
    redoc_url="/redoc" if ENABLE_DOCs else None,
    swagger_ui_parameters={
        "url": "/openapi/producto.json"
    }
)

Base.metadata.create_all(bind=engine)
app.include_router(producto_router, prefix="/api")

def custom_openapi():
    if app.openapi_schema:
        return app.openapi_schema

    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    schema.setdefault("components", {}).setdefault("securitySchemes", {})[
        "BearerAuth"
    ] = {"type": "http", "scheme": "bearer", "bearerFormat": "JWT"}
    schema["security"] = [{"BearerAuth": []}]
    app.openapi_schema = schema
    return schema

app.openapi = custom_openapi

@app.get("/")
def inicio():
    return {"message": "Servicio factura ejecutandose con éxito"}
