import type { BreachRecord, BreachVector, DataCategory, OrgType, RawSignal, Sector } from './types.ts';
import { slugify } from './dedupe.ts';
import { matchKnownIndianEntity } from './indianEntities.ts';

function inferSector(text: string): Sector {
  const lower = text.toLowerCase();
  if (/\b(bank|nbfc|credit|lender|sbi|rbi|hdfc|icici|axis|kotak|bandhan)\b/.test(lower)) return 'Banking & Finance';
  if (/\b(fintech|payu|payment|upi|wallet|razorpay|phonepe|paytm)\b/.test(lower)) return 'FinTech & Payments';
  if (/\b(hospital|pharma|clinic|health|diagnostic|medical|cancer)\b/.test(lower)) return 'Healthcare & Pharma';
  if (/\b(government|ministry|police|sebi|municipal|state govt|portal|nic|cbfc)\b/.test(lower)) return 'Government & Public';
  if (/\b(power|electricity|nuclear|bescom|grid|energy|oil|gas|solar)\b/.test(lower)) return 'Energy & Critical Infra';
  if (/\b(airline|airport|railway|logistics|shipping|port)\b/.test(lower)) return 'Aviation & Logistics';
  if (/\b(university|school|college|cbse|iit|education|edtech)\b/.test(lower)) return 'Education';
  if (/\b(retail|ecommerce|e-commerce|marketplace|shopping)\b/.test(lower)) return 'Retail & E-Commerce';
  if (/\b(auto|aerospace|chemical|steel|sugar|electronics|manufacturing|industrial|factory)\b/.test(lower))
    return 'Manufacturing & Industrial';
  if (/\b(telecom|software|cloud|media|gaming|it services|saas|infotech)\b/.test(lower)) return 'IT, Telecom & Media';
  return 'Other';
}

function inferOrgType(sector: Sector, tier: RawSignal['tier']): OrgType {
  if (sector === 'Banking & Finance') return 'Bank / NBFC';
  if (sector === 'FinTech & Payments') return 'Startup / FinTech';
  if (sector === 'Government & Public') return 'PSU / Government';
  if (sector === 'Healthcare & Pharma') return 'Healthcare Provider';
  if (sector === 'Energy & Critical Infra') return 'Critical Infrastructure';
  if (sector === 'Education') return 'Education / Research';
  if (tier === 'exchange_filing') return 'Listed Company';
  return 'Private Enterprise';
}

function inferVector(text: string, tier: RawSignal['tier']): BreachVector {
  const lower = text.toLowerCase();
  if (tier === 'threat_feed' || /ransomware|lockbit|extortion|encrypted/.test(lower)) return 'Ransomware / Extortion';
  if (/s3 bucket|misconfigur|unauthenticated|open database|cloud storage/.test(lower)) return 'Cloud / API Misconfiguration';
  if (/third[- ]party|vendor|contractor|supply chain|salesforce/.test(lower)) return 'Third-Party Vendor / Supply Chain';
  if (/business email compromise|\bbec\b|employee email/.test(lower)) return 'Business Email Compromise';
  if (/payout api|maker-checker|unauthorized transfer|siphoned/.test(lower)) return 'API / Payment Control Bypass';
  if (/\bddos\b|bot[- ]generated|denial[- ]of[- ]service/.test(lower)) return 'DDoS / Bot Attack';
  if (/\brce\b|remote code execution|sql injection|vulnerability/.test(lower)) return 'Web Application / RCE Vulnerability';
  if (/phishing|credential/.test(lower)) return 'Phishing / Credential Compromise';
  return 'Unauthorized Access / Intrusion';
}

function inferCategories(text: string, sector: Sector): DataCategory[] {
  const lower = text.toLowerCase();
  const cats = new Set<DataCategory>();
  if (/aadhaar|pan|passport|voter|kyc|pii|personal data/.test(lower)) cats.add('Identity / KYC');
  if (/email|phone|mobile|address|contact/.test(lower)) cats.add('Contact Info');
  if (/bank|upi|card|loan|financial|crore|transfer|payment/.test(lower)) cats.add('Financial / Banking');
  if (/patient|medical|health|hospital|clinical/.test(lower)) cats.add('Health / Medical');
  if (/password|credential|token|login|otp/.test(lower)) cats.add('Credentials / Auth');
  if (/employee|salary|payslip|hr|payroll/.test(lower)) cats.add('Employment / HR');
  if (sector === 'Government & Public') cats.add('Government / Citizen Records');
  if (cats.size === 0) cats.add('Under Investigation');
  return [...cats];
}

