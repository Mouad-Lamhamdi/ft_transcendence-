"""Turn the vehicles into RAG documents with embeddings.

Run it inside the API container:
    docker exec location-auto-api python -m app.scripts.ingest
"""

import asyncio
import re

from sqlalchemy import delete, select
from pathlib import Path
from app.ai.llm_client import embed
from app.core.database import SessionLocal
from app.models import AIDocument, Vehicle


KNOWLEDGE_DIR = Path(__file__).resolve().parents[1] / "ai" / "knowledge"


def split_markdown(text: str) -> list[tuple[str, str]]:
    """One chunk per '## ' section; each chunk keeps the file's title."""
    first_line, _, body = text.strip().partition("\n")
    title = first_line.lstrip("# ").strip()
    chunks = []
    for section in re.split(r"^(?=## )", body, flags=re.MULTILINE):
        section = section.strip()
        if section:
            heading = section.splitlines()[0].lstrip("# ").strip()
            chunks.append((f"{title}: {heading}", f"{title}\n{section}"))
    return chunks


async def ingest_knowledge() -> int:
    items = []  # (file name, chunk title, chunk text)
    for path in sorted(KNOWLEDGE_DIR.glob("*.md")):
        for title, text in split_markdown(path.read_text(encoding="utf-8")):
            items.append((path.stem, title, text))
    if not items:
        return 0

    vectors = await embed([text for _, _, text in items])

    with SessionLocal() as db:
        db.execute(delete(AIDocument).where(AIDocument.source == "knowledge"))
        for (name, title, text), vector in zip(items, vectors):
            db.add(AIDocument(
                source="knowledge", source_id=name, title=title, content=text, embedding=vector,
            ))
        db.commit()
    return len(items)


async def main() -> None:
    print(f"Ingested {await ingest_vehicles()} vehicles")
    print(f"Ingested {await ingest_knowledge()} knowledge chunks")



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
    asyncio.run(main())
