"""Create fresh tables and fail startup on known PostgreSQL upgrade gaps."""

from sqlalchemy import Engine, Numeric, inspect

from app import models  # Register every mapped table before inspecting metadata.
from app.core.database import Base


def prepare_schema(engine: Engine) -> None:
    Base.metadata.create_all(engine)
    problems = []
    with engine.connect() as conn:
        inspector = inspect(conn)
        for table in Base.metadata.sorted_tables:
            columns = {c["name"]: c["type"] for c in inspector.get_columns(table.name)}
            for column in table.columns:
                actual = columns.get(column.name)
                if actual is None:
                    problems.append(f"missing {table.name}.{column.name}")
                elif isinstance(column.type, Numeric) and column.type.scale is not None:
                    if (not isinstance(actual, Numeric)
                            or actual.precision != column.type.precision
                            or actual.scale != column.type.scale):
                        problems.append(f"{table.name}.{column.name} requires {column.type}")

        indexes = inspector.get_indexes("vehicles")
        if not any(i["unique"] and i["column_names"] == ["slug"] for i in indexes):
            problems.append("missing unique vehicles.slug index")
        checks = inspector.get_check_constraints("bookings")
        if not any(c["name"] == "booking_dates_ordered" for c in checks):
            problems.append("missing booking_dates_ordered constraint")

    if problems:
        raise RuntimeError(
            "Database upgrade required. Back up the database, run 'make migrate' "
            "from backend/ and restart the API. Inspect any remaining differences. "
            + ", ".join(problems)
        )
