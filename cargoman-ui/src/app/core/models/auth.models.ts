export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface VerifyOtpRequest {
  email: string;
  otp: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiry: string;
  user: UserProfileDto;
}

export interface UserProfileDto {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isEmailVerified: boolean;
}

export type UserRole =
  | 'SuperAdmin'
  | 'OperationsManager'
  | 'WarehouseManager'
  | 'Driver'
  | 'Customer'
  | 'FinanceOfficer'
  | 'Dispatcher'
  | 'SupportAgent';
