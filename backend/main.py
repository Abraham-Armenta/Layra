from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from auth_routes import router as auth_router
from poi_routes import router as poi_router
from negocio_routes import router as negocio_router

app = FastAPI(title="Layra API - PPGIS Ensenada", version="1.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(poi_router)
app.include_router(negocio_router)

@app.get("/", tags=["Estado"])
def estado_servidor():
    return {"status": "online", "servicio": "Layra Backend API"}