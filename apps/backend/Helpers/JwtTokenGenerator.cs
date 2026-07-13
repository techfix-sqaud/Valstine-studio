using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using ValstineStudio.Api.Models;

namespace ValstineStudio.Api.Helpers;

public static class JwtTokenGenerator
{
    public static string GenerateToken(IConfiguration configuration, User user)
    {
        var issuer = configuration["Jwt:Issuer"] ?? configuration["JWT:Issuer"];
        var audience = configuration["Jwt:Audience"] ?? configuration["JWT:Audience"];
        var secret = configuration["Jwt:Secret"] ?? configuration["JWT:Secret"];

        if (string.IsNullOrWhiteSpace(secret))
            throw new InvalidOperationException("JWT secret is missing. Set Jwt:Secret in configuration.");

        var keyBytes = GetKeyBytes(secret);

        var tokenHandler = new JwtSecurityTokenHandler();
        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(ClaimTypes.Email, user.Email),
            }),
            Expires = DateTime.UtcNow.AddHours(24),
            Issuer = issuer,
            Audience = audience,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(keyBytes),
                SecurityAlgorithms.HmacSha256
            )
        };

        var token = tokenHandler.CreateToken(tokenDescriptor);
        return tokenHandler.WriteToken(token);
    }

    /// <summary>Supports either a Base64-encoded or plain UTF-8 secret, matching how appsettings stores it.</summary>
    public static byte[] GetKeyBytes(string secret)
    {
        byte[] keyBytes;
        try { keyBytes = Convert.FromBase64String(secret); }
        catch (FormatException) { keyBytes = Encoding.UTF8.GetBytes(secret); }

        if (keyBytes.Length < 16)
        {
            throw new ArgumentOutOfRangeException(
                nameof(secret),
                "JWT secret must be at least 128 bits (16 bytes). Provide a longer secret or a Base64-encoded 32+ byte value."
            );
        }

        return keyBytes;
    }
}
