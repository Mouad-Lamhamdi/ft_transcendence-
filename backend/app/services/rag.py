from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.llm_client import embed
from app.models import AIDocument
import re

from sqlalchemy import and_, or_, select

from app.models import AIDocument, Vehicle

TOP_K = 5             #how many chunks we give the model
MIN_SIMILARITY = 0.3  #if its below this the chunk is considered unrelated (makhdamch)

SYSTEM_PROMPT = (
    "You are the assistant of Auto Cars, a car rental agency in Morocco. "
    "Answer the question using ONLY the context below. "
    "If the answer is not in the context, say you don't know. "
    "Use the car names and prices exactly as written."
    "Recommend the best matches in 2 to 4 sentences and say why each one fits the request."
    "Always give the price per day and the pickup location of each car you mention. "
)

FUELS = {"electric": "Electric", "hybrid": "Hybrid", "diesel": "Diesel", "petrol": "Petrol", "gasoline": "Petrol"}
TRANSMISSIONS = {"automatic": "Automatic", "manual": "Manual"}
CITIES = ["Casablanca", "Rabat", "Marrakech", "Tangier", "Agadir", "Fes"]


def extract_filters(question: str) -> dict:
    """Find exact constraints in the question: fuel, gearbox, city."""
    words = set(re.findall(r"[a-z0-9]+", question.lower()))
    filters = {}
    for word, value in FUELS.items():
        if word in words:
            filters["fuel"] = value
    for word, value in TRANSMISSIONS.items():
        if word in words:
            filters["transmission"] = value
    for city in CITIES:
        if city.lower() in words:
            filters["city"] = city
    return filters

async def retrieve(db: Session, question: str, k: int = TOP_K) -> list[tuple[AIDocument, float]]:
    """Find the documents closest in meaning to the question."""
    question_vector = (await embed([question]))[0]
    distance = AIDocument.embedding.cosine_distance(question_vector)

    filters = extract_filters(question)
    stmt = select(AIDocument, distance)
    if filters:
        conditions = [getattr(Vehicle, column) == value for column, value in filters.items()]
        stmt = stmt.outerjoin(Vehicle, Vehicle.slug == AIDocument.source_id).where(
            or_(AIDocument.source != "vehicle", and_(*conditions))
        )
    rows = db.execute(stmt.order_by(distance).limit(k)).all()

    results = []
    for doc, dist in rows:
        similarity = 1 - dist
        if similarity >= MIN_SIMILARITY:
            results.append((doc, similarity))
    return results


def build_prompt(question: str, results: list[tuple[AIDocument, float]]) -> str:
    """Put the retrieved documents in front of the question."""
    if results:
        context = "\n\n".join(
            f"[{i}] {doc.title}\n{doc.content}" for i, (doc, _) in enumerate(results, start=1)
        )
    else:
        context = "No matching information was found."
    return f"Context:\n{context}\n\nQuestion: {question}"


def to_sources(results: list[tuple[AIDocument, float]]) -> list[dict]:
    """The citations the frontend shows (same shape as its RagCitation type)."""
    return [
        {
            "carId": doc.source_id,
            "title": doc.title,
            "snippet": doc.content[:140],
            "score": round(similarity, 3),
        }
        for doc, similarity in results
    ]