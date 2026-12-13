FROM node:22-alpine AS frontend-build

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=""
RUN npm run build

FROM python:3.13-slim

WORKDIR /app
COPY backend/requirements-runtime.txt ./
RUN pip install --no-cache-dir -r requirements-runtime.txt
COPY backend/app ./app
COPY --from=frontend-build /frontend/dist ./static

ENV STATIC_DIR=/app/static
ENV DATABASE_PATH=/tmp/gather/events.sqlite3
EXPOSE 10000

CMD ["sh", "-c", "uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-10000}"]
