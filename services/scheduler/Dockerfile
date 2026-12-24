FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/ReplyDesk.Scheduler.csproj src/
RUN dotnet restore src/ReplyDesk.Scheduler.csproj
COPY src/ src/
RUN dotnet publish src/ReplyDesk.Scheduler.csproj -c Release -o /out --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /out .
EXPOSE 8080
ENTRYPOINT ["dotnet", "ReplyDesk.Scheduler.dll"]
