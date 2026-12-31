import type { BreachRecord, DismissedClaim, RawSignal } from './types.ts';

const STRIP_SUFFIXES = [
  'limited',
  'ltd',
  'private',
  'pvt',
  'india',
  'indian',
  'inc',
  'corp',
  'corporation',
  'technologies',
  'systems',
  'services',
  'group',
  'site',
  'website',
  'portal',
  'app',
  'server',
];

export function normalizeOrgName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/^(?:the\s+|data\s+breach\s+at\s+|cyberattack\s+(?:at|on)\s+)/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STRIP_SUFFIXES.includes(tok));
  return cleaned.join(' ').trim();
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function tokenOverlap(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter(Boolean));
  const setB = new Set(b.split(' ').filter(Boolean));
  if (setA.size === 0 || setB.size === 0) return 0;
  let shared = 0;
  for (const t of setA) {
    if (setB.has(t)) shared++;
  }
  return shared / Math.min(setA.size, setB.size);
}

function daysBetween(isoA: string, isoB: string): number {
  const a = new Date(isoA).getTime();
  const b = new Date(isoB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.abs(a - b) / 86_400_000;
}

export function isDismissedClaim(
  signal: RawSignal,
  dismissedList: DismissedClaim[]
): DismissedClaim | null {
  const haystack = `${signal.organization_hint || ''} ${signal.title}`.toLowerCase();
  const normHint = normalizeOrgName(signal.organization_hint || signal.title);

  for (const item of dismissedList) {
    const names = [item.organization, ...(item.aliases || [])];
    for (const candidate of names) {
      const normCand = normalizeOrgName(candidate);
      if (
        (normCand.length >= 3 && haystack.includes(normCand)) ||
        (normCand.length >= 3 && tokenOverlap(normHint, normCand) >= 0.85)
      ) {
        if (daysBetween(signal.published_date, item.claim_date) <= 90) {
          return item;
        }
      }
    }
  }
  return null;
}

export function findMatchingBreach(
  signal: RawSignal,
  existing: BreachRecord[]
): BreachRecord | null {
  const signalText = `${signal.organization_hint || ''} ${signal.title}`.toLowerCase();
  const normHint = signal.organization_hint ? normalizeOrgName(signal.organization_hint) : '';

  for (const breach of existing) {
    // Same URL already cited
    if (breach.sources.some((s) => s.url === signal.url)) {
      return breach;
    }

    const candidates = [breach.organization, ...(breach.aliases || [])];
    for (const cand of candidates) {
      const normCand = normalizeOrgName(cand);
      if (normCand.length < 3) continue;

      const directMatch = signalText.includes(normCand);
      const overlapMatch = normHint ? tokenOverlap(normHint, normCand) >= 0.8 : false;

      if ((directMatch || overlapMatch) && daysBetween(signal.published_date, breach.reported_date) <= 75) {
        return breach;
      }
    }
  }

  return null;
}
