export interface InvoiceDto {
  id: string;
  invoiceNumber: string;
  trackingNumber: string;
  customerName: string;
  customerEmail: string;
  cargoType: string;
  serviceType: string;
  weightKg: number;
  baseFreight: number;
  fuelSurcharge: number;
  cargoSurcharge: number;
  insuranceAmount: number;
  handlingFee: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: string;
  invoiceDate: string;
  dueDate: string;
  notes: string;
  payments: PaymentDto[];
  breakdown: InvoiceBreakdownDto;
}

export interface InvoiceBreakdownDto {
  baseFreight: number;
  fuelSurcharge: number;
  cargoSurcharge: number;
  insuranceAmount: number;
  handlingFee: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  formula: string;
}

export interface PaymentDto {
  id: string;
  amount: number;
  method: string;
  referenceNumber: string;
  paymentDate: string;
  recordedByName: string;
}

export interface GenerateInvoiceRequest {
  trackingNumber: string;
  paymentTermsDays?: number;
  notes?: string;
}

export interface PayByTrackingRequest {
  trackingNumber: string;
  method: number;
  referenceNumber?: string;
  notes?: string;
}
