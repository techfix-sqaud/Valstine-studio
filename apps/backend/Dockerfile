FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build-env
WORKDIR /app

# Copy csproj and restore as distinct layers
COPY *.csproj ./
RUN dotnet restore

# Copy everything else and build
COPY . ./
RUN dotnet publish -c Release -o out

# Build runtime image
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final-env
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080

RUN useradd --create-home appuser
COPY --from=build-env /app/out .
USER appuser

EXPOSE 8080
ENTRYPOINT ["dotnet", "ValstineStudio.Api.dll"]
