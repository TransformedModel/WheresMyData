import { XMLParser } from 'fast-xml-parser';
import type { RawSignal } from '../types.ts';
import { extractOrgFromHeadline, matchKnownIndianEntity } from '../indianEntities.ts';

interface FeedSource {
  name: string;
  url: string;
  indiaSpecific: boolean;
}

const RSS_FEEDS: FeedSource[] = [
  // 10 Dedicated Google News India RSS Feeds (high recall across Indian & global press, updated continuously)
  {
    name: 'Google News RSS — India Data Breaches',
    url: 'https://news.google.com/rss/search?q=%22data+breach%22+India+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Cybersecurity Incidents & Notices',
    url: 'https://news.google.com/rss/search?q=(%22cybersecurity+incident%22+OR+%22security+incident%22+OR+%22security+notice%22)+India+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Ransomware & Cyberattacks',
    url: 'https://news.google.com/rss/search?q=(ransomware+OR+cyberattack)+India+(bank+OR+hospital+OR+SEBI+OR+CERT-In+OR+company)+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Banking Outages & Suspected Cyberattacks',
    url: 'https://news.google.com/rss/search?q=(bank+OR+UPI+OR+netbanking+OR+iMobile)+(%22DDoS%22+OR+%22cyberattack+suspected%22+OR+%22cyber+incident%22+OR+%22unauthorised+transactions%22)+India+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — SEBI Reg 30 & Exchange Cyber Filings',
    url: 'https://news.google.com/rss/search?q=(%22Regulation+30%22+OR+%22exchange+filing%22+OR+%22stock+exchanges%22)+(%22cybersecurity%22+OR+%22data+loss%22+OR+%22unauthorised+access%22)+India+when:30d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Major Indian Tech & SaaS Breaches',
    url: 'https://news.google.com/rss/search?q=(Zoho+OR+Freshworks+OR+%22Info+Edge%22+OR+Infosys+OR+TCS+OR+Wipro+OR+Razorpay+OR+Paytm+OR+PhonePe+OR+Flipkart+OR+Swiggy+OR+Zomato)+(%22data+breach%22+OR+%22security+incident%22+OR+cyberattack)+when:30d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Aadhaar, PAN & Dark Web Leaks',
    url: 'https://news.google.com/rss/search?q=(Aadhaar+OR+PAN+OR+%22dark+web%22+OR+%22data+leak%22)+India+(breach+OR+leaked+OR+exposed)+when:21d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Healthcare, Telecom & Critical Infra',
    url: 'https://news.google.com/rss/search?q=(hospital+OR+pharma+OR+telecom+OR+airport+OR+power+OR+electricity+OR+portal)+(ransomware+OR+%22data+breach%22+OR+cyberattack)+India+when:21d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Parliament, FIR & CERT-In Updates',
    url: 'https://news.google.com/rss/search?q=(%22Lok+Sabha%22+OR+%22Rajya+Sabha%22+OR+%22CERT-In%22+OR+%22Cyber+Crime%22)+(%22data+breach%22+OR+%22cyberattack%22)+India+when:21d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },
  {
    name: 'Google News RSS — Suspected Incidents & Official Denials',
    url: 'https://news.google.com/rss/search?q=(%22suspected+cyberattack%22+OR+%22alleged+data+breach%22+OR+%22denies+data+breach%22+OR+%22not+a+cyberattack%22+OR+%22refutes%22)+India+when:14d&hl=en-IN&gl=IN&ceid=IN:en',
    indiaSpecific: true,
  },

  // Direct Tier-1 Indian Business, Tech & National Newsrooms
  // (indiaSpecific: false because Indian newspapers also syndicate foreign tech breaches like Mistral/Vodafone UK)
  {
    name: 'The Hindu — Business',
    url: 'https://www.thehindu.com/business/feeder/default.rss',
    indiaSpecific: false,
  },
  {
    name: 'The Hindu — Sci-Tech',
    url: 'https://www.thehindu.com/sci-tech/technology/feeder/default.rss',
    indiaSpecific: false,
  },
  {
    name: 'The Indian Express — Technology',
    url: 'https://indianexpress.com/section/technology/feed/',
    indiaSpecific: false,
  },
  {
    name: 'Economic Times — Tech',
    url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms',
    indiaSpecific: false,
  },
  {
    name: 'Livemint — Technology',
    url: 'https://www.livemint.com/rss/technology',
    indiaSpecific: false,
  },
  {
    name: 'Financial Express — Industry',
    url: 'https://www.financialexpress.com/business/industry/feed/',
    indiaSpecific: false,
  },

  // Global Authoritative Cybersecurity Newsrooms (matched via India terms + Indian HQ Watchlist!)
  {
    name: 'BleepingComputer',
    url: 'https://www.bleepingcomputer.com/feed/',
    indiaSpecific: false,
  },
  {
    name: 'The Hacker News',
    url: 'https://feeds.feedburner.com/TheHackersNews',
    indiaSpecific: false,
  },
  {
    name: 'The Record (Recorded Future)',
    url: 'https://therecord.media/feed',
    indiaSpecific: false,
  },
  {
    name: 'SecurityWeek',
    url: 'https://www.securityweek.com/feed/',
    indiaSpecific: false,
  },
  {
    name: 'DataBreaches.net',
    url: 'https://databreaches.net/feed/',
    indiaSpecific: false,
  },
];

const INDIA_TERMS = [
  'india',
  'indian',
  'mumbai',
  'bengaluru',
  'bangalore',
  'delhi',
  'hyderabad',
  'chennai',
  'pune',
  'kolkata',
  'gurugram',
  'noida',
  'ahmedabad',
  'kochi',
  'jaipur',
  'cert-in',
  'sebi',
  'rbi',
  'aadhaar',
  'uidai',
  'npci',
  'upi',
  'nse',
  'bse',
  'crore',
  'lakh',
  'lok sabha',
  'rajya sabha',
];

const BREACH_TERMS = [
  'data breach',
  'security breach',
  'ransomware',
  'cyberattack',
  'cyber attack',
  'cybersecurity incident',
  'cyber security incident',
  'security incident',
  'data leak',
  'data loss',
  'data theft',
  'siphoned',
  'unauthorized access',
  'unauthorised access',
  'extortion',
  'hacked',
  'customer records',
];

// Exclude generic how-to tips, macro-only roundups, or clearly non-Indian sovereign/foreign-only stories
const NON_INCIDENT_TITLE = /\b(how to protect|tips to|best antivirus|top \d+ vpn|cybersecurity stocks|hiring|job openings|webinar|course)\b/i;
const FOREIGN_SUBJECT_PREFIX = /^(france['’]?s|uk['’]?s|us['’]?s?|china['’]?s|russia['’]?s|japan['’]?s|germany['’]?s|singapore['’]?s|australia['’]?s|south korea['’]?s)\b/i;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

function stripHtml(text: string): string {
  return text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function toIsoDate(raw: string | undefined): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString().slice(0, 10);
  return parsed.toISOString().slice(0, 10);
}

function isIndiaBreachSignal(title: string, desc: string, indiaSpecific: boolean): boolean {
  if (NON_INCIDENT_TITLE.test(title)) return false;
  const combined = `${title} ${desc}`;
  const lower = combined.toLowerCase();

  const hasBreach = BREACH_TERMS.some((t) => lower.includes(t));
  if (!hasBreach) return false;

  const knownEntity = matchKnownIndianEntity(combined);
  if (FOREIGN_SUBJECT_PREFIX.test(title.trim()) && !knownEntity) return false;

  if (indiaSpecific) return true;
  if (knownEntity) return true;
  return INDIA_TERMS.some((t) => lower.includes(t));
}

async function fetchSingleFeed(feed: FeedSource, coverageStart: string): Promise<RawSignal[]> {
  try {
    const res = await fetch(feed.url, {
      headers: {
        'User-Agent': 'WheresMyData-IndiaBreachTracker/1.0 (civic-public-interest)',
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = parser.parse(xml);
    const items = parsed?.rss?.channel?.item || parsed?.feed?.entry || [];
    const list = Array.isArray(items) ? items : [items];

    const signals: RawSignal[] = [];

    for (const item of list.slice(0, 40)) {
      const title = stripHtml(String(item.title?.['#text'] || item.title || ''));
      const desc = stripHtml(String(item.description || item.summary || ''));
      const link = String(
        typeof item.link === 'string'
          ? item.link
          : item.link?.['@_href'] || item.guid || ''
      ).trim();

      if (!title || !link.startsWith('https://')) continue;
      const pubDate = toIsoDate(item.pubDate || item.published || item.updated);
      if (pubDate < coverageStart) continue;

      if (!isIndiaBreachSignal(title, desc, feed.indiaSpecific)) continue;

      const publisher =
        typeof item.source === 'string'
          ? item.source
          : item.source?.['#text'] || feed.name;

      // Crucial fix: always resolve organization_hint via watchlist or headline parser!
      const orgHint = extractOrgFromHeadline(title) || matchKnownIndianEntity(desc)?.canonical || undefined;

      signals.push({
        source_name: String(publisher).trim(),
        tier: 'news',
        title,
        url: link,
        published_date: pubDate,
        snippet: desc.slice(0, 500) || title,
        organization_hint: orgHint,
        country: 'IN',
      });
    }

    return signals;
  } catch {
    return [];
  }
}

export async function collectNewsRssSignals(coverageStart = '2026-01-01'): Promise<RawSignal[]> {
  const results = await Promise.all(RSS_FEEDS.map((f) => fetchSingleFeed(f, coverageStart)));
  const flat = results.flat();
  console.log(`[collector:news-rss] Collected ${flat.length} India-relevant cybersecurity news signals across ${RSS_FEEDS.length} feeds`);
  return flat;
}

export async function queryNewsForOrganization(orgName: string): Promise<RawSignal[]> {
  const q = encodeURIComponent(
    `"${orgName}" (cyberattack OR "data breach" OR ransomware OR "security incident" OR "denies" OR "refutes" OR "false")`
  );
  const url = `https://news.google.com/rss/search?q=${q}&hl=en-IN&gl=IN&ceid=IN:en`;
  return fetchSingleFeed({ name: 'Google News Monitor', url, indiaSpecific: true }, '2026-01-01');
}
