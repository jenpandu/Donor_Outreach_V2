# --- Build stage ---
FROM python:3.11-slim AS builder

WORKDIR /app

COPY pyproject.toml .
COPY src/ src/

RUN pip install --no-cache-dir --prefix=/install .

# --- Final stage ---
FROM python:3.11-slim

WORKDIR /app

COPY --from=builder /install /usr/local
COPY src/ src/
COPY migrations/ migrations/

ENV PYTHONUNBUFFERED=1

EXPOSE 5000

# --timeout must outlast a hung agent call (AGENT_TIMEOUT_S, tried twice) plus the v1 fallback;
# otherwise gunicorn kills the worker and the message is never saved.
# Workers rather than threads: the shared boto3 Session isn't thread-safe.
CMD ["sh", "-c", "flask --app donor_outreach.app db upgrade && gunicorn --bind 0.0.0.0:5000 --workers 3 --timeout 180 'donor_outreach.app:create_app()'"]