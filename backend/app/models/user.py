from datetime import datetime, timezone #dates and times
from sqlalchemy import DateTime, String#defines a date/time database column
from sqlalchemy import DateTime, String#defines a text column
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.database import Base
        
class User(Base):
    __tablename__ = "users"
    #tells SQLAlchemy the name of the database table associated with this class

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    username: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    role: Mapped[str] = mapped_column(String(50), default="customer", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    agencies = relationship("Agency", back_populates="owner")
    bookings = relationship("Booking", back_populates="user")