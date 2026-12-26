from datetime import datetime, timezone

from sqlalchemy.orm import Session

import numpy as np
from sqlalchemy import select

from app.models import AIDocument, UserInterest, Vehicle

DECAY = 0.5         #each one is less likely to be used by time
MAX_INTERESTS = 30  #only look at the last 10 questions
MIN_INTERESTS = 3   #below this, we don't know the user yet
TOP_CARS = 6
CARS_PER_QUESTION = 3


def save_interests(db: Session, user_id: int, results: list[tuple[AIDocument, float]]) -> None:
    """Remember the best cars the AI found for this question."""
    now = datetime.now(timezone.utc)
    cars = [(doc, score) for doc, score in results if doc.source == "vehicle"]
    for doc, score in cars[:CARS_PER_QUESTION]:
        db.add(UserInterest(user_id=user_id, car_slug=doc.source_id, score=score, created_at=now))
    db.commit()


def get_taste(db: Session, user_id: int) -> list[float] | None:
    """Average the vectors of the cars the user asked about. New questions count more."""
    rows = db.execute(
        select(UserInterest, AIDocument.embedding)
        .join(AIDocument, AIDocument.source_id == UserInterest.car_slug)
        .where(UserInterest.user_id == user_id, AIDocument.source == "vehicle")
        .order_by(UserInterest.created_at.desc(), UserInterest.score.desc())
        .limit(MAX_INTERESTS)
    ).all()
    if len(rows) < MIN_INTERESTS:
        return None

    times = sorted({interest.created_at for interest, _ in rows}, reverse=True)
    weights = [interest.score * DECAY ** times.index(interest.created_at) for interest, _ in rows]
    vectors = [embedding for _, embedding in rows]
    return np.average(vectors, axis=0, weights=weights).tolist()


def recommend(db: Session, user_id: int) -> list[tuple[Vehicle, float | None]]:
    """The available cars closest to the user's taste, or the best rated for a new user."""
    taste = get_taste(db, user_id)
    if taste is None:
        cars = db.scalars(
            select(Vehicle)
            .where(Vehicle.is_available, Vehicle.slug.is_not(None))
            .order_by(Vehicle.rating.desc(), Vehicle.review_count.desc())
            .limit(TOP_CARS)
        ).all()
        return [(car, None) for car in cars]

    distance = AIDocument.embedding.cosine_distance(taste)
    rows = db.execute(
        select(Vehicle, distance)
        .join(AIDocument, AIDocument.source_id == Vehicle.slug)
        .where(AIDocument.source == "vehicle", Vehicle.is_available)
        .order_by(distance)
        .limit(TOP_CARS)
    ).all()
    return [(car, 1 - dist) for car, dist in rows]


def asked_cars(db: Session, user_id: int) -> set[str]:
    """The slugs of the cars the AI already found for this user."""
    return set(db.scalars(select(UserInterest.car_slug).where(UserInterest.user_id == user_id)))


def explain(slug: str, score: float | None, asked: set[str]) -> tuple[str, str]:
    """A short label and sentence that say why we show this car."""
    if score is None:
        return "Top rated", "One of our best rated cars. Ask the AI chat to get your own picks."
    if slug in asked:
        return "From your chat", "This car matched one of your questions in the AI chat."
    return "Similar car", "Close to the cars you asked about in the AI chat."