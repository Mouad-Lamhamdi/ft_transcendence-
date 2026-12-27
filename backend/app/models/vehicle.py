from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy import cast, func
from sqlalchemy.ext.hybrid import hybrid_property
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    agency_id: Mapped[int] = mapped_column(ForeignKey("agencies.id"), nullable=False)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    city: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(50), index=True, nullable=False)
    daily_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    is_available: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Details shown on the frontend car pages (all optional, so older code still works)
    slug: Mapped[str | None] = mapped_column(String(100), unique=True, index=True, nullable=True)
    make: Mapped[str | None] = mapped_column(String(50), nullable=True)
    model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fuel: Mapped[str | None] = mapped_column(String(20), index=True, nullable=True)
    transmission: Mapped[str | None] = mapped_column(String(20), nullable=True)
    seats: Mapped[int | None] = mapped_column(Integer, nullable=True)
    horsepower: Mapped[int | None] = mapped_column(Integer, nullable=True)
    range_or_consumption: Mapped[str | None] = mapped_column(String(50), nullable=True)
    pickup_location: Mapped[str | None] = mapped_column(String(150), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    features: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    rating: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    @hybrid_property
    def catalog_id(self) -> str:
        return self.slug or f"car-{self.id}"

    @catalog_id.inplace.expression
    @classmethod
    def _catalog_id_sql(cls):
        return func.coalesce(func.nullif(cls.slug, ""), "car-" + cast(cls.id, String))

    agency = relationship("Agency", back_populates="vehicles")
    bookings = relationship("Booking", back_populates="vehicle")
