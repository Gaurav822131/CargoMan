# CargoMan - Logistics Management System

A comprehensive microservices-based logistics management system built with .NET 10 and Angular 21, designed to streamline cargo operations, warehouse management, fleet tracking, and billing processes.

## 🚀 Features

- **Authentication & Authorization**: Secure JWT-based authentication with Google OAuth integration
- **Shipment Management**: Track and manage shipments with real-time status updates
- **Warehouse Operations**: Manage warehouse inventory, bins, and receipts
- **Fleet Management**: Monitor and manage vehicle fleet operations
- **Billing System**: Automated billing and invoice generation
- **Notification Service**: Real-time notifications for critical events
- **Analytics & Reporting**: Comprehensive reports and analytics dashboard
- **User Management**: Role-based access control (Admin, Manager, Customer)

## 🏗️ Architecture

### Microservices

1. **AuthService** - Authentication and user management
2. **ShipmentService** - Shipment tracking and management
3. **WarehouseService** - Warehouse operations
4. **FleetService** - Vehicle fleet management
5. **BillingService** - Billing and invoicing
6. **NotificationService** - Email and notification handling
7. **ReportService** - Analytics and reporting
8. **ApiGateway** - Ocelot-based API gateway

### Technology Stack

**Backend:**
- .NET 10
- Entity Framework Core
- SQL Server
- MediatR (CQRS pattern)
- Mapster (Object mapping)
- FluentValidation
- Serilog (Logging)
- JWT Authentication
- Google OAuth 2.0

**Frontend:**
- Angular 21
- TypeScript
- SCSS
- Standalone Components
- Signal-based state management

**Infrastructure:**
- Ocelot API Gateway
- SQL Server Database
- SMTP Email Service

## 📋 Prerequisites

- .NET 10 SDK
- Node.js 18+ and npm
- SQL Server 2019+
- Visual Studio 2022 or VS Code
- Angular CLI 21+

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Gaurav822131/cms.git
cd cms
```

### 2. Backend Setup

#### Configure Database Connection

Update the connection strings in each service's `appsettings.json`:

```json
"ConnectionStrings": {
  "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=CargoCMS_[ServiceName];Trusted_Connection=True;TrustServerCertificate=True;"
}
```

#### Set Up Environment Variables

Create a `.env` file in `src/Services/AuthService/AuthService.API/` based on `.env.example`:

```env
GoogleAuth__ClientId=your-google-client-id
GoogleAuth__ClientSecret=your-google-client-secret
JwtSettings__SecretKey=your-jwt-secret-key
EmailSettings__SenderEmail=your-email@example.com
EmailSettings__AppPassword=your-email-app-password
```

#### Run Database Migrations

```bash
# Navigate to each service and run migrations
cd src/Services/AuthService/AuthService.API
dotnet ef database update

cd ../../../ShipmentService/ShipmentService.API
dotnet ef database update

cd ../../../WarehouseService/WarehouseService.API
dotnet ef database update

# Repeat for other services
```

#### Install Dependencies and Build

```bash
# From the root directory
dotnet restore
dotnet build
```

### 3. Frontend Setup

```bash
cd cargoman-ui
npm install
```

## 🚀 Running the Application

### Start Backend Services

#### Option 1: Run All Services (Recommended for Development)

```bash
# Start API Gateway
cd src/ApiGateway
dotnet run

# In separate terminals, start each service:
cd src/Services/AuthService/AuthService.API
dotnet run

cd src/Services/ShipmentService/ShipmentService.API
dotnet run

# Continue for other services...
```

#### Option 2: Run Individual Service

```bash
cd src/Services/[ServiceName]/[ServiceName].API
dotnet run
```

### Start Frontend

```bash
cd cargoman-ui
npm start
```

The application will be available at:
- Frontend: `http://localhost:4200`
- API Gateway: `http://localhost:5000`
- Auth Service: `http://localhost:5001`
- Shipment Service: `http://localhost:5002`
- Warehouse Service: `http://localhost:5003`

## 📁 Project Structure

