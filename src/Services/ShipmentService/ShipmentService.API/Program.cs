using System.Security.Claims;
using System.Text;
using MassTransit;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using ShipmentService.Application.Commands;
using ShipmentService.Infrastructure;

var builder=WebApplication.CreateBuilder(args);
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddMediatR(cfg=>cfg.RegisterServicesFromAssembly(typeof(CreateShipmentCommand).Assembly));
builder.Services.AddControllers();

// RabbitMQ + MassTransit
builder.Services.AddMassTransit(x =>
{
    x.UsingRabbitMq((ctx, cfg) =>
    {
        cfg.Host(builder.Configuration["RabbitMQ:Host"]??$"rabbitmq://localhost", h =>
        {
            h.Username(builder.Configuration["RabbitMQ:Username"]??"guest");
            h.Password(builder.Configuration["RabbitMQ:Password"]??"guest");
        });
        cfg.ConfigureEndpoints(ctx);
    });
});

var jwt=builder.Configuration.GetSection("JwtSettings");var key=Encoding.UTF8.GetBytes(jwt["SecretKey"]!);
builder.Services.AddAuthentication(o=>{o.DefaultAuthenticateScheme=JwtBearerDefaults.AuthenticationScheme;o.DefaultChallengeScheme=JwtBearerDefaults.AuthenticationScheme;}).AddJwtBearer(o=>{o.TokenValidationParameters=new TokenValidationParameters{ValidateIssuer=true,ValidateAudience=true,ValidateLifetime=true,ValidateIssuerSigningKey=true,ValidIssuer=jwt["Issuer"],ValidAudience=jwt["Audience"],IssuerSigningKey=new SymmetricSecurityKey(key),ClockSkew=TimeSpan.Zero,RoleClaimType=ClaimTypes.Role,NameClaimType=ClaimTypes.NameIdentifier};});
builder.Services.AddAuthorization();builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c=>{c.SwaggerDoc("v1",new OpenApiInfo{Title="CargoCMS - Shipment Service",Version="v1"});c.AddSecurityDefinition("Bearer",new OpenApiSecurityScheme{Name="Authorization",Type=SecuritySchemeType.Http,Scheme="bearer",BearerFormat="JWT",In=ParameterLocation.Header});c.AddSecurityRequirement(new OpenApiSecurityRequirement{{new OpenApiSecurityScheme{Reference=new OpenApiReference{Type=ReferenceType.SecurityScheme,Id="Bearer"}},Array.Empty<string>()}});});
var app=builder.Build();
app.UseSwagger();app.UseSwaggerUI(c=>{c.SwaggerEndpoint("/swagger/v1/swagger.json","Shipment Service v1");c.RoutePrefix=string.Empty;});app.UseHttpsRedirection();app.UseAuthentication();app.UseAuthorization();app.MapControllers();app.Run();