function extractInrLoss(text: string): number | null {
  const match = /(?:₹|rs\.?\s*)(\d+(?:\.\d+)?)\s*(?:crore|cr)\b/i.exec(text);
  if (!match) return null;
  const crore = parseFloat(match[1]);
  if (Number.isNaN(crore) || crore <= 0) return null;
  return Math.round(crore * 10_000_000);
}

/**
 * Optional grounded LLM enrichment using GEMINI_API_KEY (Gemini 2.5 Flash) when available.
 * Falls back cleanly to deterministic extraction if no key is configured or on network error.
 */
async function tryGeminiEnrichment(signal: RawSignal): Promise<Partial<BreachRecord> | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `You extract structured cybersecurity breach metadata STRICTLY from the provided source text.
NEVER invent record counts, dates, or exposed data fields not explicitly stated in the source text. Use null or "unknown" when unspecified.
Return ONLY valid JSON with keys: organization (string), sector (one of: "Banking & Finance","FinTech & Payments","Government & Public","Energy & Critical Infra","Manufacturing & Industrial","Healthcare & Pharma","IT, Telecom & Media","Retail & E-Commerce","Aviation & Logistics","Education","Professional & B2B Services","Other"), state_ut (string, e.g. "Maharashtra" or "Pan-India"), summary (string, 2 neutral factual sentences), threat_actor (string|null), aadhaar ("yes"|"no"|"unknown"), pan ("yes"|"no"|"unknown"), financial_loss_inr (number|null).

Source publisher: ${signal.source_name}
Published: ${signal.published_date}
Title: ${signal.title}
Snippet: ${signal.snippet}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
        signal: AbortSignal.timeout(15_000),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function buildBreachRecordFromSignal(signal: RawSignal): Promise<BreachRecord> {
  const combined = `${signal.title} ${signal.snippet}`;
  const lower = combined.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  const llm = await tryGeminiEnrichment(signal);
  const known = matchKnownIndianEntity(`${signal.organization_hint || ''} ${signal.title} ${signal.snippet}`);
  const organization =
    (known?.canonical ||
      (typeof llm?.organization === 'string' && llm.organization.length >= 2
        ? llm.organization
        : signal.organization_hint || signal.title.split(/[:—–-]/)[0].trim())
    ).slice(0, 90);

  const sector = (known?.sector as Sector) || (llm?.sector as Sector) || inferSector(combined);
  const orgType = inferOrgType(sector, signal.tier);
  const vector = inferVector(combined, signal.tier);
  const categories = inferCategories(combined, sector);
  const isUnconfirmed = signal.tier === 'threat_feed';
  const threatActor =
    (typeof llm?.threat_actor === 'string' ? llm.threat_actor : null) ||
    signal.threat_actor_hint ||
    null;

  const ym = signal.published_date.slice(0, 7);
  const id = `${slugify(organization)}-${ym}`;

  const aadhaarFlag =
    (llm as Record<string, unknown>)?.aadhaar === 'yes' || /\baadhaar\b/.test(lower)
      ? 'yes'
      : 'unknown';
  const panFlag =
    (llm as Record<string, unknown>)?.pan === 'yes' || /\bpan card\b|\bpan number\b/.test(lower)
      ? 'yes'
      : 'unknown';

  const lossInr =
    typeof (llm as Record<string, unknown>)?.financial_loss_inr === 'number'
      ? ((llm as Record<string, unknown>).financial_loss_inr as number)
      : extractInrLoss(combined);

  return {
    id,
    organization,
    aliases: known ? known.aliases.slice(0, 5) : [],
    listed_ticker: known?.ticker || null,
    vendor_involved: null,
    org_type: orgType,
    sector,
    state_ut: known?.state_ut || (typeof llm?.state_ut === 'string' && llm.state_ut) || 'Pan-India',
    breach_date: {
      start: signal.published_date,
      end: signal.published_date,
      display: isUnconfirmed ? `${signal.published_date} (Claimed)` : signal.published_date,
      precision: 'day',
    },
    discovered_date: isUnconfirmed ? null : signal.published_date,
    reported_date: signal.published_date,
    verification_status: isUnconfirmed ? 'Unconfirmed — Claimed' : 'Confirmed',
    claim_monitoring: isUnconfirmed
      ? {
          active: true,
          first_seen: signal.published_date,
          last_checked: today,
          checks_performed: 1,
          disclaimer: `Unconfirmed threat-actor claim: Listed by ${threatActor || 'an extortion group'} on a leak site without official confirmation from ${organization} or an Indian regulator. Our automated monitor checks official filings and reputable newsrooms every 4 hours; this listing will be promoted if corroborated or removed immediately if formally refuted.`,
        }
      : null,
    data_categories: categories,
    data_fields_exposed: [
      isUnconfirmed
        ? `Unverified claim reported on threat feed (${signal.snippet.slice(0, 140)})`
        : signal.snippet.slice(0, 180) || 'Scope under investigation per public disclosure',
    ],
    data_confirmed_unaffected: [],
    sensitive_ids_exposed: {
      aadhaar: aadhaarFlag,
      pan: panFlag,
      financial_upi_card: /\b(bank|upi|card|payment|transfer)\b/.test(lower) ? 'yes' : 'unknown',
      credentials: /\b(password|credential|login|otp)\b/.test(lower) ? 'yes' : 'unknown',
    },
    records_affected: {
      count: null,
      claimed_count: null,
      data_volume_gb: null,
      display: isUnconfirmed ? 'Unverified claim' : 'Under investigation',
      unit: 'records',
      is_estimate: true,
    },
    financial_loss_inr: lossInr,
    service_disruption: /\b(offline|outage|suspended|disrupt|down)\b/.test(lower),
    breach_vector: vector,
    threat_actor: threatActor,
    summary:
      (typeof llm?.summary === 'string' && llm.summary.length >= 20 ? llm.summary : null) ||
      (isUnconfirmed
        ? `${threatActor || 'A threat actor'} listed ${organization} on an extortion leak site on ${signal.published_date}. No official confirmation or regulatory filing has corroborated this claim yet; automated monitoring is active.`
        : `${signal.title}. Documented from ${signal.source_name} on ${signal.published_date}.`),
    timeline: [
      {
        date: signal.published_date,
        label: isUnconfirmed ? 'Leak-Site Claim Observed' : 'Publicly Disclosed',
        detail: signal.title,
      },
    ],
    regulator_action: {
      cert_in_notified: /\bcert-in\b/.test(lower) ? 'yes' : 'unknown',
      sebi_lodr_disclosed:
        signal.tier === 'exchange_filing' || /\bregulation 30\b|\breg 30\b/.test(lower)
          ? 'Reg 30'
          : 'None Reported',
      authorities: signal.tier === 'exchange_filing' ? ['SEBI'] : [],
      status: isUnconfirmed
        ? 'Under Monitoring'
        : signal.tier === 'exchange_filing'
          ? 'Exchange Filing Submitted'
          : 'None Reported',
      fine_inr: null,
      case_ref: null,
      notes: isUnconfirmed
        ? 'Automatically added from threat feed; excluded from confirmed KPI totals pending verification.'
        : null,
    },
    recommended_actions: isUnconfirmed
      ? [
          `Treat this listing as an unconfirmed claim until ${organization} or an authoritative newsroom issues a verified statement.`,
        ]
      : [
          `Monitor official advisories from ${organization}, stay alert for targeted phishing calls/messages, and report unauthorized financial activity to 1930 / cybercrime.gov.in.`,
        ],
    last_verified: today,
    sources: [
      {
        tier: signal.tier,
        publisher: signal.source_name,
        title: signal.title,
        url: signal.url,
        published_date: signal.published_date,
      },
    ],
  };
}
