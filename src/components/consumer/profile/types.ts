// Profile component types

export type EditingSection = null | "primary" | "business" | "connection" | "trader";

export interface PrimaryDetailsFormData {
  companyName: string;
  contactPersonName: string;
  designation: string;
  primaryMobile: string;
  alternateMobile: string;
  primaryEmail: string;
  alternateEmail: string;
  landline: string;
  alternateLandline: string;
  pincode: string;
  city: string;
  district: string;
  state: string;
  country: string;
  buildingNoFloor: string;
  areaStreet: string;
  locality: string;
  websiteUrl: string;
  facebookUrl: string;
  googleBusinessUrl: string;
}

export interface BusinessIdentityFormData {
  gstin: string;
  gstVerified: boolean;
  pan: string;
}

export interface PowerConnectionFormData {
  state: string;
  discom: string;
  voltageLevel: string;
  tariff: string;
  sanctionedLoad: string;
  meterNumber: string;
  accountNumber: string;
  usesOpenAccess: boolean;
}

export interface TraderInfoFormData {
  traderCompany: string;
  traderRM: string;
  traderPhone: string;
  traderEmail: string;
  traderWhatsapp: string;
}

export interface ProfileViewData {
  // Primary Details
  companyName: string;
  contactPersonName: string;
  designation: string;
  primaryPhone: string;
  alternatePhone: string;
  primaryEmail: string;
  alternateEmail: string;
  landline: string;
  address: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  websiteUrl: string;
  facebookUrl: string;
  googleBusinessUrl: string;

  // Business Identity
  gstin: string;
  gstVerified: boolean;
  pan: string;

  // Power Connection
  connectionState: string;
  discom: string;
  voltageLevel: string;
  tariff: string;
  sanctionedLoad: string;
  meterNumber: string;
  accountNumber: string;
  usesOpenAccess: boolean;

  // Trader Info
  traderCompany: string;
  traderRM: string;
  traderPhone: string;
  traderEmail: string;
  traderWhatsapp: string;
}

// Support Ticket System Types
export type SupportTicketCategory = 
  | 'consumer_factory_info'
  | 'power_connection'
  | 'business_identity'
  | 'trader_info'
  | 'general_request';

export type SupportTicketStatus = 
  | 'open'
  | 'pending'
  | 'in_progress'
  | 'closed';

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  category: SupportTicketCategory;
  categoryLabel: string;
  description: string;
  status: SupportTicketStatus;
  createdAt: string;
  updatedAt: string;
}
