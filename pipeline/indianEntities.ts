export interface KnownIndianEntity {
  canonical: string;
  aliases: string[];
  sector?: string;
  state_ut?: string;
  ticker?: string;
}

/**
 * Curated watchlist of major Indian-headquartered companies, banks, SaaS/tech firms,
 * PSUs, telecoms, healthcare groups, and regulators so global breach feeds catch
 * Indian-HQ incidents (like Zoho or Freshworks) even when the word "India" is omitted.
 */
export const INDIAN_ENTITIES: KnownIndianEntity[] = [
  // Major Indian Banks & Financial Institutions
  { canonical: 'State Bank of India (SBI)', aliases: ['state bank of india', 'sbi', 'yono'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: SBIN' },
  { canonical: 'HDFC Bank', aliases: ['hdfc bank', 'hdfc'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: HDFCBANK' },
  { canonical: 'ICICI Bank', aliases: ['icici bank', 'icici'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: ICICIBANK' },
  { canonical: 'Axis Bank', aliases: ['axis bank'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: AXISBANK' },
  { canonical: 'Kotak Mahindra Bank', aliases: ['kotak mahindra bank', 'kotak bank', 'kotak 811'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: KOTAKBANK' },
  { canonical: 'Bank of Baroda', aliases: ['bank of baroda'], sector: 'Banking & Finance', state_ut: 'Gujarat', ticker: 'NSE: BANKBARODA' },
  { canonical: 'Bank of India', aliases: ['bank of india'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: BANKINDIA' },
  { canonical: 'Bank of Maharashtra', aliases: ['bank of maharashtra', 'mahabank'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: MAHABANK' },
  { canonical: 'Punjab National Bank', aliases: ['punjab national bank', 'pnb'], sector: 'Banking & Finance', state_ut: 'Delhi NCR', ticker: 'NSE: PNB' },
  { canonical: 'Punjab & Sind Bank', aliases: ['punjab & sind bank', 'punjab and sind bank'], sector: 'Banking & Finance', state_ut: 'Delhi NCR', ticker: 'NSE: PSB' },
  { canonical: 'Canara Bank', aliases: ['canara bank'], sector: 'Banking & Finance', state_ut: 'Karnataka', ticker: 'NSE: CANBK' },
  { canonical: 'Union Bank of India', aliases: ['union bank of india'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: UNIONBANK' },
  { canonical: 'Indian Bank', aliases: ['indian bank'], sector: 'Banking & Finance', state_ut: 'Tamil Nadu', ticker: 'NSE: INDIANB' },
  { canonical: 'IndusInd Bank', aliases: ['indusind bank'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: INDUSINDBK' },
  { canonical: 'Yes Bank', aliases: ['yes bank'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: YESBANK' },
  { canonical: 'IDFC First Bank', aliases: ['idfc first bank', 'idfc first'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: IDFCFIRSTB' },
  { canonical: 'Bandhan Bank', aliases: ['bandhan bank'], sector: 'Banking & Finance', state_ut: 'West Bengal', ticker: 'NSE: BANDHANBNK' },
  { canonical: 'CSB Bank', aliases: ['csb bank'], sector: 'Banking & Finance', state_ut: 'Kerala', ticker: 'NSE: CSBBANK' },
  { canonical: 'Karur Vysya Bank', aliases: ['karur vysya bank', 'kvb dlite'], sector: 'Banking & Finance', state_ut: 'Tamil Nadu', ticker: 'NSE: KARURVYSYA' },
  { canonical: 'Saraswat Co-operative Bank', aliases: ['saraswat co-operative bank', 'saraswat bank'], sector: 'Banking & Finance', state_ut: 'Maharashtra' },
  { canonical: 'AU Small Finance Bank', aliases: ['au small finance bank', 'au sfb'], sector: 'Banking & Finance', state_ut: 'Rajasthan', ticker: 'NSE: AUBANK' },
  { canonical: 'Federal Bank', aliases: ['federal bank'], sector: 'Banking & Finance', state_ut: 'Kerala', ticker: 'NSE: FEDERALBNK' },
  { canonical: 'RBL Bank', aliases: ['rbl bank'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: RBLBANK' },
  { canonical: 'Bajaj Finance', aliases: ['bajaj finance', 'bajaj finserv'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: BAJFINANCE' },
  { canonical: 'LIC of India', aliases: ['life insurance corporation', 'lic india'], sector: 'Banking & Finance', state_ut: 'Maharashtra', ticker: 'NSE: LICI' },
  { canonical: 'Star Health', aliases: ['star health'], sector: 'Banking & Finance', state_ut: 'Tamil Nadu', ticker: 'NSE: STARHEALTH' },
  { canonical: 'Zerodha', aliases: ['zerodha'], sector: 'FinTech & Payments', state_ut: 'Karnataka' },
  { canonical: 'Groww', aliases: ['groww'], sector: 'FinTech & Payments', state_ut: 'Karnataka' },
  { canonical: 'Angel One', aliases: ['angel one'], sector: 'FinTech & Payments', state_ut: 'Maharashtra', ticker: 'NSE: ANGELONE' },

  // Indian FinTech & Payments
  { canonical: 'PayU India', aliases: ['payu india', 'payu'], sector: 'FinTech & Payments', state_ut: 'Haryana' },
  { canonical: 'Razorpay', aliases: ['razorpay'], sector: 'FinTech & Payments', state_ut: 'Karnataka' },
  { canonical: 'PhonePe', aliases: ['phonepe'], sector: 'FinTech & Payments', state_ut: 'Karnataka' },
  { canonical: 'Paytm', aliases: ['paytm', 'one97 communications'], sector: 'FinTech & Payments', state_ut: 'Uttar Pradesh', ticker: 'NSE: PAYTM' },
  { canonical: 'CRED', aliases: ['cred app', 'dreamplug'], sector: 'FinTech & Payments', state_ut: 'Karnataka' },
  { canonical: 'BharatPe', aliases: ['bharatpe'], sector: 'FinTech & Payments', state_ut: 'Delhi NCR' },
  { canonical: 'MobiKwik', aliases: ['mobikwik'], sector: 'FinTech & Payments', state_ut: 'Haryana' },
  { canonical: 'Pine Labs', aliases: ['pine labs'], sector: 'FinTech & Payments', state_ut: 'Uttar Pradesh' },
  { canonical: 'Jio Payments Bank', aliases: ['jio payments bank'], sector: 'FinTech & Payments', state_ut: 'Maharashtra' },
  { canonical: 'Policybazaar', aliases: ['policybazaar', 'pb fintech'], sector: 'FinTech & Payments', state_ut: 'Haryana', ticker: 'NSE: POLICYBZR' },

  // Indian SaaS, IT Services, Consumer Internet & Telecom
  { canonical: 'Zoho Corporation', aliases: ['zoho', 'zoho corp', 'zoho corporation', 'manageengine'], sector: 'IT, Telecom & Media', state_ut: 'Tamil Nadu' },
  { canonical: 'Freshworks', aliases: ['freshworks', 'freshdesk'], sector: 'IT, Telecom & Media', state_ut: 'Tamil Nadu' },
  { canonical: 'Info Edge (Jeevansathi & Zwayam)', aliases: ['info edge', 'jeevansathi', 'zwayam', 'naukri.com', '99acres'], sector: 'IT, Telecom & Media', state_ut: 'Uttar Pradesh', ticker: 'NSE: NAUKRI' },
  { canonical: 'Tata Consultancy Services (TCS)', aliases: ['tata consultancy services', 'tcs'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: TCS' },
  { canonical: 'Infosys', aliases: ['infosys'], sector: 'IT, Telecom & Media', state_ut: 'Karnataka', ticker: 'NSE: INFY' },
  { canonical: 'Wipro', aliases: ['wipro'], sector: 'IT, Telecom & Media', state_ut: 'Karnataka', ticker: 'NSE: WIPRO' },
  { canonical: 'HCLTech', aliases: ['hcltech', 'hcl technologies'], sector: 'IT, Telecom & Media', state_ut: 'Uttar Pradesh', ticker: 'NSE: HCLTECH' },
  { canonical: 'Tech Mahindra', aliases: ['tech mahindra'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: TECHM' },
  { canonical: 'LTIMindtree', aliases: ['ltimindtree'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: LTIM' },
  { canonical: 'Persistent Systems', aliases: ['persistent systems'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: PERSISTENT' },
  { canonical: 'Nazara Technologies', aliases: ['nazara', 'paper boat apps', 'kiddopia'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: NAZARA' },
  { canonical: 'OnMobile Global', aliases: ['onmobile'], sector: 'IT, Telecom & Media', state_ut: 'Karnataka', ticker: 'NSE: ONMOBILE' },
  { canonical: 'Intellect Design Arena', aliases: ['intellect design arena'], sector: 'Banking & Finance', state_ut: 'Tamil Nadu', ticker: 'NSE: INTELLECT' },
  { canonical: 'Reliance Jio', aliases: ['reliance jio', 'jio'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra' },
  { canonical: 'Bharti Airtel', aliases: ['bharti airtel', 'airtel'], sector: 'IT, Telecom & Media', state_ut: 'Delhi NCR', ticker: 'NSE: BHARTIARTL' },
  { canonical: 'Vodafone Idea', aliases: ['vodafone idea'], sector: 'IT, Telecom & Media', state_ut: 'Maharashtra', ticker: 'NSE: IDEA' },
  { canonical: 'BSNL', aliases: ['bsnl', 'bharat sanchar nigam'], sector: 'IT, Telecom & Media', state_ut: 'Delhi NCR' },
  { canonical: 'Flipkart', aliases: ['flipkart', 'myntra'], sector: 'Retail & E-Commerce', state_ut: 'Karnataka' },
  { canonical: 'Zomato / Eternal', aliases: ['zomato', 'blinkit'], sector: 'Retail & E-Commerce', state_ut: 'Haryana', ticker: 'NSE: ETERNAL' },
  { canonical: 'Swiggy', aliases: ['swiggy', 'instamart'], sector: 'Retail & E-Commerce', state_ut: 'Karnataka', ticker: 'NSE: SWIGGY' },
  { canonical: 'Zepto', aliases: ['zepto'], sector: 'Retail & E-Commerce', state_ut: 'Maharashtra' },
  { canonical: 'Nykaa', aliases: ['nykaa'], sector: 'Retail & E-Commerce', state_ut: 'Maharashtra', ticker: 'NSE: NYKAA' },
  { canonical: 'Meesho', aliases: ['meesho'], sector: 'Retail & E-Commerce', state_ut: 'Karnataka' },
  { canonical: 'MakeMyTrip', aliases: ['makemytrip', 'goibibo', 'redbus'], sector: 'Aviation & Logistics', state_ut: 'Haryana' },
  { canonical: 'Ola', aliases: ['ola cabs', 'ola electric'], sector: 'Aviation & Logistics', state_ut: 'Karnataka' },
  { canonical: 'IndiGo', aliases: ['indigo airlines', 'interglobe aviation'], sector: 'Aviation & Logistics', state_ut: 'Haryana', ticker: 'NSE: INDIGO' },
  { canonical: 'Air India', aliases: ['air india'], sector: 'Aviation & Logistics', state_ut: 'Haryana' },
  { canonical: 'Delhivery', aliases: ['delhivery'], sector: 'Aviation & Logistics', state_ut: 'Haryana', ticker: 'NSE: DELHIVERY' },
  { canonical: 'CloudSEK', aliases: ['cloudsek'], sector: 'IT, Telecom & Media', state_ut: 'Karnataka' },

  // Conglomerates, Manufacturing, Healthcare, Energy & Government
  { canonical: 'Tata Electronics', aliases: ['tata electronics'], sector: 'Manufacturing & Industrial', state_ut: 'Tamil Nadu' },
  { canonical: 'Tata Motors', aliases: ['tata motors'], sector: 'Manufacturing & Industrial', state_ut: 'Maharashtra', ticker: 'NSE: TATAMOTORS' },
  { canonical: 'Tata Power', aliases: ['tata power'], sector: 'Energy & Critical Infra', state_ut: 'Maharashtra', ticker: 'NSE: TATAPOWER' },
  { canonical: 'Reliance Infrastructure', aliases: ['reliance infrastructure', 'reliance infra', 'kudankulam'], sector: 'Energy & Critical Infra', state_ut: 'Tamil Nadu', ticker: 'NSE: RELINFRA' },
  { canonical: 'BESCOM', aliases: ['bescom', 'bangalore electricity supply'], sector: 'Energy & Critical Infra', state_ut: 'Karnataka' },
  { canonical: 'Dynamatic Technologies', aliases: ['dynamatic technologies'], sector: 'Manufacturing & Industrial', state_ut: 'Karnataka', ticker: 'NSE: DYNAMATECH' },
  { canonical: 'Bajaj Auto', aliases: ['bajaj auto'], sector: 'Manufacturing & Industrial', state_ut: 'Maharashtra', ticker: 'NSE: BAJAJ-AUTO' },
  { canonical: 'Mahindra & Mahindra', aliases: ['mahindra & mahindra', 'mahindra'], sector: 'Manufacturing & Industrial', state_ut: 'Maharashtra', ticker: 'NSE: M&M' },
  { canonical: 'Apollo Hospitals', aliases: ['apollo hospitals', 'apollo 24/7'], sector: 'Healthcare & Pharma', state_ut: 'Tamil Nadu', ticker: 'NSE: APOLLOHOSP' },
  { canonical: 'AIIMS', aliases: ['aiims delhi', 'aiims'], sector: 'Healthcare & Pharma', state_ut: 'Delhi NCR' },
  { canonical: 'Max Healthcare', aliases: ['max healthcare', 'max hospital'], sector: 'Healthcare & Pharma', state_ut: 'Delhi NCR', ticker: 'NSE: MAXHEALTH' },
  { canonical: 'Fortis Healthcare', aliases: ['fortis healthcare', 'fortis hospital'], sector: 'Healthcare & Pharma', state_ut: 'Haryana', ticker: 'NSE: FORTIS' },
  { canonical: 'Sun Pharma', aliases: ['sun pharma', 'sun pharmaceutical'], sector: 'Healthcare & Pharma', state_ut: 'Maharashtra', ticker: 'NSE: SUNPHARMA' },
  { canonical: 'Dr. Reddy\'s Laboratories', aliases: ['dr reddy', "dr. reddy's"], sector: 'Healthcare & Pharma', state_ut: 'Telangana', ticker: 'NSE: DRREDDY' },
  { canonical: 'Cipla', aliases: ['cipla'], sector: 'Healthcare & Pharma', state_ut: 'Maharashtra', ticker: 'NSE: CIPLA' },
  { canonical: 'Glenmark Pharmaceuticals', aliases: ['glenmark'], sector: 'Healthcare & Pharma', state_ut: 'Maharashtra', ticker: 'NSE: GLENMARK' },
  { canonical: 'SEBI', aliases: ['sebi smarts', 'sebi'], sector: 'Government & Public', state_ut: 'Maharashtra' },
  { canonical: 'IRCTC', aliases: ['irctc'], sector: 'Aviation & Logistics', state_ut: 'Delhi NCR', ticker: 'NSE: IRCTC' },
  { canonical: 'UIDAI / Aadhaar', aliases: ['uidai'], sector: 'Government & Public', state_ut: 'Pan-India' },
  { canonical: 'NPCI', aliases: ['npci'], sector: 'FinTech & Payments', state_ut: 'Maharashtra' },
  { canonical: 'CBFC', aliases: ['cbfc', 'e-cinepramaan'], sector: 'Government & Public', state_ut: 'Maharashtra' },
  { canonical: 'CBSE', aliases: ['cbse'], sector: 'Education', state_ut: 'Pan-India' },
  { canonical: 'GSTN', aliases: ['gstn', 'goods and services tax network'], sector: 'Government & Public', state_ut: 'Pan-India' },
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchKnownIndianEntity(text: string): KnownIndianEntity | null {
  const lower = text.toLowerCase();
  for (const entity of INDIAN_ENTITIES) {
    for (const alias of entity.aliases) {
      const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(alias)}(?:$|[^a-z0-9])`, 'i');
      if (rx.test(lower)) {
        return entity;
      }
    }
  }
  return null;
}

/**
 * Extracts a likely organization name from a news headline when no watchlist entity matches.
 * Example: "Acme India confirms ransomware attack" -> "Acme India"
 */
export function extractOrgFromHeadline(title: string): string | null {
  const entity = matchKnownIndianEntity(title);
  if (entity) return entity.canonical;

  const patterns = [
    /^([A-Z][A-Za-z0-9&.,' -]{2,42}?)\s+(?:reports|discloses|confirms|suffers|faces|hit by|breached|hacked|warns|says|notifies|halts|suspends|exposes|leaks)\b/i,
    /\b(?:cyberattack|ransomware attack|data breach|data leak|security breach)\s+(?:at|on|hits|targets)\s+([A-Z][A-Za-z0-9&.,' -]{2,42}?)(?:\s+(?:exposes|leaks|compromises|affects|leaves)\b|[,:;|—–-]|$)/i,
  ];

  for (const rx of patterns) {
    const m = rx.exec(title.trim());
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/['’]s$/i, '');
      if (
        candidate.length >= 3 &&
        !/^(india|indian|cyber|hackers|attackers|police|govt|government|report|breaking|update|exclusive|how|why|what)$/i.test(
          candidate
        )
      ) {
        return candidate;
      }
    }
  }
  return null;
}
