FROM python:3.12-slim

# Copy the uv binary from the official image
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# Copy dependency files first for better Docker layer caching
COPY pyproject.toml uv.lock ./

# Install exact locked dependencies into /app/.venv (no project edit needed yet)
RUN uv sync --frozen --no-dev --no-install-project && test -x /app/.venv/bin/uvicorn

# Include the SQL and test suite for reproducible upgrade checks.
COPY app ./app
COPY migrations ./migrations
COPY tests ./tests

# Put the virtualenv on PATH so uvicorn runs directly
ENV PATH="/app/.venv/bin:$PATH"

EXPOSE 8000

CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