```
CargoMan/
├── src/
│   ├── ApiGateway/              # Ocelot API Gateway
│   ├── Services/
│   │   ├── AuthService/         # Authentication & User Management
│   │   │   ├── AuthService.API
│   │   │   ├── AuthService.Application
│   │   │   ├── AuthService.Domain
│   │   │   └── AuthService.Infrastructure
│   │   ├── ShipmentService/     # Shipment Management
│   │   ├── WarehouseService/    # Warehouse Operations
│   │   ├── FleetService/        # Fleet Management
│   │   ├── BillingService/      # Billing & Invoicing
│   │   ├── NotificationService/ # Notifications
│   │   └── ReportService/       # Analytics & Reports
│   └── Shared/
│       ├── Shared.Common/       # Common utilities
│       ├── Shared.Contracts/    # Event contracts
│       └── Shared.Middleware/   # Shared middleware
├── cargoman-ui/                 # Angular Frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/           # Core services & guards
│   │   │   ├── features/       # Feature modules
│   │   │   ├── layout/         # Layout components
│   │   │   └── shared/         # Shared components
│   │   └── environments/       # Environment configs
└── CargoMan.slnx               # Solution file
```

## 🔐 Authentication

The system supports two authentication methods:

1. **Email/Password Authentication**
   - Register with email and password
   - Email verification with OTP
   - Password reset functionality

2. **Google OAuth 2.0**
   - One-click Google sign-in
   - Automatic account creation

### User Roles

- **Admin**: Full system access
- **Manager**: Manage operations and users
- **Customer**: Track shipments and view invoices

## 🔑 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh-token` - Refresh access token
- `GET /api/v1/auth/google` - Google OAuth login
- `POST /api/v1/auth/verify-otp` - Verify email OTP

### Shipments
- `GET /api/v1/shipments` - Get all shipments
- `POST /api/v1/shipments` - Create shipment
- `GET /api/v1/shipments/{id}` - Get shipment details
- `PUT /api/v1/shipments/{id}` - Update shipment
- `DELETE /api/v1/shipments/{id}` - Delete shipment

### Warehouse
- `GET /api/v1/warehouse/bins` - Get warehouse bins
- `POST /api/v1/warehouse/receipts` - Create receipt
- `GET /api/v1/warehouse/inventory` - Get inventory

## 🛠️ Configuration

### Email Settings (SMTP)

Configure in `appsettings.json` or `.env`:

```json
"EmailSettings": {
  "SenderEmail": "your-email@gmail.com",
  "SenderName": "CargoCMS System",
  "AppPassword": "your-app-password",
  "SmtpHost": "smtp.gmail.com",
  "SmtpPort": 587
}
```

### JWT Settings

```json
"JwtSettings": {
  "SecretKey": "your-secret-key-min-32-characters",
  "Issuer": "CargoCMS",
  "Audience": "CargoCMS-Users",
  "AccessTokenExpiryMinutes": 15,
  "RefreshTokenExpiryDays": 7
}
```

## 🧪 Testing

### Run Backend Tests

```bash
dotnet test
```

### Run Frontend Tests

```bash
cd cargoman-ui
npm test
```

## 📦 Deployment

### Backend Deployment

1. Build for production:
```bash
dotnet publish -c Release
```

2. Deploy to your hosting platform (Azure, AWS, etc.)

### Frontend Deployment

1. Build for production:
```bash
cd cargoman-ui
npm run build
```

2. Deploy the `dist/` folder to your web server

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👥 Authors

- **Gaurav** - [GitHub](https://github.com/Gaurav822131)

## 🙏 Acknowledgments

- Built with .NET 10 and Angular 21
- Uses Ocelot for API Gateway
- Implements Clean Architecture principles
- Follows CQRS pattern with MediatR

## 📞 Support

For support, email gaurav822131@gmail.com or open an issue in the repository.

## 🔄 Version History

- **v1.0.0** - Initial release with core features
  - Authentication with Google OAuth
  - Shipment management
  - Warehouse operations
  - Fleet tracking
  - Billing system
  - Notification service
  - Analytics dashboard
