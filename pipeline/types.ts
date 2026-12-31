export type OrgType =
  | 'Listed Company'
  | 'Private Enterprise'
  | 'PSU / Government'
  | 'Bank / NBFC'
  | 'Startup / FinTech'
  | 'Healthcare Provider'
  | 'Critical Infrastructure'
  | 'Education / Research'
  | 'Multi-Entity / Ecosystem';

export type Sector =
  | 'Banking & Finance'
  | 'FinTech & Payments'
  | 'Government & Public'
  | 'Energy & Critical Infra'
  | 'Manufacturing & Industrial'
  | 'Healthcare & Pharma'
  | 'IT, Telecom & Media'
  | 'Retail & E-Commerce'
  | 'Aviation & Logistics'
  | 'Education'
  | 'Professional & B2B Services'
  | 'Other';

export type VerificationStatus =
  | 'Confirmed'
  | 'Developing'
  | 'Unconfirmed — Claimed';

export type DataCategory =
  | 'Identity / KYC'
  | 'Contact Info'
  | 'Financial / Banking'
  | 'Health / Medical'
  | 'Credentials / Auth'
  | 'Employment / HR'
  | 'Corporate / IP'
  | 'Government / Citizen Records'
  | 'Service Disruption Only'
  | 'Under Investigation';

export type ExposureFlag = 'yes' | 'encrypted' | 'no' | 'unknown';

export type BreachVector =
  | 'Ransomware / Extortion'
  | 'Unauthorized Access / Intrusion'
  | 'Third-Party Vendor / Supply Chain'
  | 'Cloud / API Misconfiguration'
  | 'API / Payment Control Bypass'
  | 'Business Email Compromise'
  | 'Web Application / RCE Vulnerability'
  | 'DDoS / Bot Attack'
  | 'Phishing / Credential Compromise'
  | 'Insider / Human Error'
  | 'Unknown';

export type SourceTier =
  | 'regulator'
  | 'exchange_filing'
  | 'primary_org'
  | 'news'
  | 'threat_feed';

export interface BreachSource {
  tier: SourceTier;
  publisher: string;
  title: string;
  url: string;
  published_date: string;
}

export interface TimelineEntry {
  date: string;
  label: string;
  detail: string;
}

export interface ClaimMonitoring {
  active: boolean;
  first_seen?: string | null;
  last_checked: string;
  checks_performed?: number;
  disclaimer: string;
}

export interface BreachRecord {
  id: string;
  organization: string;
  aliases?: string[];
  listed_ticker?: string | null;
  vendor_involved?: string | null;
  org_type: OrgType;
  sector: Sector;
  state_ut: string;
  breach_date: {
    start?: string | null;
    end?: string | null;
    display: string;
    precision: 'day' | 'month' | 'range' | 'unknown';
  };
  discovered_date?: string | null;
  reported_date: string;
  verification_status: VerificationStatus;
  claim_monitoring?: ClaimMonitoring | null;
  data_categories: DataCategory[];
  data_fields_exposed: string[];
  data_confirmed_unaffected?: string[];
  sensitive_ids_exposed: {
    aadhaar: ExposureFlag;
    pan: ExposureFlag;
    financial_upi_card: ExposureFlag;
    credentials: ExposureFlag;
  };
  records_affected: {
    count: number | null;
    claimed_count?: number | null;
    data_volume_gb?: number | null;
    display: string;
    unit: string;
    is_estimate: boolean;
  };
  financial_loss_inr?: number | null;
  service_disruption?: boolean;
  breach_vector: BreachVector;
  threat_actor?: string | null;
  summary: string;
  timeline: TimelineEntry[];
  regulator_action: {
    cert_in_notified: 'yes' | 'no' | 'unknown';
    sebi_lodr_disclosed: 'Reg 30' | 'Reg 27(2)(ba)' | 'N/A' | 'None Reported';
    authorities: string[];
    status:
      | 'Exchange Filing Submitted'
      | 'Police / CBI Investigation'
      | 'CERT-In Notified'
      | 'Regulator Inquiry'
      | 'Penalty Imposed'
      | 'Contained & Disclosed'
      | 'Under Monitoring'
      | 'None Reported';
    fine_inr?: number | null;
    case_ref?: string | null;
    notes?: string | null;
  };
  recommended_actions: string[];
  last_verified: string;
  sources: BreachSource[];
}

export interface BreachDataset {
  metadata: {
    version: string;
    last_updated: string;
    last_pipeline_run: string;
    coverage_start: string;
    notes?: string;
  };
  breaches: BreachRecord[];
}

export interface DismissedClaim {
  id: string;
  organization: string;
  aliases: string[];
  claim_date: string;
  removed_date: string;
  reason: string;
  refutation_source: {
    publisher: string;
    title: string;
    url: string;
    published_date: string;
  };
}

export interface DismissedDataset {
  description: string;
  dismissed: DismissedClaim[];
}

export interface RawSignal {
  source_name: string;
  tier: SourceTier;
  title: string;
  url: string;
  published_date: string;
  snippet: string;
  organization_hint?: string;
  threat_actor_hint?: string | null;
  country?: string;
  raw_metadata?: Record<string, unknown>;
}
