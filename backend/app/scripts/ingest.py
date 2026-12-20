"""Turn the vehicles into RAG documents with embeddings.

Run it inside the API container:
    docker exec location-auto-api python -m app.scripts.ingest
"""

import asyncio

from sqlalchemy import delete, select

from app.ai.llm_client import embed
from app.core.database import SessionLocal
from app.models import AIDocument, Vehicle


def vehicle_to_text(v: Vehicle) -> str:
    status = "available" if v.is_available else "currently rented"
    features = ", ".join(v.features or [])
    return (
        f"{v.title} ({v.year}), {v.category}. "
        f"{v.fuel}, {v.transmission}, {v.seats} seats, {v.horsepower} hp, {v.range_or_consumption}. "
        f"{v.daily_price:.0f} $ per day, pickup in {v.pickup_location}. Status: {status}. "
        f"Rated {v.rating}/5 from {v.review_count} reviews. "
        f"{v.description} Features: {features}."
    )


async def ingest_vehicles() -> int:
    with SessionLocal() as db:
        vehicles = db.scalars(select(Vehicle).where(Vehicle.slug.is_not(None))).all()
        texts = [vehicle_to_text(v) for v in vehicles]

        vectors = await embed(texts)

        db.execute(delete(AIDocument).where(AIDocument.source == "vehicle"))
        for v, text, vector in zip(vehicles, texts, vectors):
            db.add(AIDocument(
                source="vehicle",
                source_id=v.slug,
                title=v.title,
                content=text,
                embedding=vector,
            ))
        db.commit()
        return len(vehicles)


if __name__ == "__main__":
    count = asyncio.run(ingest_vehicles())
    print(f"Ingested {count} vehicles")