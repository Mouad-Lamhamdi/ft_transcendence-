import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.llm_client import embed
from app.models import AIDocument, Vehicle

TOP_K = 5             #how many chunks we give the model
MIN_SIMILARITY = 0.3  #if its below this the chunk is considered unrelated (makhdamch)
FILTERED_SIMILARITY = 0.1
KNOWLEDGE_K = 3 # how many knowledge chunks we give the model

SYSTEM_PROMPT = (
    "You are the assistant of Auto Cars, a car rental agency in Morocco. "
    "Answer the question using ONLY the context below. "
    "If the answer is not in the context, say you don't know. "
    "If the user asks which cars are available, list every car in the context that matches, one line each, "
    "like this: name: price per day, pickup location. "
    "If the user asks for advice, recommend the best 1 to 3 cars and say why each one fits. "
    "Always give the price per day and pickup location of each car you mention. "
    "If the question is about rules or services, answer in 1 or 2 sentences and do not recommend cars. "
    "Use names and prices exactly as written. "
    "Never mention the context, and never explain how you found the answer. "
    "Only name cars that are in the context. If it has none, say we have no car for this request. "

)
NO_ANSWER = (
    "I can only help you with our cars, prices, bookings and rental rules. "
    "Try asking: Which electric cars are available in Casablanca?"
)
FUELS = {"electric": "Electric", "hybrid": "Hybrid", "diesel": "Diesel", "petrol": "Petrol", "gasoline": "Petrol"}
TRANSMISSIONS = {"automatic": "Automatic", "manual": "Manual"}
CITIES = {
    "casablanca": "Casablanca", "rabat": "Rabat", "marrakech": "Marrakech",
    "tangier": "Tangier", "agadir": "Agadir", "fes": "Fes", "fès": "Fes",
}
NEGATION = r"\b(not|no|non|without|don.?t)[ -]((want|need|like|a|an|any|the)[ -])*"


def extract_conditions(question: str) -> list:
    """Turn the fuel, gearbox and city in the question into SQL conditions."""
    text = question.lower()
    words = set(re.findall(r"\w+", text))
    conditions = []
    for column, choices in [
        (Vehicle.fuel, FUELS),
        (Vehicle.transmission, TRANSMISSIONS),
        (Vehicle.city, CITIES),
    ]:
        wanted, excluded = [], []
        for word, value in choices.items():
            if re.search(NEGATION + word, text):
                excluded.append(value)
            elif word in words:
                wanted.append(value)
        if wanted:
            conditions.append(column.in_(wanted))
        if excluded:
            conditions.append(column.not_in(excluded))
    return conditions

def search(db: Session, stmt, distance, k: int, minimum: float = MIN_SIMILARITY) -> list[tuple[AIDocument, float]]:
    """Run one vector search and keep only the results above the threshold."""
    rows = db.execute(stmt.add_columns(distance).order_by(distance).limit(k)).all()
    return [(doc, 1 - dist) for doc, dist in rows if 1 - dist >= minimum]


async def retrieve(db: Session, question: str) -> list[tuple[AIDocument, float]]:
    """Search cars and knowledge separately, so one can't push out the other."""
    question_vector = (await embed([question]))[0]
    distance = AIDocument.embedding.cosine_distance(question_vector)

    conditions = extract_conditions(question)
    cars = (
        select(AIDocument)
        .join(Vehicle, Vehicle.catalog_id == AIDocument.source_id)
        .where(AIDocument.source == "vehicle", *conditions)
    )
    knowledge = select(AIDocument).where(AIDocument.source == "knowledge")
    minimum = FILTERED_SIMILARITY if conditions else MIN_SIMILARITY
    return search(db, cars, distance, TOP_K, minimum) + search(db, knowledge, distance, KNOWLEDGE_K)

def build_prompt(question: str, results: list[tuple[AIDocument, float]]) -> str:
    """Put the retrieved documents in front of the question."""
    if results:
        context = "\n\n".join(
            f"[{i}] {doc.title}\n{doc.content}" for i, (doc, _) in enumerate(results, start=1)
        )
    else:
        context = "No matching information was found."
    if not any(doc.source == "vehicle" for doc, _ in results):
        context += "\n\nCars: we have no car for this request."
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