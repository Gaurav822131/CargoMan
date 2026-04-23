using System.Security.Claims;
using System.Text;
using AuthService.Application.Commands;
using AuthService.Application.Interfaces;
using AuthService.Domain.Interfaces;
using AuthService.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using DotNetEnv;

var builder = WebApplication.CreateBuilder(args);

// Load .env file and add to configuration
Env.Load();
builder.Configuration.AddEnvironmentVariables();

builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddMediatR(cfg =>
    cfg.RegisterServicesFromAssembly(typeof(RegisterCommand).Assembly));

builder.Services.AddControllers();

var jwt = builder.Configuration.GetSection("JwtSettings");
var key = Encoding.UTF8.GetBytes(jwt["SecretKey"]!);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultSignInScheme       = CookieAuthenticationDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer           = true,
        ValidateAudience         = true,
        ValidateLifetime         = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer              = jwt["Issuer"],
        ValidAudience            = jwt["Audience"],
        IssuerSigningKey         = new SymmetricSecurityKey(key),
        ClockSkew                = TimeSpan.Zero,
        RoleClaimType            = ClaimTypes.Role,
        NameClaimType            = ClaimTypes.NameIdentifier
    };
})
.AddCookie()
.AddGoogle(options =>
{
    options.ClientId     = builder.Configuration["GoogleAuth:ClientId"]!;
    options.ClientSecret = builder.Configuration["GoogleAuth:ClientSecret"]!;
    options.CallbackPath = "/api/v1/auth/google-callback";
    options.Scope.Add("email");
    options.Scope.Add("profile");
});

builder.Services.AddAuthorization();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "CargoCMS Auth Service", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name         = "Authorization",
        Type         = SecuritySchemeType.Http,
        Scheme       = "bearer",
        BearerFormat = "JWT",
        In           = ParameterLocation.Header,
        Description  = "Paste your JWT token here (without Bearer prefix)"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" } },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Auth Service v1");
    c.RoutePrefix = string.Empty;
});

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.MapGet("/api/v1/auth/google", () =>
    Results.Challenge(
        new AuthenticationProperties { RedirectUri = "/api/v1/auth/google-callback" },
        new[] { GoogleDefaults.AuthenticationScheme }));

app.MapGet("/api/v1/auth/google-callback", async (
    HttpContext ctx,
    IUserRepository userRepo,
    IJwtService jwtSvc,
    AuthService.Application.Interfaces.IPasswordService pwdSvc,
    AuthService.Application.Interfaces.IEmailService emailSvc) =>
{
    var result = await ctx.AuthenticateAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    if (!result.Succeeded) return Results.BadRequest(new { succeeded=false, message="Google auth failed." });
    var claims    = result.Principal!.Claims.ToList();
    var email     = claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value ?? "";
    var firstName = claims.FirstOrDefault(c => c.Type == ClaimTypes.GivenName)?.Value ?? "";
    var lastName  = claims.FirstOrDefault(c => c.Type == ClaimTypes.Surname)?.Value ?? "";
    if (string.IsNullOrEmpty(email)) return Results.BadRequest(new { succeeded=false, message="No email from Google." });
    var user = await userRepo.GetByEmailAsync(email);
    if (user is null)
    {
        user = new AuthService.Domain.Entities.ApplicationUser { FirstName=firstName, LastName=lastName, Email=email, PhoneNumber="", PasswordHash=pwdSvc.HashPassword(Guid.NewGuid().ToString()), Role="Customer", Department="", IsEmailVerified=true, IsActive=true };
        await userRepo.AddAsync(user);
        await emailSvc.SendWelcomeEmailAsync(email, firstName + " " + lastName);
    }
    if (!user.IsActive) return Results.BadRequest(new { succeeded=false, message="Account disabled." });
    user.RefreshToken=jwtSvc.GenerateRefreshToken(); user.RefreshTokenExpiresAt=DateTime.UtcNow.AddDays(7);
    await userRepo.UpdateAsync(user);
    return Results.Ok(new { succeeded=true, message="Google login successful!", accessToken=jwtSvc.GenerateAccessToken(user), refreshToken=user.RefreshToken, user=new { user.Id, user.FullName, user.Email, user.Role } });
});

app.Run();
