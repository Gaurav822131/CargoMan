# CargoMan Logistics System - Low-Level Design (LLD)

## Document Information
- **Project**: CargoMan Logistics Management System
- **Version**: 1.0
- **Date**: May 2026
- **Architecture**: Microservices with Clean Architecture
- **Technology Stack**: .NET 10, Angular 21, SQL Server, RabbitMQ

---

## Table of Contents
1. [System Overview](#1-system-overview)
2. [Architecture Diagrams](#2-architecture-diagrams)
3. [Microservices Design](#3-microservices-design)
4. [Database Design](#4-database-design)
5. [API Design](#5-api-design)
6. [Design Patterns](#6-design-patterns)
7. [Security Implementation](#7-security-implementation)
8. [Communication Patterns](#8-communication-patterns)
9. [Frontend Architecture](#9-frontend-architecture)
10. [Deployment Architecture](#10-deployment-architecture)

---

## 1. System Overview

### 1.1 Purpose
CargoMan is an enterprise-grade logistics management platform that handles end-to-end cargo operations including shipment tracking, fleet management, warehouse operations, customer management, billing, and analytics.

### 1.2 Key Features
- **Multi-tenant Architecture**: Supports multiple organizations
- **Real-time Tracking**: GPS-based shipment and vehicle tracking
- **Role-based Access Control**: 8 different user roles with granular permissions
- **Event-driven Architecture**: Asynchronous communication via RabbitMQ
- **Automated Billing**: Invoice generation and payment processing
- **Analytics Dashboard**: Real-time business intelligence

### 1.3 Technology Stack

#### Backend
- **.NET 10.0**: Latest C# framework with high performance
- **Entity Framework Core**: ORM for database operations
- **SQL Server**: Relational database for each microservice
- **MediatR**: CQRS pattern implementation
- **FluentValidation**: Request validation
- **Ocelot**: API Gateway for routing
- **MassTransit + RabbitMQ**: Event-driven messaging
- **JWT**: Stateless authentication
- **MailKit**: Email service

#### Frontend
- **Angular 21**: Modern SPA framework
- **TypeScript**: Type-safe JavaScript
- **RxJS**: Reactive programming
- **Signals**: State management
- **SCSS**: Styling with variables

---

## 2. Architecture Diagrams

### 2.1 High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          PRESENTATION LAYER                              │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Angular Frontend (Port 4200)                   │  │
│  │  • Components (Smart & Presentational)                           │  │
│  │  • Services (HTTP, State Management)                             │  │
│  │  • Guards (Auth, Role-based)                                     │  │
│  │  • Interceptors (Auth Token, Error Handling)                     │  │
│  │  • Routing (Lazy Loading)                                        │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────┬────────────────────────────────────────┘
                                 │ HTTPS/REST
                                 ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY LAYER                              │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                    Ocelot Gateway (Port 5000)                     │  │
│  │  • Request Routing                                               │  │
│  │  • Load Balancing                                                │  │
│  │  • Rate Limiting                                                 │  │
│  │  • JWT Validation                                                │  │
│  │  • Aggregation                                                   │  │
│  │  • Swagger Aggregation                                           │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└──┬────┬────┬────┬────┬────┬────┬──────────────────────────────────────┘
   │    │    │    │    │    │    │
   ▼    ▼    ▼    ▼    ▼    ▼    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        MICROSERVICES LAYER                               │
│                                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │   Auth   │  │ Customer │  │ Shipment │  │  Fleet   │  │Warehouse │ │
│  │ Service  │  │ Service  │  │ Service  │  │ Service  │  │ Service  │ │
│  │Port 5001 │  │Port 5002 │  │Port 5003 │  │Port 5004 │  │Port 5005 │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘ │
│       │             │             │             │             │        │
│  ┌────┴─────┐  ┌────┴─────┐  ┌────┴─────┐  ┌────┴─────┐  ┌────┴─────┐ │
│  │ Billing  │  │  Report  │  │Notifica- │  │          │  │          │ │
│  │ Service  │  │ Service  │  │   tion   │  │          │  │          │ │
│  │Port 5006 │  │Port 5007 │  │ Service  │  │          │  │          │ │
│  └────┬─────┘  └──────────┘  └────┬─────┘  └──────────┘  └──────────┘ │
└───────┼──────────────────────────┼─────────────────────────────────────┘
        │                          │
        │    ┌─────────────────────┴──────────────────────┐
        │    │         RabbitMQ Message Bus                │
        │    │  • ShipmentStatusChangedEvent              │
        │    │  • ShipmentDeliveredEvent                  │
        │    │  • InvoiceGeneratedEvent                   │
        │    │  • PaymentReceivedEvent                    │
        │    └────────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                          DATA LAYER                                      │
│                                                                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │
│  │  AuthDB  │  │CustomerDB│  │ShipmentDB│  │ FleetDB  │  │Warehouse │ │
│  │          │  │          │  │          │  │          │  │    DB    │ │
│  │SQL Server│  │SQL Server│  │SQL Server│  │SQL Server│  │SQL Server│ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │
│                                                                          │
│  ┌──────────┐  ┌──────────┐                                            │
│  │BillingDB │  │ ReportDB │                                            │
│  │          │  │          │                                            │
│  │SQL Server│  │SQL Server│                                            │
│  └──────────┘  └──────────┘                                            │
└─────────────────────────────────────────────────────────────────────────┘
```


### 2.2 Clean Architecture Layers (Per Microservice)

```
┌─────────────────────────────────────────────────────────────────┐
│                         API LAYER                                │
│  • Controllers (HTTP Endpoints)                                 │
│  • Middleware (Exception, Logging)                              │
│  • Program.cs (DI Configuration)                                │
│  • Filters (Authorization, Validation)                          │
│  Dependencies: Application Layer                                │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                    APPLICATION LAYER                             │
│  • Commands (Write Operations - CQRS)                           │
│  • Queries (Read Operations - CQRS)                             │
│  • Command/Query Handlers (MediatR)                             │
│  • DTOs (Data Transfer Objects)                                 │
│  • Validators (FluentValidation)                                │
│  • Mappers (Entity ↔ DTO)                                       │
│  • Interfaces (Service Contracts)                               │
│  Dependencies: Domain Layer                                     │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                      DOMAIN LAYER                                │
│  • Entities (Business Objects)                                  │
│  • Value Objects (Immutable)                                    │
│  • Domain Events                                                │
│  • Enums                                                        │
│  • Interfaces (Repository Contracts)                            │
│  • Business Rules & Validations                                 │
│  Dependencies: None (Pure Business Logic)                       │
└────────────────────────┬────────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                  INFRASTRUCTURE LAYER                            │
│  • DbContext (Entity Framework)                                 │
│  • Repositories (Data Access Implementation)                    │
│  • Migrations (Database Schema)                                 │
│  • External Services (Email, SMS, Payment)                      │
│  • Message Bus (RabbitMQ Consumers/Publishers)                  │
│  • DependencyInjection.cs (Service Registration)                │
│  Dependencies: Application, Domain                              │
└─────────────────────────────────────────────────────────────────┘
```

### 2.3 Request Flow Diagram

```
┌──────────────┐
│   Browser    │
└──────┬───────┘
       │ 1. HTTP Request (GET /api/v1/shipments?page=1&pageSize=10)
       │    Headers: Authorization: Bearer <JWT>
       ▼
┌──────────────────────────────────────────────────────────────┐
│                      API Gateway (Ocelot)                     │
│  1. Validate JWT Token                                       │
│  2. Extract User Claims (userId, role, email)                │
│  3. Route to Shipment Service (localhost:5003)               │
└──────┬───────────────────────────────────────────────────────┘
       │ 2. Forward Request
       ▼
┌──────────────────────────────────────────────────────────────┐
│              Shipment Service - API Layer                     │
│  ShipmentController.GetAll(page, pageSize)                   │
│  • [Authorize] attribute validates JWT                       │
│  • Extract user claims from HttpContext                      │
│  • Create GetAllShipmentsQuery                               │
└──────┬───────────────────────────────────────────────────────┘
       │ 3. Send Query via MediatR
       ▼
┌──────────────────────────────────────────────────────────────┐
│           Shipment Service - Application Layer                │
│  GetAllShipmentsHandler.Handle(query)                        │
│  • Validate query parameters                                 │
│  • Call repository                                           │
└──────┬───────────────────────────────────────────────────────┘
       │ 4. Call Repository Method
       ▼
┌──────────────────────────────────────────────────────────────┐
│         Shipment Service - Infrastructure Layer               │
│  ShipmentRepository.GetAllAsync(page, pageSize)              │
│  • Build EF Core query                                       │
│  • Apply pagination (Skip/Take)                              │
│  • Execute query against SQL Server                          │
└──────┬───────────────────────────────────────────────────────┘
       │ 5. Return Data
       ▼
┌──────────────────────────────────────────────────────────────┐
│           Shipment Service - Application Layer                │
│  GetAllShipmentsHandler                                      │
│  • Map entities to DTOs                                      │
│  • Create PagedResponse<ShipmentDto>                         │
│  • Return response                                           │
└──────┬───────────────────────────────────────────────────────┘
       │ 6. Return Response
       ▼
┌──────────────────────────────────────────────────────────────┐
│              Shipment Service - API Layer                     │
│  ShipmentController                                          │
│  • Return Ok(pagedResponse)                                  │
└──────┬───────────────────────────────────────────────────────┘
       │ 7. HTTP 200 OK + JSON Response
       ▼
┌──────────────────────────────────────────────────────────────┐
│                      API Gateway (Ocelot)                     │
│  • Forward response to client                                │
└──────┬───────────────────────────────────────────────────────┘
       │ 8. HTTP Response
       ▼
┌──────────────┐
│   Browser    │
│  • Angular   │
│  • Display   │
└──────────────┘
```


---

## 3. Microservices Design

### 3.1 AuthService (Port 5001)

#### 3.1.1 Responsibility
Handles user authentication, authorization, JWT token management, and user profile operations.

#### 3.1.2 Layer Structure

**API Layer**
```
AuthService.API/
├── Controllers/
│   ├── AuthController.cs          # Auth endpoints (login, register, etc.)
│   └── UserController.cs          # User management endpoints
├── Middlewares/
│   └── ExceptionMiddleware.cs     # Global error handling
├── Extensions/
│   └── ServiceExtensions.cs       # DI configuration helpers
├── Program.cs                     # Application entry point
└── appsettings.json              # Configuration
```

**Application Layer**
```
AuthService.Application/
├── Commands/
│   ├── RegisterCommand.cs         # User registration
│   ├── LoginCommand.cs            # User login
│   ├── VerifyOtpCommand.cs        # Email verification
│   ├── ForgotPasswordCommand.cs   # Password reset request
│   ├── ResetPasswordCommand.cs    # Password reset
│   ├── RefreshTokenCommand.cs     # Token refresh
│   └── LogoutCommand.cs           # User logout
├── Queries/
│   ├── GetUserByIdQuery.cs        # Get user details
│   ├── GetAllUsersQuery.cs        # List users (paginated)
│   └── GetUserProfileQuery.cs     # Get profile
├── DTOs/
│   ├── RegisterRequest.cs
│   ├── LoginRequest.cs
│   ├── AuthResponse.cs
│   └── UserDto.cs
├── Validators/
│   ├── RegisterValidator.cs       # FluentValidation rules
│   └── LoginValidator.cs
├── Mappings/
│   └── UserMapper.cs              # Entity ↔ DTO mapping
└── Interfaces/
    ├── IJwtService.cs
    ├── IPasswordService.cs
    └── IEmailService.cs
```

**Domain Layer**
```
AuthService.Domain/
├── Entities/
│   └── ApplicationUser.cs         # User entity
├── Enums/
│   └── UserRole.cs                # SuperAdmin, Admin, etc.
├── ValueObjects/
│   └── Email.cs                   # Email value object
├── Events/
│   └── UserRegisteredEvent.cs     # Domain event
└── Interfaces/
    └── IUserRepository.cs         # Repository contract
```

**Infrastructure Layer**
```
AuthService.Infrastructure/
├── Persistence/
│   ├── AuthDbContext.cs           # EF Core DbContext
│   └── Migrations/                # Database migrations
├── Repositories/
│   └── UserRepository.cs          # Repository implementation
├── Services/
│   ├── JwtService.cs              # JWT generation/validation
│   ├── PasswordService.cs         # Password hashing (BCrypt)
│   └── EmailService.cs            # Email sending (MailKit)
└── DependencyInjection.cs         # Service registration
```

#### 3.1.3 Key Classes

**ApplicationUser Entity**
```csharp
public class ApplicationUser
{
    public Guid Id { get; set; }
    public string FirstName { get; set; }
    public string LastName { get; set; }
    public string FullName => $"{FirstName} {LastName}";
    public string Email { get; set; }
    public string PhoneNumber { get; set; }
    public string PasswordHash { get; set; }
    public string Role { get; set; }  // SuperAdmin, Admin, etc.
    public string Department { get; set; }
    
    // Email Verification
    public bool IsEmailVerified { get; set; }
    public string? EmailVerificationToken { get; set; }
    public DateTime? EmailVerificationExpiry { get; set; }
    
    // Password Reset
    public string? PasswordResetToken { get; set; }
    public DateTime? PasswordResetExpiry { get; set; }
    
    // Refresh Token
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiresAt { get; set; }
    
    // Audit
    public bool IsActive { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? DeletedAt { get; set; }
}
```

**JWT Service Implementation**
```csharp
public class JwtService : IJwtService
{
    private readonly IConfiguration _config;
    
    public string GenerateAccessToken(ApplicationUser user)
    {
        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_config["JwtSettings:SecretKey"]));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiry = DateTime.UtcNow.AddMinutes(
            int.Parse(_config["JwtSettings:AccessTokenExpiryMinutes"]));

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role),
            new Claim("fullName", user.FullName),
            new Claim("department", user.Department)
        };

        var token = new JwtSecurityToken(
            issuer: _config["JwtSettings:Issuer"],
            audience: _config["JwtSettings:Audience"],
            claims: claims,
            expires: expiry,
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
    
    public string GenerateRefreshToken()
    {
        var bytes = new byte[64];
        using var rng = RandomNumberGenerator.Create();
        rng.GetBytes(bytes);
        return Convert.ToBase64String(bytes);
    }
}
```

#### 3.1.4 Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    REGISTRATION FLOW                         │
└─────────────────────────────────────────────────────────────┘

1. User submits registration form
   ↓
2. RegisterCommand created with user data
   ↓
3. RegisterValidator validates input
   ↓
4. Check if email already exists
   ↓
5. Hash password using BCrypt
   ↓
6. Generate email verification token (6-digit OTP)
   ↓
7. Save user to database (IsEmailVerified = false)
   ↓
8. Send verification email with OTP
   ↓
9. Return success message

┌─────────────────────────────────────────────────────────────┐
│                  EMAIL VERIFICATION FLOW                     │
└─────────────────────────────────────────────────────────────┘

1. User enters OTP from email
   ↓
2. VerifyOtpCommand created
   ↓
3. Find user by email
   ↓
4. Validate OTP matches and not expired
   ↓
5. Set IsEmailVerified = true
   ↓
6. Clear verification token
   ↓
7. Return success message

┌─────────────────────────────────────────────────────────────┐
│                      LOGIN FLOW                              │
└─────────────────────────────────────────────────────────────┘

1. User submits email and password
   ↓
2. LoginCommand created
   ↓
3. Find user by email
   ↓
4. Verify password hash
   ↓
5. Check if email is verified
   ↓
6. Check if account is active
   ↓
7. Generate JWT access token (15 min expiry)
   ↓
8. Generate refresh token (7 days expiry)
   ↓
9. Save refresh token to database
   ↓
10. Return AuthResponse with both tokens

┌─────────────────────────────────────────────────────────────┐
│                   TOKEN REFRESH FLOW                         │
└─────────────────────────────────────────────────────────────┘

1. Access token expires
   ↓
2. Frontend sends refresh token
   ↓
3. RefreshTokenCommand created
   ↓
4. Find user by refresh token
   ↓
5. Validate token not expired
   ↓
6. Generate new access token
   ↓
7. Optionally rotate refresh token
   ↓
8. Return new tokens
```

#### 3.1.5 API Endpoints

```
POST   /api/v1/auth/register
POST   /api/v1/auth/verify-otp
POST   /api/v1/auth/resend-otp
POST   /api/v1/auth/login
POST   /api/v1/auth/forgot-password
POST   /api/v1/auth/reset-password
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
GET    /api/v1/users
GET    /api/v1/users/{id}
POST   /api/v1/users
PUT    /api/v1/users/{id}
DELETE /api/v1/users/{id}
GET    /api/v1/users/me
PUT    /api/v1/users/me
```


### 3.2 ShipmentService (Port 5003)

#### 3.2.1 Responsibility
Core service managing shipment lifecycle, tracking, status updates, and driver/vehicle assignment.

#### 3.2.2 Domain Model

**Shipment Entity**
```csharp
public class Shipment
{
    public Guid Id { get; set; }
    public string TrackingNumber { get; set; }  // CGO-2025-001234
    
    // Customer Information
    public Guid CustomerId { get; set; }
    public string CustomerEmail { get; set; }
    public string CustomerName { get; set; }
    
    // Origin Details
    public string SenderName { get; set; }
    public string SenderPhone { get; set; }
    public string SenderAddress { get; set; }
    public string SenderCity { get; set; }
    public string SenderState { get; set; }
    public string SenderPostalCode { get; set; }
    
    // Destination Details
    public string RecipientName { get; set; }
    public string RecipientPhone { get; set; }
    public string RecipientAddress { get; set; }
    public string RecipientCity { get; set; }
    public string RecipientState { get; set; }
    public string RecipientPostalCode { get; set; }
    
    // Cargo Details
    public CargoType CargoType { get; set; }
    public string CargoDescription { get; set; }
    public decimal WeightKg { get; set; }
    public int Quantity { get; set; }
    public decimal DeclaredValue { get; set; }
    
    // Service Details
    public ServiceType ServiceType { get; set; }
    public PaymentMode PaymentMode { get; set; }
    public decimal TotalAmount { get; set; }
    
    // Status & Tracking
    public ShipmentStatus Status { get; set; }
    public DateTime? EstimatedDeliveryDate { get; set; }
    public DateTime? ActualDeliveryDate { get; set; }
    
    // Assignment
    public Guid? AssignedDriverId { get; set; }
    public Guid? AssignedVehicleId { get; set; }
    public DateTime? AssignedAt { get; set; }
    
    // Tracking History
    public List<ShipmentTracking> TrackingHistory { get; set; }
    
    // Audit
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public Guid CreatedBy { get; set; }
}

public class ShipmentTracking
{
    public Guid Id { get; set; }
    public Guid ShipmentId { get; set; }
    public ShipmentStatus Status { get; set; }
    public string Location { get; set; }
    public string Notes { get; set; }
    public string UpdatedByName { get; set; }
    public DateTime Timestamp { get; set; }
}
```

**Enums**
```csharp
public enum ShipmentStatus
{
    Pending = 0,
    Booked = 1,
    PickedUp = 2,
    InTransit = 3,
    AtWarehouse = 4,
    OutForDelivery = 5,
    Delivered = 6,
    FailedDelivery = 7,
    Cancelled = 8,
    Returned = 9
}

public enum CargoType
{
    Standard = 0,
    Fragile = 1,
    Perishable = 2,
    Hazardous = 3,
    Valuable = 4,
    Oversized = 5
}

public enum ServiceType
{
    Standard = 0,
    Express = 1,
    SameDay = 2,
    International = 3,
    Economy = 4
}

public enum PaymentMode
{
    Prepaid = 0,
    CashOnDelivery = 1,
    ThirdParty = 2
}
```

#### 3.2.3 Repository Implementation

```csharp
public class ShipmentRepository : IShipmentRepository
{
    private readonly ShipmentDbContext _db;

    public async Task<(IEnumerable<Shipment>, int)> GetAllAsync(
        int page, int size, string? search, ShipmentStatus? status)
    {
        var query = _db.Shipments
            .Include(s => s.TrackingHistory)
            .AsQueryable();

        // Apply search filter
        if (!string.IsNullOrEmpty(search))
        {
            query = query.Where(s =>
                s.TrackingNumber.Contains(search) ||
                s.CustomerEmail.Contains(search) ||
                s.RecipientName.Contains(search));
        }

        // Apply status filter
        if (status.HasValue)
        {
            query = query.Where(s => s.Status == status.Value);
        }

        // Get total count before pagination
        var total = await query.CountAsync();

        // Apply pagination
        var items = await query
            .OrderByDescending(s => s.CreatedAt)
            .Skip((page - 1) * size)
            .Take(size)
            .ToListAsync();

        return (items, total);
    }

    public async Task<Shipment> AddAsync(Shipment shipment)
    {
        await _db.Shipments.AddAsync(shipment);
        await _db.SaveChangesAsync();
        return shipment;
    }

    public async Task UpdateAsync(Shipment shipment)
    {
        _db.Shipments.Update(shipment);
        await _db.SaveChangesAsync();
    }

    public async Task AddTrackingAsync(ShipmentTracking tracking)
    {
        await _db.ShipmentTrackings.AddAsync(tracking);
        await _db.SaveChangesAsync();
    }
}
```

#### 3.2.4 CQRS Implementation

**Create Shipment Command**
```csharp
public record CreateShipmentCommand(
    CreateShipmentRequest Request,
    Guid CustomerId,
    string CustomerEmail
) : IRequest<ApiResponse<ShipmentDto>>;

public class CreateShipmentHandler 
    : IRequestHandler<CreateShipmentCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    private readonly IPublishEndpoint _bus;

    public async Task<ApiResponse<ShipmentDto>> Handle(
        CreateShipmentCommand cmd, CancellationToken ct)
    {
        // 1. Generate tracking number
        var trackingNumber = await _repo.GenerateTrackingNumberAsync();

        // 2. Create shipment entity
        var shipment = new Shipment
        {
            Id = Guid.NewGuid(),
            TrackingNumber = trackingNumber,
            CustomerId = cmd.CustomerId,
            CustomerEmail = cmd.CustomerEmail,
            // ... map other properties
            Status = ShipmentStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            CreatedBy = cmd.CustomerId
        };

        // 3. Save to database
        await _repo.AddAsync(shipment);

        // 4. Add initial tracking entry
        await _repo.AddTrackingAsync(new ShipmentTracking
        {
            ShipmentId = shipment.Id,
            Status = ShipmentStatus.Pending,
            Location = shipment.SenderCity,
            Notes = "Shipment created",
            Timestamp = DateTime.UtcNow
        });

        // 5. Publish event
        await _bus.Publish(new ShipmentCreatedEvent
        {
            ShipmentId = shipment.Id,
            TrackingNumber = trackingNumber,
            CustomerEmail = cmd.CustomerEmail
        });

        // 6. Return response
        return ApiResponse<ShipmentDto>.Success(
            ShipmentMapper.MapToDto(shipment),
            "Shipment created successfully");
    }
}
```

**Update Status Command**
```csharp
public record UpdateShipmentStatusCommand(
    Guid ShipmentId,
    UpdateShipmentStatusRequest Request,
    string UpdatedByName
) : IRequest<ApiResponse<ShipmentDto>>;

public class UpdateShipmentStatusHandler 
    : IRequestHandler<UpdateShipmentStatusCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    private readonly IPublishEndpoint _bus;

    public async Task<ApiResponse<ShipmentDto>> Handle(
        UpdateShipmentStatusCommand cmd, CancellationToken ct)
    {
        // 1. Get shipment
        var shipment = await _repo.GetByIdAsync(cmd.ShipmentId);
        if (shipment == null)
            return ApiResponse<ShipmentDto>.Failure("Shipment not found");

        // 2. Validate status transition
        if (!IsValidTransition(shipment.Status, cmd.Request.NewStatus))
            return ApiResponse<ShipmentDto>.Failure("Invalid status transition");

        // 3. Update status
        shipment.Status = cmd.Request.NewStatus;
        shipment.UpdatedAt = DateTime.UtcNow;

        if (cmd.Request.NewStatus == ShipmentStatus.Delivered)
        {
            shipment.ActualDeliveryDate = DateTime.UtcNow;
        }

        await _repo.UpdateAsync(shipment);

        // 4. Add tracking entry
        await _repo.AddTrackingAsync(new ShipmentTracking
        {
            ShipmentId = shipment.Id,
            Status = cmd.Request.NewStatus,
            Location = cmd.Request.Location,
            Notes = cmd.Request.Notes,
            UpdatedByName = cmd.UpdatedByName,
            Timestamp = DateTime.UtcNow
        });

        // 5. Publish event
        await _bus.Publish(new ShipmentStatusChangedEvent
        {
            ShipmentId = shipment.Id,
            TrackingNumber = shipment.TrackingNumber,
            OldStatus = shipment.Status,
            NewStatus = cmd.Request.NewStatus,
            CustomerEmail = shipment.CustomerEmail
        });

        // 6. If delivered, trigger invoice generation
        if (cmd.Request.NewStatus == ShipmentStatus.Delivered)
        {
            await _bus.Publish(new ShipmentDeliveredEvent
            {
                ShipmentId = shipment.Id,
                TrackingNumber = shipment.TrackingNumber,
                CustomerId = shipment.CustomerId,
                TotalAmount = shipment.TotalAmount
            });
        }

        return ApiResponse<ShipmentDto>.Success(
            ShipmentMapper.MapToDto(shipment));
    }

    private bool IsValidTransition(ShipmentStatus from, ShipmentStatus to)
    {
        // Define valid transitions
        return (from, to) switch
        {
            (ShipmentStatus.Pending, ShipmentStatus.Booked) => true,
            (ShipmentStatus.Booked, ShipmentStatus.PickedUp) => true,
            (ShipmentStatus.PickedUp, ShipmentStatus.InTransit) => true,
            (ShipmentStatus.InTransit, ShipmentStatus.AtWarehouse) => true,
            (ShipmentStatus.AtWarehouse, ShipmentStatus.OutForDelivery) => true,
            (ShipmentStatus.OutForDelivery, ShipmentStatus.Delivered) => true,
            (ShipmentStatus.OutForDelivery, ShipmentStatus.FailedDelivery) => true,
            _ => false
        };
    }
}
```

#### 3.2.5 API Endpoints

```
GET    /api/v1/shipments                      # List all (paginated, filtered)
GET    /api/v1/shipments/{id}                 # Get by ID
GET    /api/v1/shipments/track/{trackingNum}  # Public tracking
POST   /api/v1/shipments                      # Create shipment
PATCH  /api/v1/shipments/{id}/assign          # Assign driver/vehicle
PATCH  /api/v1/shipments/{id}/status          # Update status
DELETE /api/v1/shipments/{id}                 # Cancel shipment
GET    /api/v1/shipments/my-shipments         # Customer's shipments
GET    /api/v1/shipments/my-deliveries        # Driver's deliveries
GET    /api/v1/shipments/available-drivers    # Get available drivers
GET    /api/v1/shipments/check-driver/{id}    # Check driver compatibility
```


---

## 4. Database Design

### 4.1 Database Per Service Pattern

Each microservice has its own isolated database to ensure:
- **Data Independence**: Services don't share databases
- **Scalability**: Each DB can scale independently
- **Resilience**: DB failure affects only one service
- **Technology Freedom**: Can use different DB types per service

### 4.2 AuthService Database Schema

```sql
-- Users Table
CREATE TABLE Users (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    FirstName NVARCHAR(100) NOT NULL,
    LastName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(255) NOT NULL UNIQUE,
    PhoneNumber NVARCHAR(20),
    PasswordHash NVARCHAR(500) NOT NULL,
    Role NVARCHAR(50) NOT NULL,
    Department NVARCHAR(100),
    
    -- Email Verification
    IsEmailVerified BIT NOT NULL DEFAULT 0,
    EmailVerificationToken NVARCHAR(10),
    EmailVerificationExpiry DATETIME2,
    
    -- Password Reset
    PasswordResetToken NVARCHAR(10),
    PasswordResetExpiry DATETIME2,
    
    -- Refresh Token
    RefreshToken NVARCHAR(500),
    RefreshTokenExpiresAt DATETIME2,
    
    -- Audit
    IsActive BIT NOT NULL DEFAULT 1,
    IsDeleted BIT NOT NULL DEFAULT 0,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2,
    DeletedAt DATETIME2,
    
    INDEX IX_Users_Email (Email),
    INDEX IX_Users_Role (Role),
    INDEX IX_Users_IsActive (IsActive)
);
```

### 4.3 ShipmentService Database Schema

```sql
-- Shipments Table
CREATE TABLE Shipments (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TrackingNumber NVARCHAR(50) NOT NULL UNIQUE,
    
    -- Customer
    CustomerId UNIQUEIDENTIFIER NOT NULL,
    CustomerEmail NVARCHAR(255) NOT NULL,
    CustomerName NVARCHAR(200),
    
    -- Origin
    SenderName NVARCHAR(200) NOT NULL,
    SenderPhone NVARCHAR(20) NOT NULL,
    SenderAddress NVARCHAR(500) NOT NULL,
    SenderCity NVARCHAR(100) NOT NULL,
    SenderState NVARCHAR(100) NOT NULL,
    SenderPostalCode NVARCHAR(20) NOT NULL,
    
    -- Destination
    RecipientName NVARCHAR(200) NOT NULL,
    RecipientPhone NVARCHAR(20) NOT NULL,
    RecipientAddress NVARCHAR(500) NOT NULL,
    RecipientCity NVARCHAR(100) NOT NULL,
    RecipientState NVARCHAR(100) NOT NULL,
    RecipientPostalCode NVARCHAR(20) NOT NULL,
    
    -- Cargo
    CargoType INT NOT NULL,
    CargoDescription NVARCHAR(500) NOT NULL,
    WeightKg DECIMAL(10,2) NOT NULL,
    Quantity INT NOT NULL,
    DeclaredValue DECIMAL(18,2) NOT NULL,
    
    -- Service
    ServiceType INT NOT NULL,
    PaymentMode INT NOT NULL,
    TotalAmount DECIMAL(18,2) NOT NULL,
    
    -- Status
    Status INT NOT NULL,
    EstimatedDeliveryDate DATETIME2,
    ActualDeliveryDate DATETIME2,
    
    -- Assignment
    AssignedDriverId UNIQUEIDENTIFIER,
    AssignedVehicleId UNIQUEIDENTIFIER,
    AssignedAt DATETIME2,
    
    -- Audit
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2,
    CreatedBy UNIQUEIDENTIFIER NOT NULL,
    
    INDEX IX_Shipments_TrackingNumber (TrackingNumber),
    INDEX IX_Shipments_CustomerId (CustomerId),
    INDEX IX_Shipments_Status (Status),
    INDEX IX_Shipments_CreatedAt (CreatedAt DESC),
    INDEX IX_Shipments_AssignedDriverId (AssignedDriverId)
);

-- Shipment Tracking History
CREATE TABLE ShipmentTrackings (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    ShipmentId UNIQUEIDENTIFIER NOT NULL,
    Status INT NOT NULL,
    Location NVARCHAR(200) NOT NULL,
    Notes NVARCHAR(1000),
    UpdatedByName NVARCHAR(200),
    Timestamp DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    
    FOREIGN KEY (ShipmentId) REFERENCES Shipments(Id) ON DELETE CASCADE,
    INDEX IX_ShipmentTrackings_ShipmentId (ShipmentId),
    INDEX IX_ShipmentTrackings_Timestamp (Timestamp DESC)
);
```

### 4.4 CustomerService Database Schema

```sql
CREATE TABLE Customers (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    UserId UNIQUEIDENTIFIER NOT NULL,
    CustomerCode NVARCHAR(20) NOT NULL UNIQUE,
    CompanyName NVARCHAR(200),
    ContactPerson NVARCHAR(200) NOT NULL,
    Email NVARCHAR(255) NOT NULL,
    PhoneNumber NVARCHAR(20) NOT NULL,
    
    -- Address
    Address NVARCHAR(500),
    City NVARCHAR(100),
    State NVARCHAR(100),
    Country NVARCHAR(100),
    PostalCode NVARCHAR(20),
    
    -- Business
    TaxId NVARCHAR(50),
    Status INT NOT NULL DEFAULT 0,
    
    -- Audit
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2,
    CreatedBy UNIQUEIDENTIFIER NOT NULL,
    
    INDEX IX_Customers_Email (Email),
    INDEX IX_Customers_CustomerCode (CustomerCode),
    INDEX IX_Customers_Status (Status)
);
```

### 4.5 BillingService Database Schema

```sql
-- Invoices Table
CREATE TABLE Invoices (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    InvoiceNumber NVARCHAR(50) NOT NULL UNIQUE,
    TrackingNumber NVARCHAR(50) NOT NULL,
    
    -- Customer
    CustomerId UNIQUEIDENTIFIER NOT NULL,
    CustomerName NVARCHAR(200) NOT NULL,
    CustomerEmail NVARCHAR(255) NOT NULL,
    CustomerAddress NVARCHAR(500),
    
    -- Shipment Details
    CargoType NVARCHAR(50),
    ServiceType NVARCHAR(50),
    Weight DECIMAL(10,2),
    
    -- Charges
    BaseFreight DECIMAL(18,2) NOT NULL,
    FuelSurcharge DECIMAL(18,2) NOT NULL,
    CargoSurcharge DECIMAL(18,2) NOT NULL,
    InsuranceAmount DECIMAL(18,2) NOT NULL,
    HandlingFee DECIMAL(18,2) NOT NULL,
    TaxRate DECIMAL(5,2) NOT NULL,
    TaxAmount DECIMAL(18,2) NOT NULL,
    TotalAmount DECIMAL(18,2) NOT NULL,
    PaidAmount DECIMAL(18,2) NOT NULL DEFAULT 0,
    BalanceAmount DECIMAL(18,2) NOT NULL,
    
    -- Status
    Status INT NOT NULL,
    InvoiceDate DATETIME2 NOT NULL,
    DueDate DATETIME2 NOT NULL,
    PaymentTermsDays INT NOT NULL DEFAULT 30,
    
    Notes NVARCHAR(1000),
    
    -- Audit
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    UpdatedAt DATETIME2,
    CreatedBy UNIQUEIDENTIFIER NOT NULL,
    
    INDEX IX_Invoices_InvoiceNumber (InvoiceNumber),
    INDEX IX_Invoices_TrackingNumber (TrackingNumber),
    INDEX IX_Invoices_CustomerId (CustomerId),
    INDEX IX_Invoices_Status (Status),
    INDEX IX_Invoices_DueDate (DueDate)
);

-- Payments Table
CREATE TABLE Payments (
    Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    InvoiceId UNIQUEIDENTIFIER NOT NULL,
    Amount DECIMAL(18,2) NOT NULL,
    Method INT NOT NULL,
    ReferenceNumber NVARCHAR(100),
    
    -- Razorpay
    RazorpayOrderId NVARCHAR(100),
    RazorpayPaymentId NVARCHAR(100),
    RazorpaySignature NVARCHAR(500),
    
    Status INT NOT NULL,
    PaymentDate DATETIME2 NOT NULL,
    RecordedBy UNIQUEIDENTIFIER NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
    
    FOREIGN KEY (InvoiceId) REFERENCES Invoices(Id),
    INDEX IX_Payments_InvoiceId (InvoiceId),
    INDEX IX_Payments_PaymentDate (PaymentDate DESC)
);
```

---

## 5. API Design

### 5.1 RESTful API Conventions

**HTTP Methods**
- `GET`: Retrieve resources (idempotent, cacheable)
- `POST`: Create new resources
- `PUT`: Full update of resource
- `PATCH`: Partial update of resource
- `DELETE`: Remove resource

**Status Codes**
- `200 OK`: Successful GET, PUT, PATCH
- `201 Created`: Successful POST
- `204 No Content`: Successful DELETE
- `400 Bad Request`: Validation error
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource doesn't exist
- `500 Internal Server Error`: Server error

**Response Format**
```json
{
  "succeeded": true,
  "message": "Operation successful",
  "data": { ... },
  "errors": []
}
```

**Paginated Response**
```json
{
  "succeeded": true,
  "data": [ ... ],
  "page": 1,
  "pageSize": 10,
  "totalRecords": 156,
  "totalPages": 16
}
```

### 5.2 API Gateway Routes (Ocelot)

```json
{
  "Routes": [
    {
      "DownstreamPathTemplate": "/api/v1/auth/{everything}",
      "DownstreamScheme": "http",
      "DownstreamHostAndPorts": [
        { "Host": "localhost", "Port": 5001 }
      ],
      "UpstreamPathTemplate": "/api/v1/auth/{everything}",
      "UpstreamHttpMethod": ["GET", "POST", "PUT", "PATCH", "DELETE"]
    },
    {
      "DownstreamPathTemplate": "/api/v1/shipments/{everything}",
      "DownstreamScheme": "http",
      "DownstreamHostAndPorts": [
        { "Host": "localhost", "Port": 5003 }
      ],
      "UpstreamPathTemplate": "/api/v1/shipments/{everything}",
      "UpstreamHttpMethod": ["GET", "POST", "PUT", "PATCH", "DELETE"],
      "AuthenticationOptions": {
        "AuthenticationProviderKey": "Bearer"
      }
    }
  ]
}
```

### 5.3 Complete API Endpoints

#### AuthService Endpoints
```
POST   /api/v1/auth/register              # Register new user
POST   /api/v1/auth/verify-otp            # Verify email OTP
POST   /api/v1/auth/resend-otp            # Resend OTP
POST   /api/v1/auth/login                 # Login
POST   /api/v1/auth/forgot-password       # Request password reset
POST   /api/v1/auth/reset-password        # Reset password
POST   /api/v1/auth/refresh               # Refresh token
POST   /api/v1/auth/logout                # Logout
GET    /api/v1/users                      # List users (Admin)
GET    /api/v1/users/{id}                 # Get user
POST   /api/v1/users                      # Create user (Admin)
PUT    /api/v1/users/{id}                 # Update user
DELETE /api/v1/users/{id}                 # Delete user
GET    /api/v1/users/me                   # Get current user
PUT    /api/v1/users/me                   # Update profile
```

#### ShipmentService Endpoints
```
GET    /api/v1/shipments                  # List shipments
GET    /api/v1/shipments/{id}             # Get shipment
GET    /api/v1/shipments/track/{number}   # Track shipment (public)
POST   /api/v1/shipments                  # Create shipment
PATCH  /api/v1/shipments/{id}/assign      # Assign driver/vehicle
PATCH  /api/v1/shipments/{id}/status      # Update status
DELETE /api/v1/shipments/{id}             # Cancel shipment
GET    /api/v1/shipments/my-shipments     # Customer shipments
GET    /api/v1/shipments/my-deliveries    # Driver deliveries
```

#### CustomerService Endpoints
```
GET    /api/v1/customers                  # List customers
GET    /api/v1/customers/{id}             # Get customer
POST   /api/v1/customers                  # Create customer
PUT    /api/v1/customers/{id}             # Update customer
DELETE /api/v1/customers/{id}             # Delete customer
GET    /api/v1/customers/my-profile       # Get my profile
```

#### FleetService Endpoints
```
GET    /api/v1/vehicles                   # List vehicles
GET    /api/v1/vehicles/{id}              # Get vehicle
POST   /api/v1/vehicles                   # Register vehicle
PUT    /api/v1/vehicles/{id}              # Update vehicle
DELETE /api/v1/vehicles/{id}              # Remove vehicle
GET    /api/v1/vehicles/available         # Available vehicles
```

#### BillingService Endpoints
```
GET    /api/v1/billing/invoices           # List invoices
GET    /api/v1/billing/invoices/{id}      # Get invoice
POST   /api/v1/billing/invoices           # Generate invoice
GET    /api/v1/billing/invoices/{id}/pdf  # Download PDF
POST   /api/v1/billing/pay/initiate       # Initiate payment
POST   /api/v1/billing/pay/verify         # Verify payment
POST   /api/v1/billing/pay                # Record offline payment
```

---

## 6. Design Patterns

### 6.1 CQRS (Command Query Responsibility Segregation)

**Concept**: Separate read and write operations into different models.

**Benefits**:
- Optimized queries for reads
- Complex business logic in commands
- Better scalability
- Clear separation of concerns

**Implementation**:
```csharp
// Command (Write)
public record CreateShipmentCommand(...) : IRequest<ApiResponse<ShipmentDto>>;

public class CreateShipmentHandler 
    : IRequestHandler<CreateShipmentCommand, ApiResponse<ShipmentDto>>
{
    public async Task<ApiResponse<ShipmentDto>> Handle(...)
    {
        // Business logic, validation, persistence
    }
}

// Query (Read)
public record GetAllShipmentsQuery(...) : IRequest<PagedResponse<ShipmentDto>>;

public class GetAllShipmentsHandler 
    : IRequestHandler<GetAllShipmentsQuery, PagedResponse<ShipmentDto>>
{
    public async Task<PagedResponse<ShipmentDto>> Handle(...)
    {
        // Simple data retrieval, no business logic
    }
}
```

### 6.2 Repository Pattern

**Concept**: Abstraction layer between domain and data access.

**Benefits**:
- Testability (easy to mock)
- Centralized data access logic
- Database independence
- Consistent API

**Implementation**:
```csharp
// Interface (Domain Layer)
public interface IShipmentRepository
{
    Task<Shipment?> GetByIdAsync(Guid id);
    Task<(IEnumerable<Shipment>, int)> GetAllAsync(int page, int size);
    Task<Shipment> AddAsync(Shipment shipment);
    Task UpdateAsync(Shipment shipment);
}

// Implementation (Infrastructure Layer)
public class ShipmentRepository : IShipmentRepository
{
    private readonly ShipmentDbContext _db;
    
    public ShipmentRepository(ShipmentDbContext db) => _db = db;
    
    public async Task<Shipment?> GetByIdAsync(Guid id)
        => await _db.Shipments.FindAsync(id);
}
```

### 6.3 Dependency Injection

**Concept**: Inversion of Control for loose coupling.

**Registration**:
```csharp
// DependencyInjection.cs
public static IServiceCollection AddInfrastructure(
    this IServiceCollection services, IConfiguration config)
{
    services.AddDbContext<ShipmentDbContext>(...);
    services.AddScoped<IShipmentRepository, ShipmentRepository>();
    return services;
}

// Program.cs
builder.Services.AddInfrastructure(builder.Configuration);
```

**Usage**:
```csharp
public class ShipmentController : ControllerBase
{
    private readonly IMediator _mediator;
    
    // Constructor injection
    public ShipmentController(IMediator mediator) => _mediator = mediator;
}
```

### 6.4 Event-Driven Architecture

**Concept**: Services communicate via asynchronous events.

**Publisher**:
```csharp
public class UpdateShipmentStatusHandler
{
    private readonly IPublishEndpoint _bus;
    
    public async Task Handle(...)
    {
        // Update shipment status
        
        // Publish event
        await _bus.Publish(new ShipmentDeliveredEvent
        {
            ShipmentId = shipment.Id,
            TrackingNumber = shipment.TrackingNumber,
            CustomerId = shipment.CustomerId
        });
    }
}
```

**Consumer**:
```csharp
public class ShipmentDeliveredConsumer 
    : IConsumer<ShipmentDeliveredEvent>
{
    private readonly IBillingRepository _repo;
    
    public async Task Consume(ConsumeContext<ShipmentDeliveredEvent> context)
    {
        var evt = context.Message;
        
        // Generate invoice automatically
        var invoice = await GenerateInvoice(evt.ShipmentId);
        await _repo.AddAsync(invoice);
    }
}
```


---

## 7. Security Implementation

### 7.1 JWT Authentication

**Token Structure**:
```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "user-guid",
    "email": "user@example.com",
    "role": "OperationsManager",
    "fullName": "John Doe",
    "department": "Operations",
    "exp": 1735689600,
    "iat": 1735688700
  },
  "signature": "..."
}
```

**Token Generation**:
```csharp
public string GenerateAccessToken(ApplicationUser user)
{
    var key = new SymmetricSecurityKey(
        Encoding.UTF8.GetBytes(_config["JwtSettings:SecretKey"]));
    var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
    var expiry = DateTime.UtcNow.AddMinutes(15);

    var claims = new[]
    {
        new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
        new Claim(ClaimTypes.Email, user.Email),
        new Claim(ClaimTypes.Role, user.Role),
        new Claim("fullName", user.FullName)
    };

    var token = new JwtSecurityToken(
        issuer: _config["JwtSettings:Issuer"],
        audience: _config["JwtSettings:Audience"],
        claims: claims,
        expires: expiry,
        signingCredentials: creds);

    return new JwtSecurityTokenHandler().WriteToken(token);
}
```

**Token Validation (API Gateway)**:
```csharp
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt["Issuer"],
            ValidAudience = jwt["Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ClockSkew = TimeSpan.Zero
        };
    });
```

### 7.2 Role-Based Access Control (RBAC)

**Roles Hierarchy**:
```
SuperAdmin
├── Full system access
├── Manage all users
└── System configuration

Admin
├── Manage users (except SuperAdmin)
├── View all data
└── Generate reports

OperationsManager
├── Manage shipments
├── Assign drivers
├── View analytics
└── Approve operations

Dispatcher
├── Create shipments
├── Assign drivers/vehicles
└── Update shipment status

WarehouseManager
├── Manage inventory
├── Receive/dispatch cargo
└── Manage bins

FleetManager
├── Manage vehicles
├── Manage drivers
└── View fleet analytics

FinanceOfficer
├── Generate invoices
├── Record payments
└── View financial reports

Customer
├── Cr


---

## 4.1 Complete ER Diagram (All Services)

```text
================================================================================
                         AUTH SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│              ApplicationUsers                │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│     FirstName                               │
│     LastName                                │
│     Email                                   │
│     PhoneNumber                             │
│     PasswordHash                            │
│     Role                                    │
│     Department                              │
│     IsEmailVerified                         │
│     EmailVerificationToken                  │
│     PasswordResetToken                      │
│     RefreshToken                            │
│     IsActive                                │
│     IsDeleted                               │
│     CreatedAt                               │
│     UpdatedAt                               │
└──────────────────────────────────────────────┘



================================================================================
                       CUSTOMER SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│                  Customers                   │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  UserId                                  │
│     CustomerCode                            │
│     CompanyName                             │
│     ContactPerson                           │
│     Email                                   │
│     PhoneNumber                             │
│     Address                                 │
│     City                                    │
│     State                                   │
│     Country                                 │
│     PostalCode                              │
│     TaxId                                   │
│     Status                                  │
│     CreditLimit                             │
│     OutstandingBalance                      │
│     CreatedAt                               │
└──────────────────────────────────────────────┘



================================================================================
                       SHIPMENT SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│                  Shipments                   │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│     TrackingNumber                          │
│ FK  CustomerId                              │
│     CustomerEmail                           │
│     CustomerName                            │
│     SenderName                              │
│     SenderPhone                             │
│     SenderAddress                           │
│     SenderCity                              │
│     SenderState                             │
│     RecipientName                           │
│     RecipientPhone                          │
│     RecipientAddress                        │
│     RecipientCity                           │
│     RecipientState                          │
│     CargoType                               │
│     CargoDescription                        │
│     WeightKg                                │
│     Quantity                                │
│     DeclaredValue                           │
│     ServiceType                             │
│     PaymentMode                             │
│     TotalAmount                             │
│     Status                                  │
│ FK  AssignedDriverId                        │
│ FK  AssignedVehicleId                       │
│     EstimatedDeliveryDate                   │
│     ActualDeliveryDate                      │
│     CreatedAt                               │
└──────────────┬───────────────────────────────┘
               │
               │ 1 : N
               ▼

┌──────────────────────────────────────────────┐
│             ShipmentTrackings               │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  ShipmentId                              │
│     Status                                  │
│     Location                                │
│     Notes                                   │
│     UpdatedByName                           │
│     Timestamp                               │
└──────────────────────────────────────────────┘



================================================================================
                         FLEET SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│                  Vehicles                    │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│     RegistrationNumber                      │
│     VehicleType                             │
│     Make                                    │
│     Model                                   │
│     Year                                    │
│     CapacityTons                            │
│     FuelType                                │
│     Status                                  │
│     CurrentLatitude                         │
│     CurrentLongitude                        │
│     CurrentSpeed                            │
│     OdometerKm                              │
│     InsuranceExpiry                         │
│     RegistrationExpiry                      │
│     CreatedAt                               │
└──────────────┬───────────────────────────────┘
               │
               │ 1 : N
               ▼

┌──────────────────────────────────────────────┐
│         VehicleMaintenanceRecords            │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  VehicleId                               │
│     MaintenanceType                         │
│     Description                             │
│     Cost                                    │
│     ServiceDate                             │
│     NextServiceDue                          │
└──────────────────────────────────────────────┘


┌──────────────────────────────────────────────┐
│                   Drivers                    │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  UserId                                  │
│     LicenseNumber                           │
│     LicenseExpiry                           │
│     LicenseType                             │
│     PhoneNumber                             │
│     EmergencyContact                        │
│     EmergencyPhone                          │
│     Status                                  │
│ FK  CurrentVehicleId                        │
│     TotalDeliveries                         │
│     SuccessfulDeliveries                    │
│     AverageRating                           │
│     CreatedAt                               │
└──────────────────────────────────────────────┘



================================================================================
                      WAREHOUSE SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│                 Warehouses                   │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│     Name                                    │
│     Code                                    │
│     Address                                 │
│     City                                    │
│     State                                   │
│     PostalCode                              │
│     CapacityCubicMeters                     │
│     UsedCapacity                            │
│ FK  ManagerId                               │
│     Status                                  │
│     CreatedAt                               │
└──────────────┬───────────────────────────────┘
               │
               │ 1 : N
               ▼

┌──────────────────────────────────────────────┐
│                BinLocations                  │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  WarehouseId                             │
│     BinCode                                 │
│     Aisle                                   │
│     Rack                                    │
│     Level                                   │
│     Capacity                                │
│     UsedCapacity                            │
│     Status                                  │
└──────────────┬───────────────────────────────┘
               │
               │ 1 : N
               ▼

┌──────────────────────────────────────────────┐
│             WarehouseReceipts                │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  WarehouseId                             │
│ FK  BinId                                   │
│     TrackingNumber                          │
│     CargoDescription                        │
│     Quantity                                │
│     WeightKg                                │
│     VolumeCubicMeters                       │
│     Condition                               │
│     ReceivedAt                              │
│     ExpectedReleaseDate                     │
│     ActualReleaseDate                       │
│     Status                                  │
│     Notes                                   │
│     CreatedAt                               │
└──────────────────────────────────────────────┘



================================================================================
                        BILLING SERVICE DATABASE
================================================================================

┌──────────────────────────────────────────────┐
│                  Invoices                    │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│     InvoiceNumber                           │
│ FK  CustomerId                              │
│     TrackingNumber                          │
│     CustomerName                            │
│     CustomerEmail                           │
│     CargoType                               │
│     ServiceType                             │
│     WeightKg                                │
│     BaseFreight                             │
│     FuelSurcharge                           │
│     CargoSurcharge                          │
│     InsuranceAmount                         │
│     HandlingFee                             │
│     TaxRate                                 │
│     TaxAmount                               │
│     TotalAmount                             │
│     PaidAmount                              │
│     BalanceAmount                           │
│     Status                                  │
│     InvoiceDate                             │
│     DueDate                                 │
│     CreatedAt                               │
└──────────────┬───────────────────────────────┘
               │
               │ 1 : N
               ▼

┌──────────────────────────────────────────────┐
│                  Payments                    │
├──────────────────────────────────────────────┤
│ PK  Id : GUID                               │
│ FK  InvoiceId                               │
│     Amount                                  │
│     Method                                  │
│     ReferenceNumber                         │
│     RazorpayOrderId                         │
│     RazorpayPaymentId                       │
│     RazorpaySignature                       │
│     Status                                  │
│     PaymentDate                             │
│     CreatedAt                               │
└──────────────────────────────────────────────┘



================================================================================
                           CROSS RELATIONSHIPS
================================================================================

ApplicationUsers
        │
        ├────────── 1 : 1 ────────── Customers
        │
        └────────── 1 : 1 ────────── Drivers


Customers
        │
        └────────── 1 : N ────────── Shipments


Shipments
        │
        ├────────── 1 : N ────────── ShipmentTrackings
        │
        ├────────── N : 1 ────────── Drivers
        │
        └────────── N : 1 ────────── Vehicles


Vehicles
        │
        └────────── 1 : N ────────── VehicleMaintenanceRecords


Warehouses
        │
        └────────── 1 : N ────────── BinLocations
                                        │
                                        └── 1 : N ── WarehouseReceipts


Invoices
        │
        └────────── 1 : N ────────── Payments
```
```

### 4.2 Database Relationships

```
┌─────────────────────────────────────────────────────────────────────┐
│                    CROSS-SERVICE RELATIONSHIPS                       │
│                  (Logical, not enforced by FK)                      │
└─────────────────────────────────────────────────────────────────────┘

ApplicationUsers (AuthService)
    │
    ├─── 1:1 ──→ Customers (CustomerService)
    │            via UserId
    │
    ├─── 1:1 ──→ Drivers (FleetService)
    │            via UserId
    │
    └─── 1:N ──→ Warehouses (WarehouseService)
                 via ManagerId

Customers (CustomerService)
    │
    └─── 1:N ──→ Shipments (ShipmentService)
                 via CustomerId

Shipments (ShipmentService)
    │
    ├─── N:1 ──→ Drivers (FleetService)
    │            via AssignedDriverId
    │
    ├─── N:1 ──→ Vehicles (FleetService)
    │            via AssignedVehicleId
    │
    ├─── 1:N ──→ WarehouseReceipts (WarehouseService)
    │            via TrackingNumber
    │
    └─── 1:1 ──→ Invoices (BillingService)
                 via TrackingNumber

Invoices (BillingService)
    │
    └─── N:1 ──→ Customers (CustomerService)
                 via CustomerId
```


### 4.3 Database Indexes

```sql
-- AuthService Database
CREATE INDEX IX_Users_Email ON ApplicationUsers(Email);
CREATE INDEX IX_Users_Role ON ApplicationUsers(Role);
CREATE INDEX IX_Users_RefreshToken ON ApplicationUsers(RefreshToken);

-- CustomerService Database
CREATE INDEX IX_Customers_UserId ON Customers(UserId);
CREATE INDEX IX_Customers_Email ON Customers(Email);
CREATE INDEX IX_Customers_CustomerCode ON Customers(CustomerCode);
CREATE INDEX IX_Customers_Status ON Customers(Status);

-- ShipmentService Database
CREATE UNIQUE INDEX IX_Shipments_TrackingNumber ON Shipments(TrackingNumber);
CREATE INDEX IX_Shipments_CustomerId ON Shipments(CustomerId);
CREATE INDEX IX_Shipments_Status ON Shipments(Status);
CREATE INDEX IX_Shipments_AssignedDriverId ON Shipments(AssignedDriverId);
CREATE INDEX IX_Shipments_CreatedAt ON Shipments(CreatedAt DESC);
CREATE INDEX IX_ShipmentTrackings_ShipmentId ON ShipmentTrackings(ShipmentId);

-- FleetService Database
CREATE UNIQUE INDEX IX_Vehicles_RegistrationNumber ON Vehicles(RegistrationNumber);
CREATE INDEX IX_Vehicles_Status ON Vehicles(Status);
CREATE INDEX IX_Drivers_UserId ON Drivers(UserId);
CREATE UNIQUE INDEX IX_Drivers_LicenseNumber ON Drivers(LicenseNumber);
CREATE INDEX IX_Drivers_Status ON Drivers(Status);
CREATE INDEX IX_MaintenanceRecords_VehicleId ON VehicleMaintenanceRecords(VehicleId);

-- WarehouseService Database
CREATE UNIQUE INDEX IX_Warehouses_Code ON Warehouses(Code);
CREATE INDEX IX_BinLocations_WarehouseId ON BinLocations(WarehouseId);
CREATE INDEX IX_BinLocations_Status ON BinLocations(Status);
CREATE INDEX IX_Receipts_WarehouseId ON WarehouseReceipts(WarehouseId);
CREATE INDEX IX_Receipts_TrackingNumber ON WarehouseReceipts(TrackingNumber);

-- BillingService Database
CREATE UNIQUE INDEX IX_Invoices_InvoiceNumber ON Invoices(InvoiceNumber);
CREATE INDEX IX_Invoices_TrackingNumber ON Invoices(TrackingNumber);
CREATE INDEX IX_Invoices_CustomerId ON Invoices(CustomerId);
CREATE INDEX IX_Invoices_Status ON Invoices(Status);
CREATE INDEX IX_Invoices_DueDate ON Invoices(DueDate);
CREATE INDEX IX_Payments_InvoiceId ON Payments(InvoiceId);
```

---

## 5. Sequence Diagrams

### 5.1 User Registration & Login Flow

```
┌────────┐    ┌─────────┐    ┌────────────┐    ┌──────────┐    ┌─────────┐
│ User   │    │ Angular │    │ API Gateway│    │   Auth   │    │Database │
│Browser │    │Frontend │    │  (Ocelot)  │    │ Service  │    │         │
└───┬────┘    └────┬────┘    └─────┬──────┘    └────┬─────┘    └────┬────┘
    │              │                │                │               │
    │ 1. Fill      │                │                │               │
    │ Registration │                │                │               │
    │ Form         │                │                │                │
    ├─────────────>│                │                │               │
    │              │                │                │               │
    │              │ 2. POST /api/v1/auth/register  │               │
    │              ├───────────────>│                │               │
    │              │                │                │               │
    │              │                │ 3. Route to    │               │
    │              │                │ AuthService    │               │
    │              │                ├───────────────>│               │
    │              │                │                │               │
    │              │                │                │ 4. Validate   │
    │              │                │                │ Input         │
    │              │                │                │               │
    │              │                │                │ 5. Check Email│
    │              │                │                │ Exists        │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │                │ 6. Email Not  │
    │              │                │                │ Found         │
    │              │                │                │<──────────────┤
    │              │                │                │               │
    │              │                │                │ 7. Hash       │
    │              │                │                │ Password      │
    │              │                │                │ (BCrypt)      │
    │              │                │                │               │
    │              │                │                │ 8. Generate   │
    │              │                │                │ 6-digit OTP   │
    │              │                │                │               │
    │              │                │                │ 9. Save User  │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │                │ 10. User      │
    │              │                │                │ Created       │
    │              │                │                │<──────────────┤
    │              │                │                │               │
    │              │                │                │ 11. Send      │
    │              │                │                │ Email with OTP│
    │              │                │                │ (MailKit)     │
    │              │                │                │               │
    │              │                │ 12. Success    │               │
    │              │                │ Response       │               │
    │              │                │<───────────────┤               │
    │              │                │                │               │
    │              │ 13. 200 OK     │                │               │
    │              │<───────────────┤                │               │
    │              │                │                │               │
    │ 14. Show     │                │                │               │
    │ "Check Email"│                │                │               │
    │<─────────────┤                │                │               │
    │              │                │                │               │
    │ 15. User     │                │                │               │
    │ Receives     │                │                │               │
    │ Email        │                │                │               │
    │              │                │                │               │
    │ 16. Enter OTP│                │                │               │
    ├─────────────>│                │                │               │
    │              │                │                │               │
    │              │ 17. POST /api/v1/auth/verify-otp│               │
    │              ├───────────────>│                │               │
    │              │                ├───────────────>│               │
    │              │                │                │               │
    │              │                │                │ 18. Validate  │
    │              │                │                │ OTP           │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │                │ 19. OTP Valid │
    │              │                │                │<──────────────┤
    │              │                │                │               │
    │              │                │                │ 20. Set       │
    │              │                │                │ IsEmailVerified│
    │              │                │                │ = true        │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │ 21. Success    │               │
    │              │                │<───────────────┤               │
    │              │                │                │               │
    │              │ 22. 200 OK     │                │               │
    │              │<───────────────┤                │               │
    │              │                │                │               │
    │ 23. Navigate │                │                │               │
    │ to Login     │                │                │               │
    │<─────────────┤                │                │               │
    │              │                │                │               │
    │ 24. Enter    │                │                │               │
    │ Credentials  │                │                │               │
    ├─────────────>│                │                │               │
    │              │                │                │               │
    │              │ 25. POST /api/v1/auth/login     │               │
    │              ├───────────────>│                │               │
    │              │                ├───────────────>│               │
    │              │                │                │               │
    │              │                │                │ 26. Find User │
    │              │                │                │ by Email      │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │                │ 27. User Found│
    │              │                │                │<──────────────┤
    │              │                │                │               │
    │              │                │                │ 28. Verify    │
    │              │                │                │ Password      │
    │              │                │                │ (BCrypt)      │
    │              │                │                │               │
    │              │                │                │ 29. Generate  │
    │              │                │                │ JWT Token     │
    │              │                │                │ (15 min)      │
    │              │                │                │               │
    │              │                │                │ 30. Generate  │
    │              │                │                │ Refresh Token │
    │              │                │                │ (7 days)      │
    │              │                │                │               │
    │              │                │                │ 31. Save      │
    │              │                │                │ Refresh Token │
    │              │                │                ├──────────────>│
    │              │                │                │               │
    │              │                │ 32. Return     │               │
    │              │                │ Tokens + User  │               │
    │              │                │<───────────────┤               │
    │              │                │                │               │
    │              │ 33. 200 OK     │                │               │
    │              │ + Tokens       │                │               │
    │              │<───────────────┤                │               │
    │              │                │                │               │
    │ 34. Store    │                │                │               │
    │ Tokens in    │                │                │               │
    │ LocalStorage │                │                │               │
    │              │                │                │               │
    │ 35. Navigate │                │                │               │
    │ to Dashboard │                │                │               │
    │<─────────────┤                │                │               │
    │              │                │                │               │
```


### 5.2 Create Shipment Flow

```
┌────────┐  ┌─────────┐  ┌────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐
│Customer│  │ Angular │  │  API   │  │Shipment │  │RabbitMQ │  │Database│
│        │  │Frontend │  │Gateway │  │ Service │  │         │  │        │
└───┬────┘  └────┬────┘  └────┬───┘  └────┬────┘  └────┬────┘  └───┬────┘
    │            │             │           │            │           │
    │ 1. Fill    │             │           │            │           │
    │ Shipment   │             │           │            │           │
    │ Form       │             │           │            │           │
    ├───────────>│             │           │            │           │
    │            │             │           │            │           │
    │            │ 2. POST /api/v1/shipments           │           │
    │            │ + JWT Token │           │            │           │
    │            ├────────────>│           │            │           │
    │            │             │           │            │           │
    │            │             │ 3. Validate JWT        │           │
    │            │             │ Extract userId         │           │
    │            │             │           │            │           │
    │            │             │ 4. Route to            │           │
    │            │             │ ShipmentService        │           │
    │            │             ├──────────>│            │           │
    │            │             │           │            │           │
    │            │             │           │ 5. Validate│           │
    │            │             │           │ Request    │           │
    │            │             │           │ (FluentVal)│           │
    │            │             │           │            │           │
    │            │             │           │ 6. Generate│           │
    │            │             │           │ Tracking # │           │
    │            │             │           │ CGO-2025-  │           │
    │            │             │           │ 001234     │           │
    │            │             │           │            │           │
    │            │             │           │ 7. Calculate│          │
    │            │             │           │ Total Amount│          │
    │            │             │           │ (Weight-based)         │
    │            │             │           │            │           │
    │            │             │           │ 8. Create  │           │
    │            │             │           │ Shipment   │           │
    │            │             │           │ Entity     │           │
    │            │             │           │            │           │
    │            │             │           │ 9. Save to │           │
    │            │             │           │ Database   │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 10. Shipment│          │
    │            │             │           │ Created    │           │
    │            │             │           │<───────────────────────┤
    │            │             │           │            │           │
    │            │             │           │ 11. Add Initial        │
    │            │             │           │ Tracking Entry         │
    │            │             │           │ (Status: Pending)      │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 12. Publish│           │
    │            │             │           │ ShipmentCreated        │
    │            │             │           │ Event      │           │
    │            │             │           ├───────────>│           │
    │            │             │           │            │           │
    │            │             │           │            │ 13. Event │
    │            │             │           │            │ Queued    │
    │            │             │           │            │           │
    │            │             │           │ 14. Return │           │
    │            │             │           │ ShipmentDto│           │
    │            │             │<──────────┤            │           │
    │            │             │           │            │           │
    │            │ 15. 201     │           │            │           │
    │            │ Created     │           │            │           │
    │            │<────────────┤           │            │           │
    │            │             │           │            │           │
    │ 16. Show   │             │           │            │           │
    │ Success +  │             │           │            │           │
    │ Tracking # │             │           │            │           │
    │<───────────┤             │           │            │           │
    │            │             │           │            │           │
    │            │             │           │            │ 14. Notification│
    │            │             │           │            │ Service   │
    │            │             │           │            │ Consumes  │
    │            │             │           │            │ Event     │
    │            │             │           │            │           │
    │            │             │           │            │ 15. Send  │
    │            │             │           │            │ Email to  │
    │            │             │           │            │ Customer  │
    │            │             │           │            │           │
```

### 5.3 Update Shipment Status Flow (Driver Updates)

```
┌────────┐  ┌─────────┐  ┌────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐
│ Driver │  │ Mobile  │  │  API   │  │Shipment │  │RabbitMQ │  │Database│
│        │  │   App   │  │Gateway │  │ Service │  │         │  │        │
└───┬────┘  └────┬────┘  └────┬───┘  └────┬────┘  └────┬────┘  └───┬────┘
    │            │             │           │            │           │
    │ 1. Scan    │             │           │            │           │
    │ Shipment   │             │           │            │           │
    │ Barcode    │             │           │            │           │
    ├───────────>│             │           │            │           │
    │            │             │           │            │           │
    │ 2. Select  │             │           │            │           │
    │ New Status │             │           │            │           │
    │ (PickedUp) │             │           │            │           │
    ├───────────>│             │           │            │           │
    │            │             │           │            │           │
    │            │ 3. PATCH /api/v1/shipments/{id}/status│          │
    │            │ + JWT Token │           │            │           │
    │            │ + GPS Location          │            │           │
    │            ├────────────>│           │            │           │
    │            │             │           │            │           │
    │            │             │ 4. Validate JWT        │           │
    │            │             │ Check Role = Driver    │           │
    │            │             │           │            │           │
    │            │             │ 5. Route  │            │           │
    │            │             ├──────────>│            │           │
    │            │             │           │            │           │
    │            │             │           │ 6. Get     │           │
    │            │             │           │ Shipment   │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 7. Shipment│           │
    │            │             │           │ Found      │           │
    │            │             │           │<───────────────────────┤
    │            │             │           │            │           │
    │            │             │           │ 8. Validate│           │
    │            │             │           │ Status     │           │
    │            │             │           │ Transition │           │
    │            │             │           │ (Pending → │           │
    │            │             │           │  PickedUp) │           │
    │            │             │           │            │           │
    │            │             │           │ 9. Update  │           │
    │            │             │           │ Status     │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 10. Add    │           │
    │            │             │           │ Tracking   │           │
    │            │             │           │ Entry      │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 11. Publish│           │
    │            │             │           │ StatusChanged          │
    │            │             │           │ Event      │           │
    │            │             │           ├───────────>│           │
    │            │             │           │            │           │
    │            │             │           │            │ 12. Notification│
    │            │             │           │            │ Service   │
    │            │             │           │            │ Sends Email│
    │            │             │           │            │ to Customer│
    │            │             │           │            │           │
    │            │             │           │ 13. Return │           │
    │            │             │           │ Updated    │           │
    │            │             │           │ Shipment   │           │
    │            │             │<──────────┤            │           │
    │            │             │           │            │           │
    │            │ 14. 200 OK  │           │            │           │
    │            │<────────────┤           │            │           │
    │            │             │           │            │           │
    │ 15. Show   │             │           │            │           │
    │ Success    │             │           │            │           │
    │<───────────┤             │           │            │           │
    │            │             │           │            │           │
```


### 5.4 Invoice Generation Flow (Event-Driven)

```
┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐  ┌────────┐
│Shipment │  │RabbitMQ │  │ Billing │  │  PDF    │  │ Email  │  │Database│
│ Service │  │         │  │ Service │  │ Service │  │ Service│  │        │
└────┬────┘  └────┬────┘  └────┬────┘  └────┬────┘  └───┬────┘  └───┬────┘
     │            │             │            │           │           │
     │ 1. Shipment│             │            │           │           │
     │ Status =   │             │            │           │           │
     │ Delivered  │             │            │           │           │
     │            │             │            │           │           │
     │ 2. Publish │             │            │           │           │
     │ ShipmentDelivered        │            │           │           │
     │ Event      │             │            │           │           │
     ├───────────>│             │            │           │           │
     │            │             │            │           │           │
     │            │ 3. Event    │            │           │           │
     │            │ Queued      │            │           │           │
     │            │             │            │           │           │
     │            │ 4. Billing  │            │           │           │
     │            │ Consumer    │            │           │           │
     │            │ Receives    │            │           │           │
     │            ├────────────>│            │           │           │
     │            │             │            │           │           │
     │            │             │ 5. Get     │           │           │
     │            │             │ Shipment   │           │           │
     │            │             │ Details    │           │           │
     │            │             │ (via HTTP) │           │           │
     │            │             │            │           │           │
     │            │             │ 6. Get     │           │           │
     │            │             │ Customer   │           │           │
     │            │             │ Details    │           │           │
     │            │             │ (via HTTP) │           │           │
     │            │             │            │           │           │
     │            │             │ 7. Calculate│          │           │
     │            │             │ Charges:   │           │           │
     │            │             │ - Base Freight         │           │
     │            │             │ - Fuel Surcharge       │           │
     │            │             │ - Cargo Surcharge      │           │
     │            │             │ - Insurance│           │           │
     │            │             │ - Handling │           │           │
     │            │             │ - Tax (18%)│           │           │
     │            │             │            │           │           │
     │            │             │ 8. Generate│           │           │
     │            │             │ Invoice #  │           │           │
     │            │             │ INV-2025-04│           │           │
     │            │             │ -001234    │           │           │
     │            │             │            │           │           │
     │            │             │ 9. Create  │           │           │
     │            │             │ Invoice    │           │           │
     │            │             │ Entity     │           │           │
     │            │             │            │           │           │
     │            │             │ 10. Save to│           │           │
     │            │             │ Database   │           │           │
     │            │             ├───────────────────────────────────>│
     │            │             │            │           │           │
     │            │             │ 11. Invoice│           │           │
     │            │             │ Created    │           │           │
     │            │             │<───────────────────────────────────┤
     │            │             │            │           │           │
     │            │             │ 12. Generate│          │           │
     │            │             │ PDF Invoice│           │           │
     │            │             ├───────────>│           │           │
     │            │             │            │           │           │
     │            │             │            │ 13. Create│           │
     │            │             │            │ PDF with  │           │
     │            │             │            │ QuestPDF  │           │
     │            │             │            │           │           │
     │            │             │            │ 14. Return│           │
     │            │             │            │ PDF Bytes │           │
     │            │             │<───────────┤           │           │
     │            │             │            │           │           │
     │            │             │ 15. Send   │           │           │
     │            │             │ Email with │           │           │
     │            │             │ PDF        │           │           │
     │            │             ├───────────────────────>│           │
     │            │             │            │           │           │
     │            │             │            │           │ 16. Send  │
     │            │             │            │           │ via SMTP  │
     │            │             │            │           │ (MailKit) │
     │            │             │            │           │           │
     │            │             │            │           │ 17. Email │
     │            │             │            │           │ Sent      │
     │            │             │<───────────────────────┤           │
     │            │             │            │           │           │
     │            │             │ 18. Publish│           │           │
     │            │             │ InvoiceGenerated       │           │
     │            │             │ Event      │           │           │
     │            │             ├───────────>│           │           │
     │            │             │            │           │           │
     │            │ 19. Notification         │           │           │
     │            │ Service     │            │           │           │
     │            │ Sends SMS   │            │           │           │
     │            │ Alert       │            │           │           │
     │            │             │            │           │           │
```

### 5.5 Payment Processing Flow (Razorpay Integration)

```
┌────────┐  ┌─────────┐  ┌────────┐  ┌─────────┐  ┌─────────┐  ┌────────┐
│Customer│  │ Angular │  │  API   │  │ Billing │  │Razorpay │  │Database│
│        │  │Frontend │  │Gateway │  │ Service │  │         │  │        │
└───┬────┘  └────┬────┘  └────┬───┘  └────┬────┘  └────┬────┘  └───┬────┘
    │            │             │           │            │           │
    │ 1. View    │             │           │            │           │
    │ Invoice    │             │           │            │           │
    ├───────────>│             │           │            │           │
    │            │             │           │            │           │
    │            │ 2. GET /api/v1/billing/invoices/{id}│           │
    │            ├────────────>│           │            │           │
    │            │             ├──────────>│            │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ Invoice    │           │
    │            │             │           │ Details    │           │
    │            │             │           │<───────────────────────┤
    │            │             │<──────────┤            │           │
    │            │<────────────┤           │            │           │
    │            │             │           │            │           │
    │ 3. Click   │             │           │            │           │
    │ "Pay Now"  │             │           │            │           │
    ├───────────>│             │           │            │           │
    │            │             │           │            │           │
    │            │ 4. POST /api/v1/billing/pay/initiate/{tracking}  │
    │            ├────────────>│           │            │           │
    │            │             ├──────────>│            │           │
    │            │             │           │            │           │
    │            │             │           │ 5. Create  │           │
    │            │             │           │ Razorpay   │           │
    │            │             │           │ Order      │           │
    │            │             │           ├───────────>│           │
    │            │             │           │            │           │
    │            │             │           │            │ 6. Order  │
    │            │             │           │            │ Created   │
    │            │             │           │<───────────┤           │
    │            │             │           │            │           │
    │            │             │           │ 7. Save    │           │
    │            │             │           │ Order ID   │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 8. Return  │           │
    │            │             │           │ Order Details          │
    │            │             │<──────────┤            │           │
    │            │             │           │            │           │
    │            │ 9. Order    │           │            │           │
    │            │ Details     │           │            │           │
    │            │<────────────┤           │            │           │
    │            │             │           │            │           │
    │ 10. Show   │             │           │            │           │
    │ Razorpay   │             │           │            │           │
    │ Checkout   │             │           │            │           │
    │<───────────┤             │           │            │           │
    │            │             │           │            │           │
    │ 11. Enter  │             │           │            │           │
    │ Card Details│            │           │            │           │
    │            │             │           │            │           │
    │            │ 12. Process │           │            │           │
    │            │ Payment     │           │            │           │
    │            ├─────────────────────────────────────>│           │
    │            │             │           │            │           │
    │            │             │           │            │ 13. Payment│
    │            │             │           │            │ Success   │
    │            │<─────────────────────────────────────┤           │
    │            │             │           │            │           │
    │            │ 14. POST /api/v1/billing/pay/verify-razorpay     │
    │            │ + payment_id│           │            │           │
    │            │ + order_id  │           │            │           │
    │            │ + signature │           │            │           │
    │            ├────────────>│           │            │           │
    │            │             ├──────────>│            │           │
    │            │             │           │            │           │
    │            │             │           │ 15. Verify │           │
    │            │             │           │ Signature  │           │
    │            │             │           │ (HMAC SHA256)          │
    │            │             │           │            │           │
    │            │             │           │ 16. Create │           │
    │            │             │           │ Payment    │           │
    │            │             │           │ Record     │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 17. Update │           │
    │            │             │           │ Invoice    │           │
    │            │             │           │ Status =   │           │
    │            │             │           │ Paid       │           │
    │            │             │           ├───────────────────────>│
    │            │             │           │            │           │
    │            │             │           │ 18. Send   │           │
    │            │             │           │ Receipt    │           │
    │            │             │           │ Email      │           │
    │            │             │           │            │           │
    │            │             │           │ 19. Success│           │
    │            │             │<──────────┤            │           │
    │            │             │           │            │           │
    │            │ 20. 200 OK  │           │            │           │
    │            │<────────────┤           │            │           │
    │            │             │           │            │           │
    │ 21. Show   │             │           │            │           │
    │ Success    │             │           │            │           │
    │<───────────┤             │           │            │           │
    │            │             │           │            │           │
```


### 5.6 Real-time GPS Tracking Flow

```
┌────────┐  ┌─────────┐  ┌────────┐  ┌─────────┐  ┌────────┐
│ Driver │  │ Mobile  │  │  API   │  │  Fleet  │  │Database│
│        │  │   App   │  │Gateway │  │ Service │  │        │
└───┬────┘  └────┬────┘  └────┬───┘  └────┬────┘  └───┬────┘
    │            │             │           │           │
    │ 1. GPS     │             │           │           │
    │ Location   │             │           │           │
    │ Updates    │             │           │           │
    │ (Every 30s)│             │           │           │
    ├───────────>│             │           │           │
    │            │             │           │           │
    │            │ 2. PUT /api/v1/vehicles/{id}/location│
    │            │ Body: {     │           │           │
    │            │   latitude: 28.7041,    │           │
    │            │   longitude: 77.1025,   │           │
    │            │   speed: 45.5,          │           │
    │            │   heading: 180          │           │
    │            │ }           │           │           │
    │            ├────────────>│           │           │
    │            │             │           │           │
    │            │             │ 3. Route  │           │
    │            │             ├──────────>│           │
    │            │             │           │           │
    │            │             │           │ 4. Validate│
    │            │             │           │ Coordinates│
    │            │             │           │           │
    │            │             │           │ 5. Update  │
    │            │             │           │ Vehicle    │
    │            │             │           │ Location   │
    │            │             │           ├──────────>│
    │            │             │           │           │
    │            │             │           │ 6. Calculate│
    │            │             │           │ Distance   │
    │            │             │           │ Traveled   │
    │            │             │           │           │
    │            │             │           │ 7. Update  │
    │            │             │           │ Odometer   │
    │            │             │           ├──────────>│
    │            │             │           │           │
    │            │             │           │ 8. Check   │
    │            │             │           │ Alerts:    │
    │            │             │           │ - Speeding │
    │            │             │           │ - Idle Time│
    │            │             │           │ - Geofence │
    │            │             │           │           │
    │            │             │           │ 9. Update  │
    │            │             │           │ Assigned   │
    │            │             │           │ Shipments  │
    │            │             │           ├──────────>│
    │            │             │           │           │
    │            │             │           │ 10. Success│
    │            │             │<──────────┤           │
    │            │             │           │           │
    │            │ 11. 200 OK  │           │           │
    │            │<────────────┤           │           │
    │            │             │           │           │
    │            │ 12. Continue│           │           │
    │            │ Tracking    │           │           │
    │            │ Loop        │           │           │
    │            │             │           │           │

┌────────┐  ┌─────────┐  ┌────────┐  ┌─────────┐  ┌────────┐
│Customer│  │ Angular │  │  API   │  │Shipment │  │Database│
│        │  │Frontend │  │Gateway │  │ Service │  │        │
└───┬────┘  └────┬────┘  └────┬───┘  └────┬────┘  └───┬────┘
    │            │             │           │           │
    │ 1. Track   │             │           │           │
    │ Shipment   │             │           │           │
    ├───────────>│             │           │           │
    │            │             │           │           │
    │            │ 2. GET /api/v1/shipments/track/{trackingNum}     │
    │            ├────────────>│           │           │
    │            │             ├──────────>│           │
    │            │             │           │           │
    │            │             │           │ 3. Get    │
    │            │             │           │ Shipment  │
    │            │             │           │ + Vehicle │
    │            │             │           │ Location  │
    │            │             │           ├──────────>│
    │            │             │           │           │
    │            │             │           │ 4. Shipment│
    │            │             │           │ + GPS Data│
    │            │             │           │<──────────┤
    │            │             │           │           │
    │            │             │           │ 5. Calculate│
    │            │             │           │ ETA        │
    │            │             │           │           │
    │            │             │<──────────┤           │
    │            │             │           │           │
    │            │ 6. Shipment │           │           │
    │            │ Details +   │           │           │
    │            │ Live Location│          │           │
    │            │<────────────┤           │           │
    │            │             │           │           │
    │ 7. Display │             │           │           │
    │ on Map     │             │           │           │
    │<───────────┤             │           │           │
    │            │             │           │           │
    │            │ 8. Poll     │           │           │
    │            │ Every 30s   │           │           │
    │            │ for Updates │           │           │
    │            │             │           │           │
```

---

## 6. Design Patterns Implementation

### 6.1 CQRS Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                    CQRS ARCHITECTURE                         │
└─────────────────────────────────────────────────────────────┘

                        ┌──────────────┐
                        │  Controller  │
                        └──────┬───────┘
                               │
                ┌──────────────┴──────────────┐
                │                             │
         ┌──────▼──────┐              ┌──────▼──────┐
         │  Commands   │              │   Queries   │
         │  (Write)    │              │   (Read)    │
         └──────┬──────┘              └──────┬──────┘
                │                             │
         ┌──────▼──────┐              ┌──────▼──────┐
         │  Command    │              │   Query     │
         │  Handlers   │              │  Handlers   │
         └──────┬──────┘              └──────┬──────┘
                │                             │
         ┌──────▼──────┐              ┌──────▼──────┐
         │ Repository  │              │ Repository  │
         │ (Write)     │              │ (Read)      │
         └──────┬──────┘              └──────┬──────┘
                │                             │
                └──────────────┬──────────────┘
                               │
                        ┌──────▼───────┐
                        │   Database   │
                        └──────────────┘

Commands (Write Operations):
├── CreateShipmentCommand
├── UpdateShipmentStatusCommand
├── AssignShipmentCommand
├── CancelShipmentCommand
└── RegisterCommand

Queries (Read Operations):
├── GetAllShipmentsQuery
├── GetShipmentByIdQuery
├── TrackShipmentQuery
├── GetMyShipmentsQuery
└── GetUserByIdQuery
```

**Example Implementation:**

```csharp
// Command
public record CreateShipmentCommand(
    CreateShipmentRequest Request,
    Guid CustomerId
) : IRequest<ApiResponse<ShipmentDto>>;

// Command Handler
public class CreateShipmentHandler 
    : IRequestHandler<CreateShipmentCommand, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;
    private readonly IPublishEndpoint _bus;

    public async Task<ApiResponse<ShipmentDto>> Handle(
        CreateShipmentCommand cmd, CancellationToken ct)
    {
        // Business logic
        var shipment = new Shipment { /* ... */ };
        await _repo.AddAsync(shipment);
        await _bus.Publish(new ShipmentCreatedEvent());
        return ApiResponse<ShipmentDto>.Success(dto);
    }
}

// Query
public record GetShipmentByIdQuery(Guid Id) 
    : IRequest<ApiResponse<ShipmentDto>>;

// Query Handler
public class GetShipmentByIdHandler 
    : IRequestHandler<GetShipmentByIdQuery, ApiResponse<ShipmentDto>>
{
    private readonly IShipmentRepository _repo;

    public async Task<ApiResponse<ShipmentDto>> Handle(
        GetShipmentByIdQuery query, CancellationToken ct)
    {
        var shipment = await _repo.GetByIdAsync(query.Id);
        return shipment == null 
            ? ApiResponse<ShipmentDto>.Failure("Not found")
            : ApiResponse<ShipmentDto>.Success(MapToDto(shipment));
    }
}
```

### 6.2 Repository Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                  REPOSITORY PATTERN                          │
└─────────────────────────────────────────────────────────────┘

┌──────────────────┐
│   Application    │
│     Layer        │
└────────┬─────────┘
         │ depends on
         ▼
┌──────────────────┐
│  IRepository     │ ← Interface (Domain Layer)
│  (Contract)      │
└────────┬─────────┘
         │ implemented by
         ▼
┌──────────────────┐
│  Repository      │ ← Implementation (Infrastructure Layer)
│  Implementation  │
└────────┬─────────┘
         │ uses
         ▼
┌──────────────────┐
│    DbContext     │
│  (EF Core)       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│    Database      │
└──────────────────┘
```

**Example Implementation:**

```csharp
// Interface (Domain Layer)
public interface IShipmentRepository
{
    Task<Shipment?> GetByIdAsync(Guid id);
    Task<Shipment?> GetByTrackingNumberAsync(string trackingNumber);
    Task<(IEnumerable<Shipment>, int)> GetAllAsync(
        int page, int pageSize, string? search, ShipmentStatus? status);
    Task<Shipment> AddAsync(Shipment shipment);
    Task UpdateAsync(Shipment shipment);
    Task AddTrackingAsync(ShipmentTracking tracking);
}

// Implementation (Infrastructure Layer)
public class ShipmentRepository : IShipmentRepository
{
    private readonly ShipmentDbContext _db;

    public ShipmentRepository(ShipmentDbContext db)
    {
        _db = db;
    }

    public async Task<Shipment?> GetByIdAsync(Guid id)
    {
        return await _db.Shipments
            .Include(s => s.TrackingHistory)
            .FirstOrDefaultAsync(s => s.Id == id);
    }

    public async Task<Shipment> AddAsync(Shipment shipment)
    {
        await _db.Shipments.AddAsync(shipment);
        await _db.SaveChangesAsync();
        return shipment;
    }
    
    // ... other methods
}
```

### 6.3 Dependency Injection Pattern

```
┌─────────────────────────────────────────────────────────────┐
│              DEPENDENCY INJECTION FLOW                       │
└─────────────────────────────────────────────────────────────┘

1. Registration Phase (Program.cs)
   ↓
   builder.Services.AddInfrastructure(configuration)
   ↓
   ┌──────────────────────────────────────────────┐
   │  DI Container (IServiceCollection)           │
   │  ┌────────────────────────────────────────┐  │
   │  │ IShipmentRepository → ShipmentRepository│ │
   │  │ IJwtService → JwtService                │  │
   │  │ IEmailService → EmailService            │  │
   │  │ ShipmentDbContext → (configured)        │  │
   │  └────────────────────────────────────────┘  │
   └──────────────────────────────────────────────┘

2. Resolution Phase (Runtime)
   ↓
   HTTP Request arrives
   ↓
   Controller needs IMediator
   ↓
   DI resolves IMediator
   ↓
   Handler needs IShipmentRepository
   ↓
   DI creates ShipmentRepository
   ↓
   ShipmentRepository needs ShipmentDbContext
   ↓
   DI creates ShipmentDbContext
   ↓
   All dependencies resolved ✓
```

**Service Lifetimes:**

```csharp
// Scoped - One instance per HTTP request
services.AddScoped<IShipmentRepository, ShipmentRepository>();
services.AddDbContext<ShipmentDbContext>(); // Scoped by default

// Transient - New instance every time
services.AddTransient<IEmailService, EmailService>();

// Singleton - One instance for application lifetime
services.AddSingleton<ICacheService, CacheService>();
```


### 6.4 Event-Driven Architecture Pattern

```
┌─────────────────────────────────────────────────────────────┐
│              EVENT-DRIVEN COMMUNICATION                      │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐                    ┌──────────────┐
│  Shipment    │                    │   Billing    │
│  Service     │                    │   Service    │
│              │                    │              │
│  1. Shipment │                    │              │
│  Delivered   │                    │              │
│              │                    │              │
│  2. Publish  │                    │              │
│  Event       │                    │              │
└──────┬───────┘                    └──────▲───────┘
       │                                   │
       │ ShipmentDeliveredEvent            │
       │                                   │
       ▼                                   │
┌─────────────────────────────────────────┴────────┐
│            RabbitMQ Message Bus                   │
│  ┌────────────────────────────────────────────┐  │
│  │  Exchange: shipment.events                 │  │
│  │  ┌──────────────────────────────────────┐  │  │
│  │  │  Queue: billing-shipment-delivered   │  │  │
│  │  └──────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
       │
       │ 3. Consumer receives event
       │
       ▼
┌──────────────┐
│   Billing    │
│   Service    │
│              │
│  4. Generate │
│  Invoice     │
│              │
│  5. Send     │
│  Email       │
└──────────────┘
```

**Event Definitions:**

```csharp
// Domain Events
public record ShipmentCreatedEvent
{
    public Guid ShipmentId { get; init; }
    public string TrackingNumber { get; init; }
    public string CustomerEmail { get; init; }
}

public record ShipmentStatusChangedEvent
{
    public Guid ShipmentId { get; init; }
    public string TrackingNumber { get; init; }
    public ShipmentStatus OldStatus { get; init; }
    public ShipmentStatus NewStatus { get; init; }
    public string CustomerEmail { get; init; }
}

public record ShipmentDeliveredEvent
{
    public Guid ShipmentId { get; init; }
    public string TrackingNumber { get; init; }
    public Guid CustomerId { get; init; }
    public decimal TotalAmount { get; init; }
}

public record InvoiceGeneratedEvent
{
    public Guid InvoiceId { get; init; }
    public string InvoiceNumber { get; init; }
    public string CustomerEmail { get; init; }
    public decimal TotalAmount { get; init; }
}
```

**Publisher (Shipment Service):**

```csharp
public class UpdateShipmentStatusHandler
{
    private readonly IPublishEndpoint _bus;

    public async Task Handle(UpdateShipmentStatusCommand cmd)
    {
        // Update shipment status
        shipment.Status = ShipmentStatus.Delivered;
        await _repo.UpdateAsync(shipment);

        // Publish event
        await _bus.Publish(new ShipmentDeliveredEvent
        {
            ShipmentId = shipment.Id,
            TrackingNumber = shipment.TrackingNumber,
            CustomerId = shipment.CustomerId,
            TotalAmount = shipment.TotalAmount
        });
    }
}
```

**Consumer (Billing Service):**

```csharp
public class ShipmentDeliveredConsumer 
    : IConsumer<ShipmentDeliveredEvent>
{
    private readonly IBillingRepository _repo;
    private readonly IEmailService _email;

    public async Task Consume(
        ConsumeContext<ShipmentDeliveredEvent> context)
    {
        var evt = context.Message;

        // Generate invoice
        var invoice = await GenerateInvoice(evt);
        await _repo.AddInvoiceAsync(invoice);

        // Generate PDF
        var pdf = await GeneratePdf(invoice);

        // Send email
        await _email.SendInvoiceAsync(
            evt.CustomerEmail, 
            invoice.InvoiceNumber, 
            pdf);
    }
}
```

---

## 7. Security Implementation

### 7.1 JWT Authentication Flow

```
┌─────────────────────────────────────────────────────────────┐
│                  JWT TOKEN STRUCTURE                         │
└─────────────────────────────────────────────────────────────┘

Header:
{
  "alg": "HS256",
  "typ": "JWT"
}

Payload (Claims):
{
  "sub": "user-guid",                    // User ID
  "email": "user@example.com",           // Email
  "role": "OperationsManager",           // Role
  "fullName": "John Doe",                // Full Name
  "department": "Operations",            // Department
  "iat": 1704067200,                     // Issued At
  "exp": 1704068100,                     // Expiry (15 min)
  "iss": "CargoManAuthService",          // Issuer
  "aud": "CargoManClients"               // Audience
}

Signature:
HMACSHA256(
  base64UrlEncode(header) + "." +
  base64UrlEncode(payload),
  secret_key
)

Complete Token:
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
eyJzdWIiOiJ1c2VyLWd1aWQiLCJlbWFpbCI6InVzZXJAZXhhbXBsZS5jb20iLCJyb2xlIjoiT3BlcmF0aW9uc01hbmFnZXIifQ.
signature_hash
```

### 7.2 Role-Based Access Control (RBAC)

```
┌─────────────────────────────────────────────────────────────┐
│                    ROLE HIERARCHY                            │
└─────────────────────────────────────────────────────────────┘

SuperAdmin (Full System Access)
├── Can manage all users
├── Can access all services
├── Can view all data
└── Can modify system settings

Admin
├── Can manage users (except SuperAdmin)
├── Can view all operational data
└── Can generate reports

OperationsManager
├── Can manage shipments
├── Can assign drivers/vehicles
├── Can view fleet data
└── Can access warehouse operations

Dispatcher
├── Can create shipments
├── Can assign drivers/vehicles
├── Can update shipment status
└── Can view fleet availability

WarehouseManager
├── Can manage warehouse inventory
├── Can receive/release cargo
├── Can manage bin locations
└── Can view warehouse reports

FleetManager
├── Can manage vehicles
├── Can manage drivers
├── Can view GPS tracking
└── Can schedule maintenance

FinanceOfficer
├── Can generate invoices
├── Can record payments
├── Can view financial reports
└── Can manage customer credit

SupportAgent
├── Can view shipments
├── Can track shipments
├── Can view customer data
└── Can assist customers

Customer
├── Can create shipments
├── Can view own shipments
├── Can track shipments
└── Can view own invoices

Driver
├── Can view assigned shipments
├── Can update shipment status
├── Can update GPS location
└── Can view delivery instructions
```

**Authorization Implementation:**

```csharp
// Controller Level
[Authorize(Roles = "SuperAdmin,OperationsManager,Dispatcher")]
public class ShipmentController : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll() { }
    
    [HttpPost]
    [Authorize(Roles = "Customer,SuperAdmin,OperationsManager")]
    public async Task<IActionResult> Create() { }
}

// Angular Guard
export const roleGuard = (...roles: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.hasRole(...roles)) return true;
  router.navigate(['/dashboard']);
  return false;
};

// Route Configuration
{
  path: 'shipments',
  component: ShipmentListComponent,
  canActivate: [authGuard, roleGuard('SuperAdmin', 'OperationsManager')]
}
```

### 7.3 Password Security

```
┌─────────────────────────────────────────────────────────────┐
│                PASSWORD HASHING (BCrypt)                     │
└─────────────────────────────────────────────────────────────┘

Plain Password: "MySecurePassword123!"
        ↓
BCrypt Algorithm (Work Factor: 12)
        ↓
Salt Generation (Random 16 bytes)
        ↓
Hash Generation (60 characters)
        ↓
Stored Hash: "$2a$12$KIXxKj8N9yLV5JxH.Qw8eOzX7vQ2nR3mP1sT4uV6wX8yZ0aB2cD3e"

Components:
├── $2a$     → BCrypt version
├── 12$      → Work factor (2^12 iterations)
├── KIXx...  → Salt (22 characters)
└── zX7v...  → Hash (31 characters)
```

**Implementation:**

```csharp
public class PasswordService : IPasswordService
{
    public string HashPassword(string password)
    {
        return BCrypt.Net.BCrypt.HashPassword(
            password, 
            workFactor: 12);
    }

    public bool VerifyPassword(string password, string hash)
    {
        return BCrypt.Net.BCrypt.Verify(password, hash);
    }
}
```

### 7.4 API Security Headers

```http
# Response Headers
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
Referrer-Policy: strict-origin-when-cross-origin

# CORS Configuration
Access-Control-Allow-Origin: https://cargoman.com
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Max-Age: 86400
```

---

## 8. Communication Patterns

### 8.1 Synchronous Communication (HTTP/REST)

```
┌─────────────────────────────────────────────────────────────┐
│              SYNCHRONOUS HTTP COMMUNICATION                  │
└─────────────────────────────────────────────────────────────┘

Frontend                API Gateway           Microservice
   │                         │                      │
   │  1. HTTP Request        │                      │
   ├────────────────────────>│                      │
   │                         │                      │
   │                         │  2. Route Request    │
   │                         ├─────────────────────>│
   │                         │                      │
   │                         │                      │ 3. Process
   │                         │                      │
   │                         │  4. HTTP Response    │
   │                         │<─────────────────────┤
   │                         │                      │
   │  5. HTTP Response       │                      │
   │<────────────────────────┤                      │
   │                         │                      │

Use Cases:
├── User queries (GET requests)
├── CRUD operations
├── Real-time data requirements
└── Request-response patterns
```

### 8.2 Asynchronous Communication (Message Bus)

```
┌─────────────────────────────────────────────────────────────┐
│            ASYNCHRONOUS MESSAGE BUS COMMUNICATION            │
└─────────────────────────────────────────────────────────────┘

Publisher Service         RabbitMQ              Consumer Service
   │                         │                      │
   │  1. Publish Event       │                      │
   ├────────────────────────>│                      │
   │                         │                      │
   │  2. Acknowledge         │                      │
   │<────────────────────────┤                      │
   │                         │                      │
   │  3. Continue Processing │                      │
   │                         │                      │
   │                         │  4. Deliver Event    │
   │                         ├─────────────────────>│
   │                         │                      │
   │                         │                      │ 5. Process
   │                         │                      │    Event
   │                         │                      │
   │                         │  6. Acknowledge      │
   │                         │<─────────────────────┤
   │                         │                      │

Use Cases:
├── Invoice generation after delivery
├── Email notifications
├── SMS alerts
├── Audit logging
└── Background processing
```

### 8.3 Inter-Service Communication

```
┌─────────────────────────────────────────────────────────────┐
│              INTER-SERVICE COMMUNICATION                     │
└─────────────────────────────────────────────────────────────┘

Billing Service needs Customer data:

Option 1: Direct HTTP Call
┌──────────┐         HTTP GET          ┌──────────┐
│ Billing  ├────────────────────────────>│ Customer │
│ Service  │<────────────────────────────┤ Service  │
└──────────┘      Customer Data         └──────────┘

Option 2: Event-Driven (Eventual Consistency)
┌──────────┐                            ┌──────────┐
│ Customer │  CustomerCreatedEvent      │ Billing  │
│ Service  ├───────────────────────────>│ Service  │
└──────────┘                            └──────────┘
                                        Stores local
                                        customer copy

Option 3: API Gateway Aggregation
┌──────────┐
│ Frontend │
└────┬─────┘
     │ Single Request
     ▼
┌──────────┐
│   API    │
│ Gateway  │
└─┬──────┬─┘
  │      │
  │      └──────────────┐
  ▼                     ▼
┌──────────┐      ┌──────────┐
│ Billing  │      │ Customer │
│ Service  │      │ Service  │
└──────────┘      └──────────┘
  │                     │
  └──────────┬──────────┘
             ▼
       Aggregated Response
```


---

## 9. Frontend Architecture (Angular)

### 9.1 Angular Application Structure

```
cargoman-ui/
├── src/
│   ├── app/
│   │   ├── core/                      # Singleton services, guards, interceptors
│   │   │   ├── guards/
│   │   │   │   └── auth.guard.ts      # Route protection
│   │   │   ├── interceptors/
│   │   │   │   └── auth.interceptor.ts # JWT injection
│   │   │   ├── models/
│   │   │   │   ├── api.models.ts      # API response types
│   │   │   │   ├── shipment.models.ts
│   │   │   │   ├── customer.models.ts
│   │   │   │   └── ...
│   │   │   └── services/
│   │   │       ├── auth.service.ts
│   │   │       ├── shipment.service.ts
│   │   │       ├── customer.service.ts
│   │   │       ├── fleet.service.ts
│   │   │       ├── billing.service.ts
│   │   │       ├── warehouse.service.ts
│   │   │       └── toast.service.ts
│   │   │
│   │   ├── features/                  # Feature modules (lazy loaded)
│   │   │   ├── auth/
│   │   │   │   ├── login/
│   │   │   │   ├── register/
│   │   │   │   ├── verify-otp/
│   │   │   │   └── forgot-password/
│   │   │   ├── dashboard/
│   │   │   ├── shipments/
│   │   │   │   ├── shipment-list/
│   │   │   │   ├── shipment-detail/
│   │   │   │   └── shipment-form/
│   │   │   ├── customers/
│   │   │   ├── fleet/
│   │   │   ├── warehouse/
│   │   │   ├── billing/
│   │   │   ├── analytics/
│   │   │   └── tracking/
│   │   │
│   │   ├── layout/                    # Layout components
│   │   │   ├── sidebar/
│   │   │   └── topbar/
│   │   │
│   │   ├── shared/                    # Shared components
│   │   │   └── components/
│   │   │       └── toast-container/
│   │   │
│   │   ├── app.config.ts              # App configuration
│   │   ├── app.routes.ts              # Routing configuration
│   │   └── app.ts                     # Root component
│   │
│   ├── environments/
│   │   ├── environment.ts             # Dev environment
│   │   └── environment.prod.ts        # Prod environment
│   │
│   ├── styles.scss                    # Global styles
│   └── index.html                     # Entry HTML
│
├── angular.json                       # Angular CLI config
├── package.json                       # Dependencies
└── tsconfig.json                      # TypeScript config
```

### 9.2 Component Architecture

```
┌─────────────────────────────────────────────────────────────┐
│              SMART vs PRESENTATIONAL COMPONENTS              │
└─────────────────────────────────────────────────────────────┘

Smart Component (Container)
┌──────────────────────────────────────┐
│  ShipmentListComponent               │
│  ┌────────────────────────────────┐  │
│  │ • Injects Services             │  │
│  │ • Manages State (Signals)      │  │
│  │ • Handles Business Logic       │  │
│  │ • Makes HTTP Calls             │  │
│  │ • Handles Routing              │  │
│  └────────────────────────────────┘  │
└──────────────┬───────────────────────┘
               │ @Input/@Output
               ▼
Presentational Component (Dumb)
┌──────────────────────────────────────┐
│  ShipmentCardComponent               │
│  ┌────────────────────────────────┐  │
│  │ • Receives data via @Input     │  │
│  │ • Emits events via @Output     │  │
│  │ • Pure presentation logic      │  │
│  │ • No service injection         │  │
│  │ • Reusable                     │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

**Example Smart Component:**

```typescript
@Component({
  selector: 'app-shipment-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `...`
})
export class ShipmentListComponent implements OnInit {
  // Dependency Injection
  private svc = inject(ShipmentService);
  auth = inject(AuthService);

  // State Management (Signals)
  shipments = signal<ShipmentDto[]>([]);
  loading = signal(true);
  page = signal(1);
  totalRecords = signal(0);
  totalPages = signal(1);

  // Properties
  search = '';
  statusFilter: number | undefined = undefined;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.svc.getAll(this.page(), 10, this.search, this.statusFilter)
      .subscribe({
        next: (r: PagedResponse<ShipmentDto>) => {
          this.shipments.set(r.data);
          this.totalRecords.set(r.totalRecords);
          this.totalPages.set(r.totalPages);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  prevPage(): void {
    if (this.page() > 1) {
      this.page.update(p => p - 1);
      this.load();
    }
  }

  nextPage(): void {
    if (this.page() < this.totalPages()) {
      this.page.update(p => p + 1);
      this.load();
    }
  }
}
```

### 9.3 State Management (Signals)

```
┌─────────────────────────────────────────────────────────────┐
│                  ANGULAR SIGNALS PATTERN                     │
└─────────────────────────────────────────────────────────────┘

Traditional Approach (RxJS):
┌──────────────────────────────────────┐
│  data$ = new BehaviorSubject([]);    │
│  loading$ = new BehaviorSubject(true);│
│                                      │
│  ngOnInit() {                        │
│    this.service.getData()            │
│      .subscribe(data => {            │
│        this.data$.next(data);        │
│        this.loading$.next(false);    │
│      });                             │
│  }                                   │
│                                      │
│  Template: data$ | async             │
└──────────────────────────────────────┘

Modern Approach (Signals):
┌──────────────────────────────────────┐
│  data = signal<Data[]>([]);          │
│  loading = signal(true);             │
│                                      │
│  ngOnInit() {                        │
│    this.service.getData()            │
│      .subscribe(data => {            │
│        this.data.set(data);          │
│        this.loading.set(false);      │
│      });                             │
│  }                                   │
│                                      │
│  Template: {{ data() }}              │
└──────────────────────────────────────┘

Benefits:
├── Simpler syntax
├── Better performance
├── Automatic change detection
├── Type-safe
└── Easier to test
```

### 9.4 HTTP Service Pattern

```typescript
@Injectable({ providedIn: 'root' })
export class ShipmentService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/shipments`;

  // GET with pagination
  getAll(page = 1, pageSize = 10, search?: string, status?: number): 
    Observable<PagedResponse<ShipmentDto>> {
    let params = new HttpParams()
      .set('page', page)
      .set('pageSize', pageSize);
    
    if (search) params = params.set('search', search);
    if (status !== undefined) params = params.set('status', status);
    
    return this.http.get<PagedResponse<ShipmentDto>>(this.base, { params });
  }

  // GET by ID
  getById(id: string): Observable<ApiResponse<ShipmentDto>> {
    return this.http.get<ApiResponse<ShipmentDto>>(`${this.base}/${id}`);
  }

  // POST
  create(req: CreateShipmentRequest): Observable<ApiResponse<ShipmentDto>> {
    return this.http.post<ApiResponse<ShipmentDto>>(this.base, req);
  }

  // PATCH
  updateStatus(id: string, req: UpdateShipmentStatusRequest): 
    Observable<ApiResponse<ShipmentDto>> {
    return this.http.patch<ApiResponse<ShipmentDto>>(
      `${this.base}/${id}/status`, req);
  }

  // DELETE
  cancel(id: string, reason: string): Observable<ApiResponse<string>> {
    return this.http.delete<ApiResponse<string>>(
      `${this.base}/${id}`, { body: { reason } });
  }
}
```

### 9.5 Route Guards

```typescript
// Auth Guard - Protect routes requiring authentication
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn) return true;
  router.navigate(['/auth/login']);
  return false;
};

// Guest Guard - Redirect authenticated users
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isLoggedIn) return true;
  router.navigate(['/dashboard']);
  return false;
};

// Role Guard - Check user roles
export const roleGuard = (...roles: string[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.hasRole(...roles)) return true;
  router.navigate(['/dashboard']);
  return false;
};

// Route Configuration
export const routes: Routes = [
  {
    path: 'auth/login',
    component: LoginComponent,
    canActivate: [guestGuard]
  },
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [authGuard]
  },
  {
    path: 'shipments',
    component: ShipmentListComponent,
    canActivate: [authGuard, roleGuard('SuperAdmin', 'OperationsManager')]
  }
];
```

### 9.6 HTTP Interceptor

```typescript
export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>, 
  next: HttpHandlerFn
) => {
  const auth = inject(AuthService);
  const token = auth.token;

  // Skip auth for login/register endpoints
  if (req.url.includes('/auth/login') || 
      req.url.includes('/auth/register')) {
    return next(req);
  }

  // Add JWT token to headers
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 Unauthorized
      if (error.status === 401) {
        auth.logout();
        inject(Router).navigate(['/auth/login']);
      }
      
      // Handle 403 Forbidden
      if (error.status === 403) {
        inject(Router).navigate(['/dashboard']);
      }

      return throwError(() => error);
    })
  );
};
```

---

## 10. Deployment Architecture

### 10.1 Development Environment

```
┌─────────────────────────────────────────────────────────────┐
│                  DEVELOPMENT SETUP                           │
└─────────────────────────────────────────────────────────────┘

Developer Machine (Windows/Mac/Linux)
├── Visual Studio 2022 / VS Code
├── .NET 10 SDK
├── Node.js 20+
├── Angular CLI 21
├── SQL Server (LocalDB or Docker)
├── RabbitMQ (Docker)
└── Git

Running Services:
├── API Gateway         → http://localhost:5000
├── AuthService         → http://localhost:5001
├── CustomerService     → http://localhost:5002
├── ShipmentService     → http://localhost:5003
├── FleetService        → http://localhost:5004
├── WarehouseService    → http://localhost:5005
├── BillingService      → http://localhost:5006
├── ReportService       → http://localhost:5007
├── NotificationService → Background
├── Angular Frontend    → http://localhost:4200
├── SQL Server          → localhost:1433
└── RabbitMQ            → localhost:5672 (Management: 15672)
```

### 10.2 Production Deployment (Docker + Kubernetes)

```
┌─────────────────────────────────────────────────────────────┐
│              PRODUCTION ARCHITECTURE                         │
└─────────────────────────────────────────────────────────────┘

                    ┌──────────────────┐
                    │   Load Balancer  │
                    │   (NGINX/ALB)    │
                    └────────┬─────────┘
                             │
                ┌────────────┴────────────┐
                │                         │
         ┌──────▼──────┐          ┌──────▼──────┐
         │  Frontend   │          │ API Gateway │
         │  (Angular)  │          │  (Ocelot)   │
         │  CDN/S3     │          │  K8s Pod    │
         └─────────────┘          └──────┬──────┘
                                         │
                    ┌────────────────────┴────────────────────┐
                    │         Kubernetes Cluster              │
                    │                                         │
         ┌──────────┼──────────┬──────────┬──────────┬───────┼────┐
         │          │          │          │          │       │    │
    ┌────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌───▼────┐ ┌──▼───┐ ┌─▼──┐ │
    │ Auth   │ │Customer│ │Shipment│ │ Fleet  │ │Billing│ │... │ │
    │Service │ │Service │ │Service │ │Service │ │Service│ │    │ │
    │Pod(s)  │ │Pod(s)  │ │Pod(s)  │ │Pod(s)  │ │Pod(s) │ │    │ │
    └────┬───┘ └───┬────┘ └───┬────┘ └───┬────┘ └──┬────┘ └────┘ │
         │         │          │          │         │              │
         └─────────┴──────────┴──────────┴─────────┴──────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │                           │
            ┌───────▼────────┐         ┌────────▼────────┐
            │  SQL Server    │         │   RabbitMQ      │
            │  (Azure SQL/   │         │   (Managed)     │
            │   RDS)         │         │                 │
            └────────────────┘         └─────────────────┘
```

### 10.3 Docker Compose Configuration

```yaml
version: '3.8'

services:
  # API Gateway
  api-gateway:
    build: ./src/ApiGateway
    ports:
      - "5000:80"
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
    depends_on:
      - auth-service
      - shipment-service

  # Auth Service
  auth-service:
    build: ./src/Services/AuthService/AuthService.API
    ports:
      - "5001:80"
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__AuthDb=Server=sqlserver;Database=AuthDb;...
      - JwtSettings__SecretKey=${JWT_SECRET}
    depends_on:
      - sqlserver

  # Shipment Service
  shipment-service:
    build: ./src/Services/ShipmentService/ShipmentService.API
    ports:
      - "5003:80"
    environment:
      - ASPNETCORE_ENVIRONMENT=Production
      - ConnectionStrings__ShipmentDb=Server=sqlserver;Database=ShipmentDb;...
      - RabbitMQ__Host=rabbitmq
    depends_on:
      - sqlserver
      - rabbitmq

  # SQL Server
  sqlserver:
    image: mcr.microsoft.com/mssql/server:2022-latest
    ports:
      - "1433:1433"
    environment:
      - ACCEPT_EULA=Y
      - SA_PASSWORD=${SQL_PASSWORD}
    volumes:
      - sqldata:/var/opt/mssql

  # RabbitMQ
  rabbitmq:
    image: rabbitmq:3-management
    ports:
      - "5672:5672"
      - "15672:15672"
    environment:
      - RABBITMQ_DEFAULT_USER=admin
      - RABBITMQ_DEFAULT_PASS=${RABBITMQ_PASSWORD}
    volumes:
      - rabbitmqdata:/var/lib/rabbitmq

  # Angular Frontend
  frontend:
    build: ./cargoman-ui
    ports:
      - "80:80"
    depends_on:
      - api-gateway

volumes:
  sqldata:
  rabbitmqdata:
```

---

## 11. Summary

This Low-Level Design document provides a comprehensive technical blueprint for the CargoMan Logistics Management System, covering:

✅ **Complete System Architecture** - Microservices, Clean Architecture, Layer separation  
✅ **Detailed ER Diagrams** - All database schemas with relationships  
✅ **Sequence Diagrams** - User flows, shipment lifecycle, payment processing  
✅ **Design Patterns** - CQRS, Repository, DI, Event-Driven  
✅ **Security Implementation** - JWT, RBAC, Password hashing  
✅ **Communication Patterns** - Sync/Async, Inter-service communication  
✅ **Frontend Architecture** - Angular structure, components, services  
✅ **Deployment Strategy** - Development, Docker, Kubernetes  

The system is built with:
- **Scalability** in mind (microservices, horizontal scaling)
- **Maintainability** through clean architecture and separation of concerns
- **Security** with JWT authentication and role-based access control
- **Performance** using pagination, caching, and async processing
- **Reliability** through event-driven architecture and message queuing

---

**Document Version**: 1.0  
**Last Updated**: May 2026  
**Status**: Complete
