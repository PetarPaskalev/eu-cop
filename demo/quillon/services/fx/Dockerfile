FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY services/fx/pyproject.toml ./
RUN pip install --no-cache-dir .
COPY services/fx/app ./app
USER 10001
EXPOSE 4360
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "4360", "--proxy-headers"]
