import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.llm_client import embed
from app.models import AIDocument, Vehicle

TOP_K = 5             #how many chunks we give the model
MIN_SIMILARITY = 0.3  #if its below this the chunk is considered unrelated (makhdamch)
KNOWLEDGE_K = 3 # how many knowledge chunks we give the model

SYSTEM_PROMPT = (
    "You are the assistant of Auto Cars, a car rental agency in Morocco. "
    "Answer the question using ONLY the context below. "
    "If the answer is not in the context, say you don't know. "
    "If the user asks which cars are available, list every car in the context that matches, one line each. "
    "If the user asks for advice, recommend the best 1 to 3 cars and say why each one fits. "
    "Always give the price per day and pickup location of each car you mention. "
    "If the question is about rules or services, answer in 1 or 2 sentences and do not recommend cars. "
    "Use names and prices exactly as written. "
    "Never mention the context, and never explain how you found the answer."
)
NO_ANSWER = (
    "I don't have that information. "
    "I can help you with our cars, prices, bookings and rental rules."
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

def search(db: Session, stmt, distance, k: int) -> list[tuple[AIDocument, float]]:
    """Run one vector search and keep only the results above the threshold."""
    rows = db.execute(stmt.add_columns(distance).order_by(distance).limit(k)).all()
    return [(doc, 1 - dist) for doc, dist in rows if 1 - dist >= MIN_SIMILARITY]


async def retrieve(db: Session, question: str) -> list[tuple[AIDocument, float]]:
    """Search cars and knowledge separately, so one can't push out the other."""
    question_vector = (await embed([question]))[0]
    distance = AIDocument.embedding.cosine_distance(question_vector)

    filters = extract_filters(question)
    conditions = [getattr(Vehicle, column) == value for column, value in filters.items()]
    cars = (
        select(AIDocument)
        .join(Vehicle, Vehicle.slug == AIDocument.source_id)
        .where(AIDocument.source == "vehicle", *conditions)
    )
    knowledge = select(AIDocument).where(AIDocument.source == "knowledge")
    return search(db, cars, distance, TOP_K) + search(db, knowledge, distance, KNOWLEDGE_K)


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
            "source": doc.source,
            "title": doc.title,
            "snippet": doc.content[:140],
            "score": round(similarity, 3),
        }
        for doc, similarity in results
    ]