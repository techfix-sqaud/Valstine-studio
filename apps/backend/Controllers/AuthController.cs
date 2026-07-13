using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ValstineStudio.Api.Data;
using ValstineStudio.Api.DTOs;
using ValstineStudio.Api.Helpers;
using ValstineStudio.Api.Models;

namespace ValstineStudio.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ApiDbContext _db;
    private readonly IConfiguration _configuration;

    public AuthController(ApiDbContext db, IConfiguration configuration)
    {
        _db = db;
        _configuration = configuration;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
            return BadRequest("Email and password are required.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == normalizedEmail))
            return Conflict("An account with this email already exists.");

        var user = new User
        {
            Email = normalizedEmail,
            PasswordHash = HashingManager.Hash(request.Password),
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(BuildAuthResponse(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.SingleOrDefaultAsync(u => u.Email == normalizedEmail);

        if (user is null || !HashingManager.Verify(request.Password, user.PasswordHash))
            return Unauthorized("Invalid email or password.");

        return Ok(BuildAuthResponse(user));
    }

    private AuthResponse BuildAuthResponse(User user) =>
        new(JwtTokenGenerator.GenerateToken(_configuration, user), user.Id, user.Email);
}
