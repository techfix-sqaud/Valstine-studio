using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ValstineStudio.Api.Data;
using ValstineStudio.Api.Helpers;

var builder = WebApplication.CreateBuilder(args);

// ----------------------------------------------------------------------
//  Database
// ----------------------------------------------------------------------
var connString = builder.Configuration.GetConnectionString("valstinePlatformProdDbConnection")
    ?? builder.Configuration.GetConnectionString("valstinePlatformDbConnection");
if (string.IsNullOrWhiteSpace(connString))
    throw new InvalidOperationException("ConnectionStrings:valstinePlatformDbConnection is missing.");

builder.Services.AddDbContext<ApiDbContext>(opt => opt.UseNpgsql(connString));

// ----------------------------------------------------------------------
//  Controllers & Swagger
// ----------------------------------------------------------------------
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ----------------------------------------------------------------------
//  CORS
// ----------------------------------------------------------------------
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(p => p.AddPolicy("corsapp", policy =>
{
    var devOrigins = new[]
    {
        "http://localhost:5173", "https://localhost:5173",
        "http://localhost:3000", "https://localhost:3000",
        "http://127.0.0.1:5173", "https://127.0.0.1:5173",
        "http://127.0.0.1:3000", "https://127.0.0.1:3000",
        "http://localhost:8080", "https://localhost:8080",
        "http://127.0.0.1:8080", "https://127.0.0.1:8080",
    };

    var origins = allowedOrigins.Length > 0
        ? allowedOrigins.Concat(devOrigins).Distinct().ToArray()
        : devOrigins;

    policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials();
}));

// ----------------------------------------------------------------------
//  JWT Authentication
// ----------------------------------------------------------------------
var secret = builder.Configuration["Jwt:Secret"] ?? builder.Configuration["JWT:Secret"];
if (string.IsNullOrWhiteSpace(secret))
    throw new InvalidOperationException("Jwt:Secret is missing from configuration.");

var signingKeyBytes = JwtTokenGenerator.GetKeyBytes(secret);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? builder.Configuration["JWT:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"] ?? builder.Configuration["JWT:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(signingKeyBytes),
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateIssuerSigningKey = true,
        ValidateLifetime = true
    };
    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            if (string.IsNullOrWhiteSpace(context.Token) &&
                context.Request.Cookies.TryGetValue("app_auth", out var cookieToken))
                context.Token = cookieToken;
            return Task.CompletedTask;
        }
    };
});
builder.Services.AddAuthorization();

// ----------------------------------------------------------------------
//  Build & Middleware
// ----------------------------------------------------------------------
var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHsts();
}

var forwardedHeadersOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost
};
// DigitalOcean App Platform's edge proxy isn't a fixed/known IP, so the default
// loopback-only trust list drops these headers — trust the platform's ingress instead.
forwardedHeadersOptions.KnownNetworks.Clear();
forwardedHeadersOptions.KnownProxies.Clear();
app.UseForwardedHeaders(forwardedHeadersOptions);

app.UseCors("corsapp");
if (!app.Environment.IsDevelopment()) app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", async (ApiDbContext db) =>
    await db.Database.CanConnectAsync() ? Results.Ok(new { status = "healthy" }) : Results.StatusCode(503));

app.MapControllers();

app.Run();
