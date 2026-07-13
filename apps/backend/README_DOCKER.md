# Valstine Studio API — Docker Guide

Multi-stage Dockerfile for building and running the ASP.NET Core 9 API.

## Image Build (local)
```
# From apps/backend
docker build -t valstine-studio-api:latest .
```
If you're on Apple Silicon (M-series) but will deploy to an x86_64 host, build for amd64:
```
docker build --platform linux/amd64 -t valstine-studio-api:latest .
```

## Run Container Locally
Supply required configuration via environment variables (never bake secrets into the image):
```
docker run --rm -p 8080:8080 \
  -e ASPNETCORE_ENVIRONMENT=Production \
  -e ConnectionStrings__valstinePlatformProdDbConnection="Host=...;Database=...;Username=...;Password=...;Port=5432;" \
  -e Jwt__Secret="<base64_or_raw_secret>" \
  -e Jwt__Issuer="valstinePlatformAPI" \
  -e Jwt__Audience="valstinePlatform-users" \
  valstine-studio-api:latest
```
Visit: http://localhost:8080/swagger (Development environment only).

## Health Check
`GET /health` checks DB connectivity and returns 200/503 accordingly.

## Tag & Push
```
docker login
docker tag valstine-studio-api:latest YOUR_REGISTRY/valstine-studio-api:latest
docker push YOUR_REGISTRY/valstine-studio-api:latest
```

## Notable Security Points
- `appsettings.Development.json` should stay out of production images (excluded via `.dockerignore`).
- Runs as non-root `appuser` in the final image.
- Provide a strong `Jwt__Secret` (>=128 bits). Generate one with: `openssl rand -base64 48`.

## Next Hardening Ideas
1. Add structured/JSON logging for production.
2. Add EF Core migrations and run them on deploy (`dotnet ef database update`).
3. Enable HTTPS behind a reverse proxy (Kestrel HTTP only inside the container is fine).
