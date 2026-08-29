from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes.simulation import router as simulation_router

app = FastAPI(
    title="UPI RapidResolve API",
    description="Automated UPI Transaction Failure Resolution & AI Explainability Engine",
    version="1.0.0",
)

# CORS configuration allowing frontend dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routes
app.include_router(simulation_router)


@app.get("/")
def root():
    return {
        "service": "UPI RapidResolve API",
        "status": "OPERATIONAL",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "rapidresolve-core"}
