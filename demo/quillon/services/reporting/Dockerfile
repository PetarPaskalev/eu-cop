FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY services/reporting/pyproject.toml ./
RUN pip install --no-cache-dir .
COPY services/reporting/app ./app
USER 10001
EXPOSE 4420
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "4420", "--proxy-headers"]
