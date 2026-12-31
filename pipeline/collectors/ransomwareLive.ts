import type { RawSignal } from '../types.ts';

interface RansomwareLiveVictim {
  victim?: string;
  post_title?: string;
  group?: string;
  group_name?: string;
  discovered?: string;
  attackdate?: string;
  published?: string;
  country?: string;
  activity?: string;
  description?: string;
  website?: string;
  post_url?: string;
}

const TIMEOUT_MS = 12_000;

export async function collectRansomwareLiveIndia(coverageStart = '2026-01-01'): Promise<RawSignal[]> {
  const apiKey = process.env.RANSOMWARE_LIVE_API_KEY;
  const url = apiKey
    ? 'https://api-pro.ransomware.live/victims/search?country=IN'
    : 'https://api.ransomware.live/v2/countryvictims/IN';

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': 'WheresMyData-IndiaBreachTracker/1.0 (civic-public-interest)',
  };
  if (apiKey) headers['X-API-KEY'] = apiKey;

  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      console.warn(`[collector:ransomware.live] HTTP ${res.status} — skipping this cycle`);
      return [];
    }

    const body = await res.json();
    const victims: RansomwareLiveVictim[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.victims)
        ? body.victims
        : [];

    const signals: RawSignal[] = [];

    for (const v of victims) {
      const org = (v.victim || v.post_title || '').trim();
      if (
        !org ||
        org.length < 2 ||
        /^(company\s*#?\d+|unnamed|unknown|confidential|undisclosed|indian company)$/i.test(org)
      ) {
        continue;
      }

      const rawDate = (v.discovered || v.published || v.attackdate || '').slice(0, 10);
      const publishedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : new Date().toISOString().slice(0, 10);

      if (publishedDate < coverageStart) continue;

      const group = (v.group || v.group_name || '').trim() || null;

      // Never store .onion URLs — link to ransomware.live's public tracker page instead
      const safeUrl = group
        ? `https://www.ransomware.live/group/${encodeURIComponent(group)}`
        : 'https://www.ransomware.live/countrymap/IN';

      signals.push({
        source_name: 'ransomware.live (India Feed)',
        tier: 'threat_feed',
        title: `${org} listed on ${group || 'ransomware'} extortion site (Unconfirmed Claim)`,
        url: safeUrl,
        published_date: publishedDate,
        snippet:
          (v.description || '').trim() ||
          `Extortion group ${group || 'unknown'} claimed ${org} (${v.activity || 'India'}) on ${publishedDate}. Unverified by the organization.`,
        organization_hint: org,
        threat_actor_hint: group,
        country: 'IN',
        raw_metadata: {
          activity: v.activity || null,
          website: v.website || null,
        },
      });
    }

    console.log(`[collector:ransomware.live] Fetched ${signals.length} India claims since ${coverageStart}`);
    return signals;
  } catch (err) {
    console.warn(`[collector:ransomware.live] Fetch skipped: ${(err as Error).message}`);
    return [];
  }
}
