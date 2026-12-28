from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


# The reason saved when an admin hides a review. Its author can't publish it again.
HIDDEN_BY_ADMIN = "Hidden by an administrator"


class Review(Base):
    """A customer's opinion about a car. The AI will fill sentiment, status and reason."""

    __tablename__ = "reviews"
    __table_args__ = (UniqueConstraint("vehicle_id", "user_id"),)  # one review per user and car

    id: Mapped[int] = mapped_column(primary_key=True)
    vehicle_id: Mapped[int] = mapped_column(ForeignKey("vehicles.id"), index=True, nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    sentiment: Mapped[str | None] = mapped_column(String(10), nullable=True)
    status: Mapped[str] = mapped_column(String(10), default="published", nullable=False)
    moderation_reason: Mapped[str | None] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    user = relationship("User")
    vehicle = relationship("Vehicle")

    @property
    def author(self) -> str:
        return self.user.full_name or self.user.username