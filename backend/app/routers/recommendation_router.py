from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models import User
from app.schemas.recommendation import RecommendationResponse
from app.services import recommendations
from app.services.vehicle_service import get_car

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.get("", response_model=list[RecommendationResponse])
def list_recommendations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The cars that fit what this user asked the assistant."""
    asked = recommendations.asked_cars(db, user.id)
    items = []
    for vehicle, score in recommendations.recommend(db, user.id):
        tag, reason = recommendations.explain(vehicle.catalog_id, score, asked)
        items.append(
            RecommendationResponse(
                id=f"rec-{vehicle.catalog_id}",
                car=get_car(vehicle.catalog_id, db),
                match_score=None if score is None else round(score * 100),
                reason_tag=tag,
                reason=reason,
                highlights=(vehicle.features or [])[:3],
            )
        )
    return items