// Onboarding configuration data for Sales "Add Customer" flow

export const OWNERSHIP_TYPES = ["Private", "Government", "Semi-Government", "Group"] as const;

export const SUPPLY_VOLTAGES = ["11kV", "33kV", "66kV", "110kV", "132kV", "220kV"] as const;

export const INDUSTRY_TYPES = [
  "Steel", "Cement", "Aluminium", "Chemicals", "Textiles",
  "Automotive", "Pharma", "Food Processing", "Other",
] as const;

export const OA_STATUS_OPTIONS = [
  { value: "currently_using", label: "Currently Using OA" },
  { value: "not_using", label: "Not Using OA" },
  { value: "want_to_join", label: "Want to Join OA" },
] as const;

export interface RegulatoryDocDef {
  id: string;
  name: string;
  mandatory: boolean;
}

export const REGULATORY_DOCUMENTS: RegulatoryDocDef[] = [
  { id: "noc_discom", name: "NOC from DISCOM", mandatory: true },
  { id: "state_regulatory", name: "State Regulatory Approval", mandatory: true },
  { id: "oa_agreement", name: "OA Agreement Draft", mandatory: false },
];

// Indian states with districts (representative subset)
export const INDIAN_STATES_DISTRICTS: Record<string, string[]> = {
  "Andhra Pradesh": ["Anantapur", "Chittoor", "Guntur", "Krishna", "Kurnool", "Nellore", "Prakasam", "Srikakulam", "Visakhapatnam", "Vizianagaram"],
  "Chhattisgarh": ["Bilaspur", "Durg", "Korba", "Raigarh", "Raipur", "Rajnandgaon"],
  "Delhi": ["Central Delhi", "East Delhi", "New Delhi", "North Delhi", "South Delhi", "West Delhi"],
  "Gujarat": ["Ahmedabad", "Bharuch", "Gandhinagar", "Jamnagar", "Kutch", "Rajkot", "Surat", "Vadodara"],
  "Haryana": ["Ambala", "Faridabad", "Gurugram", "Hisar", "Karnal", "Panipat", "Rohtak", "Sonipat"],
  "Jharkhand": ["Bokaro", "Dhanbad", "East Singhbhum", "Hazaribagh", "Ranchi", "West Singhbhum"],
  "Karnataka": ["Bangalore Rural", "Bangalore Urban", "Belgaum", "Bellary", "Gulbarga", "Hubli-Dharwad", "Mangalore", "Mysore"],
  "Madhya Pradesh": ["Bhopal", "Gwalior", "Indore", "Jabalpur", "Rewa", "Sagar", "Ujjain"],
  "Maharashtra": ["Aurangabad", "Kolhapur", "Mumbai", "Mumbai Suburban", "Nagpur", "Nashik", "Pune", "Solapur", "Thane"],
  "Odisha": ["Angul", "Cuttack", "Ganjam", "Jharsuguda", "Khordha", "Sambalpur", "Sundargarh"],
  "Punjab": ["Amritsar", "Jalandhar", "Ludhiana", "Mohali", "Patiala"],
  "Rajasthan": ["Ajmer", "Alwar", "Bikaner", "Jaipur", "Jodhpur", "Kota", "Udaipur"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Erode", "Kanchipuram", "Madurai", "Salem", "Tiruchirappalli", "Tirunelveli"],
  "Telangana": ["Hyderabad", "Karimnagar", "Khammam", "Medak", "Nalgonda", "Nizamabad", "Rangareddy", "Warangal"],
  "Uttar Pradesh": ["Agra", "Allahabad", "Bareilly", "Ghaziabad", "Kanpur", "Lucknow", "Meerut", "Noida", "Varanasi"],
  "Uttarakhand": ["Dehradun", "Haridwar", "Nainital", "Rudraprayag", "Udham Singh Nagar"],
  "West Bengal": ["Howrah", "Kolkata", "North 24 Parganas", "Purba Bardhaman", "South 24 Parganas"],
};

export const INDIAN_STATES = Object.keys(INDIAN_STATES_DISTRICTS).sort();

// State-to-DISCOM mapping (MKVDC excluded from Maharashtra per constraints)
export const STATE_DISCOM_MAP: Record<string, string[]> = {
  "Andhra Pradesh": ["APSPDCL", "APEPDCL"],
  "Chhattisgarh": ["CSPDCL"],
  "Delhi": ["BSES Rajdhani", "BSES Yamuna", "Tata Power DDL", "NDPL"],
  "Gujarat": ["UGVCL", "PGVCL", "MGVCL", "DGVCL", "Torrent Power"],
  "Haryana": ["UHBVN", "DHBVN"],
  "Jharkhand": ["JBVNL"],
  "Karnataka": ["BESCOM", "MESCOM", "CESC", "HESCOM", "GESCOM"],
  "Madhya Pradesh": ["MPMKVVCL (East)", "MPMKVVCL (West)", "MPPKVVCL"],
  "Maharashtra": ["MSEDCL", "Tata Power", "BEST", "Adani Electricity"],
  "Odisha": ["TPCODL", "TPNODL", "TPSODL", "TPWODL"],
  "Punjab": ["PSPCL"],
  "Rajasthan": ["JVVNL", "AVVNL", "JdVVNL"],
  "Tamil Nadu": ["TANGEDCO"],
  "Telangana": ["TSSPDCL", "TSNPDCL"],
  "Uttar Pradesh": ["UPPCL", "DVVNL", "MVVNL", "PuVVNL", "PVVNL", "KESCO"],
  "Uttarakhand": ["UPCL"],
  "West Bengal": ["WBSEDCL", "CESC Kolkata"],
};
