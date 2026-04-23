export interface CustomerDto {
  id: string;
  customerCode: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  customerType: string;
  creditLimit: number;
  paymentTerms: string;
  isActive: boolean;
  totalShipments: number;
  totalSpent: number;
  createdAt: string;
}

export interface CreateCustomerRequest {
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode?: string;
  taxId?: string;
  customerType?: string;
  creditLimit?: number;
  paymentTerms?: string;
  notes?: string;
}
