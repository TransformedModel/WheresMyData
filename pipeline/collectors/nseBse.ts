import type { RawSignal } from '../types.ts';

const CYBER_KEYWORDS = [
  'cyber',
  'ransomware',
  'data breach',
  'data loss',
  'data leak',
  'unauthorized access',
  'unauthorised access',
  'information security incident',
  'it security incident',
  'security breach',
];

// Exclude product launches / awards / webinar announcements that happen to contain "cyber"
const EXCLUDE_PATTERNS = [
  /\blaunch(es|ed|ing)?\b/i,
  /\bpartnership\b/i,
  /\bacquisition\b/i,
  /\bwebinar\b/i,
  /\bconference\b/i,
  /\baward\b/i,
  /\baudit report\b/i,
  /\bappointed\b/i,
];

const TIMEOUT_MS = 12_000;

function matchesCyberIncident(text: string): boolean {
  const lower = text.toLowerCase();
  if (!CYBER_KEYWORDS.some((kw) => lower.includes(kw))) return false;
  if (EXCLUDE_PATTERNS.some((rx) => rx.test(text))) return false;
  return true;
}

function formatBseDate(d: Date): string {
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}

function formatNseDate(d: Date): string {
  return `${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()}`;
}

interface BseAnnouncement {
  NEWSID?: string;
  SLONGNAME?: string;
  SCRIP_CD?: number | string;
  HEADLINE?: string;
  NEWSSUB?: string;
  MORE?: string;
  NEWS_DT?: string;
  ATTACHMENTNAME?: string;
}

interface NseAnnouncement {
  symbol?: string;
  sm_name?: string;
  desc?: string;
  attchmntText?: string;
  attchmntFile?: string;
  an_dt?: string;
}

async function collectBseFilings(lookbackDays: number): Promise<RawSignal[]> {
  const end = new Date();
  const start = new Date(end.getTime() - lookbackDays * 86_400_000);
  const url =
    `https://api.bseindia.com/BseIndiaAPI/api/AnnSubCategoryGetData/w` +
    `?pageno=1&strCat=Company+Update&strPrevDate=${formatBseDate(start)}` +
    `&strScrip=&strSearch=P&strToDate=${formatBseDate(end)}&strType=C&subcategory=-1`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        Referer: 'https://www.bseindia.com/',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      console.warn(`[collector:bse] HTTP ${res.status} — skipping`);
      return [];
    }

    const data = await res.json();
    const rows: BseAnnouncement[] = Array.isArray(data?.Table) ? data.Table : [];
    const signals: RawSignal[] = [];

    for (const row of rows) {
      const combined = `${row.NEWSSUB || ''} ${row.HEADLINE || ''} ${row.MORE || ''}`;
      if (!matchesCyberIncident(combined)) continue;
      const org = (row.SLONGNAME || '').trim();
      if (!org) continue;

      const isoDate = (row.NEWS_DT || '').slice(0, 10);
      const publishedDate = /^\d{4}-\d{2}-\d{2}$/.test(isoDate)
        ? isoDate
        : new Date().toISOString().slice(0, 10);

      const attachmentUrl = row.ATTACHMENTNAME
        ? `https://www.bseindia.com/xml-data/corpfiling/AttachLive/${encodeURIComponent(row.ATTACHMENTNAME)}`
        : 'https://www.bseindia.com/corporates/ann.html';

      signals.push({
        source_name: 'BSE India (SEBI Reg 30 Filing)',
        tier: 'exchange_filing',
        title: (row.NEWSSUB || row.HEADLINE || `${org} — Cybersecurity Disclosure`).trim(),
        url: attachmentUrl,
        published_date: publishedDate,
        snippet: (row.HEADLINE || row.MORE || row.NEWSSUB || '').trim(),
        organization_hint: org,
        country: 'IN',
        raw_metadata: { exchange: 'BSE', scrip_cd: row.SCRIP_CD || null },
      });
    }

    console.log(`[collector:bse] Found ${signals.length} SEBI Reg 30 cyber disclosures`);
    return signals;
  } catch (err) {
    console.warn(`[collector:bse] Fetch skipped: ${(err as Error).message}`);
    return [];
  }
}

async function collectNseFilings(lookbackDays: number): Promise<RawSignal[]> {
  const end = new Date();
  const start = new Date(end.getTime() - lookbackDays * 86_400_000);
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  try {
    // NSE requires an initial homepage hit to obtain session cookies
    const seedRes = await fetch('https://www.nseindia.com/', {
      headers: { 'User-Agent': ua, Accept: 'text/html' },
      signal: AbortSignal.timeout(8_000),
    });
    const setCookie = seedRes.headers.get('set-cookie') || '';
    const cookieHeader = setCookie
      .split(/,(?=[^;]+=[^;]+)/)
      .map((c) => c.split(';')[0].trim())
      .filter(Boolean)
      .join('; ');

    const apiUrl =
      `https://www.nseindia.com/api/corporate-announcements?index=equities` +
      `&from_date=${formatNseDate(start)}&to_date=${formatNseDate(end)}`;

    const res = await fetch(apiUrl, {
      headers: {
        'User-Agent': ua,
        Accept: 'application/json',
        Referer: 'https://www.nseindia.com/companies-listing/corporate-filings-announcements',
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      console.warn(`[collector:nse] HTTP ${res.status} — skipping`);
      return [];
    }

    const rows: NseAnnouncement[] = await res.json();
    if (!Array.isArray(rows)) return [];

    const signals: RawSignal[] = [];
    for (const row of rows) {
      const combined = `${row.desc || ''} ${row.attchmntText || ''}`;
      if (!matchesCyberIncident(combined)) continue;

      const org = (row.sm_name || row.symbol || '').trim();
      if (!org) continue;

      const parsedDate = row.an_dt ? new Date(row.an_dt) : new Date();
      const publishedDate = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString().slice(0, 10)
        : parsedDate.toISOString().slice(0, 10);

      const url =
        row.attchmntFile && row.attchmntFile.startsWith('https://')
          ? row.attchmntFile
          : 'https://www.nseindia.com/companies-listing/corporate-filings-announcements';

      signals.push({
        source_name: 'NSE India (SEBI Reg 30 Filing)',
        tier: 'exchange_filing',
        title: `${org} (${row.symbol || 'NSE'}) — ${(row.desc || 'Cybersecurity Incident Disclosure').trim()}`,
        url,
        published_date: publishedDate,
        snippet: (row.attchmntText || row.desc || '').trim().slice(0, 450),
        organization_hint: org,
        country: 'IN',
        raw_metadata: { exchange: 'NSE', symbol: row.symbol || null },
      });
    }

    console.log(`[collector:nse] Found ${signals.length} SEBI Reg 30 cyber disclosures`);
    return signals;
  } catch (err) {
    console.warn(`[collector:nse] Fetch skipped: ${(err as Error).message}`);
    return [];
  }
}

export async function collectExchangeCyberFilings(lookbackDays = 10): Promise<RawSignal[]> {
  const [bse, nse] = await Promise.all([
    collectBseFilings(lookbackDays),
    collectNseFilings(lookbackDays),
  ]);
  return [...nse, ...bse];
}
