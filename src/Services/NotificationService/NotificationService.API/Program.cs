using MassTransit;
using NotificationService.Infrastructure.Consumers;
using NotificationService.Infrastructure.Services;

var builder=WebApplication.CreateBuilder(args);
builder.Services.AddScoped<NotificationEmailService>();

// RabbitMQ — Subscribe to events from other services
builder.Services.AddMassTransit(x =>
{
    x.AddConsumer<ShipmentStatusConsumer>();
    x.AddConsumer<InvoiceGeneratedConsumer>();
    x.UsingRabbitMq((ctx,cfg) =>
    {
        cfg.Host(builder.Configuration["RabbitMQ:Host"]??$"rabbitmq://localhost",h=>{h.Username(builder.Configuration["RabbitMQ:Username"]??"guest");h.Password(builder.Configuration["RabbitMQ:Password"]??"guest");});
        cfg.ReceiveEndpoint("notification-shipment-status",e=>e.ConfigureConsumer<ShipmentStatusConsumer>(ctx));
        cfg.ReceiveEndpoint("notification-invoice-generated",e=>e.ConfigureConsumer<InvoiceGeneratedConsumer>(ctx));
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
var app=builder.Build();
app.UseSwagger();app.UseSwaggerUI(c=>{c.RoutePrefix=string.Empty;c.SwaggerEndpoint("/swagger/v1/swagger.json","Notification Service v1");});
app.MapControllers();
app.Run();
