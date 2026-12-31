import type { RawSignal } from '../types.ts';
import { matchKnownIndianEntity } from '../indianEntities.ts';

interface HibpBreach {
  Name: string;
  Title: string;
  Domain: string;
  BreachDate: string;
  AddedDate: string;
  PwnCount: number;
  Description: string;
  DataClasses: string[];
  IsVerified: boolean;
  IsFabricated: boolean;
  IsSpamList: boolean;
}

const TIMEOUT_MS = 12_000;

export async function collectHibpIndiaBreaches(coverageStart = '2026-01-01'): Promise<RawSignal[]> {
  try {
    const res = await fetch('https://haveibeenpwned.com/api/v3/breaches', {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'WheresMyData-IndiaBreachTracker/1.0 (civic-public-interest)',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      console.warn(`[collector:hibp] HTTP ${res.status} — skipping this cycle`);
      return [];
    }

    const breaches: HibpBreach[] = await res.json();
    const signals: RawSignal[] = [];

    for (const b of breaches) {
      if (b.IsFabricated || b.IsSpamList) continue;
      const addedDate = (b.AddedDate || b.BreachDate || '').slice(0, 10);
      const breachDate = (b.BreachDate || addedDate).slice(0, 10);
      if (addedDate < coverageStart && breachDate < coverageStart) continue;

      const text = `${b.Title} ${b.Domain} ${b.Description}`;
      const known = matchKnownIndianEntity(text);
      const isIndianDomain = /\.in$/i.test(b.Domain || '');
      const mentionsIndia = /\b(india|indian|mumbai|bengaluru|bangalore|delhi|hyderabad|chennai|pune|aadhaar)\b/i.test(
        b.Description || ''
      );

      if (!known && !isIndianDomain && !mentionsIndia) continue;

      signals.push({
        source_name: 'Have I Been Pwned (HIBP)',
        tier: 'regulator',
        title: `${known?.canonical || b.Title} data breach indexed by HIBP (${b.PwnCount.toLocaleString('en-US')} accounts)`,
        url: `https://haveibeenpwned.com/PwnedWebsites#${encodeURIComponent(b.Name)}`,
        published_date: addedDate >= coverageStart ? addedDate : breachDate,
        snippet: b.Description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 450),
        organization_hint: known?.canonical || b.Title,
        country: 'IN',
        raw_metadata: {
          pwn_count: b.PwnCount,
          data_classes: b.DataClasses,
          domain: b.Domain,
          is_verified: b.IsVerified,
        },
      });
    }

    console.log(`[collector:hibp] Found ${signals.length} India-relevant HIBP breaches since ${coverageStart}`);
    return signals;
  } catch (err) {
    console.warn(`[collector:hibp] Fetch skipped: ${(err as Error).message}`);
    return [];
  }
}
