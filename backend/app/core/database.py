# Standard library type used for the database dependency generator
from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Load database configuration from .env
from app.core.config import get_settings

settings = get_settings()

# Create the PostgreSQL engine used by the whole application
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,  #tells SQLAlchemy to check a connection before handing it out 
                         #from the connection pool , a database connection might have gone 
                         #stale because of a restart or network issue.
)

# Create a session factory for opening database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
                            #commit manually using db.commit()

# Define the base class that SQLAlchemy models will inherit from
class Base(DeclarativeBase):
    pass


# Provide and automatically close a database session for each request
def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()