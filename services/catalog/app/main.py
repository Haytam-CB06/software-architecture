from contextlib import asynccontextmanager

from fastapi import FastAPI, Response

from . import models, search
from .database import SessionLocal, engine, is_database_up
from .errors import add_error_handlers
from .observability import configure_logging, log_request
from .routes import inventory, products, reviews


@asynccontextmanager
async def lifespan(_: FastAPI):
    models.Base.metadata.create_all(bind=engine)
    search.watch(SessionLocal)
    yield


configure_logging()
app = FastAPI(
    title="Catalog",
    description="Products, stock and reviews.",
    lifespan=lifespan,
)
app.middleware("http")(log_request)
add_error_handlers(app)


@app.get("/health")
def health(response: Response):
    database_up = is_database_up()
    if not database_up:
        response.status_code = 503
    # Search being down is worth showing, but the shop works without it.
    return {
        "status": "ok" if database_up else "down",
        "service": "catalog",
        "database": "up" if database_up else "down",
        "search": "up" if search.is_available() else "down",
    }


# The order matters: "/api/products/reviews" must be known before "/api/products/{id}".
app.include_router(inventory.router)
app.include_router(reviews.router)
app.include_router(products.router)
