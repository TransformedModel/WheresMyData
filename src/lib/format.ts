const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return 'Unknown';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  return `${day} ${MONTHS_SHORT[monthIdx] || match[2]} ${year}`;
}

export function formatMonthHeading(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  return `${MONTHS_LONG[idx] || m} ${y}`;
}

export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  return `${MONTHS_SHORT[idx] || m} '${y.slice(2)}`;
}

export function formatIndianCompact(num: number): string {
  if (num >= 10_000_000) {
    return `${(num / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (num >= 100_000) {
    return `${(num / 100_000).toFixed(2).replace(/\.00$/, '')}L`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('en-IN');
}

export function formatIntlCompact(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return num.toLocaleString('en-US');
}

export function formatInrCrore(amountInr: number): string {
  const crores = amountInr / 10_000_000;
  if (crores >= 100) return `₹${crores.toFixed(1).replace(/\.0$/, '')} Cr`;
  if (crores >= 1) return `₹${crores.toFixed(2).replace(/\.00$/, '')} Cr`;
  const lakhs = amountInr / 100_000;
  if (lakhs >= 1) return `₹${lakhs.toFixed(1).replace(/\.0$/, '')}L`;
  return `₹${amountInr.toLocaleString('en-IN')}`;
}

export function tierLabel(tier: string): string {
  switch (tier) {
    case 'regulator':
      return 'Regulator / Gov';
    case 'exchange_filing':
      return 'NSE / BSE Filing';
    case 'primary_org':
      return 'Official Notice';
    case 'news':
      return 'News Report';
    case 'threat_feed':
      return 'Threat Intel Feed';
    default:
      return 'Source';
  }
}

export function idExposureBadge(aadhaar: string, pan: string): { label: string; tone: 'danger' | 'safe' | 'neutral' } {
  if (aadhaar === 'yes' && pan === 'yes') return { label: 'Aadhaar & PAN Exposed', tone: 'danger' };
  if (aadhaar === 'yes') return { label: 'Aadhaar Exposed', tone: 'danger' };
  if (pan === 'yes') return { label: 'PAN Exposed', tone: 'danger' };
  if (aadhaar === 'encrypted' || pan === 'encrypted') return { label: 'Encrypted IDs', tone: 'neutral' };
  if (aadhaar === 'no' && pan === 'no') return { label: 'No Aadhaar / PAN', tone: 'safe' };
  return { label: 'ID Exposure Unknown', tone: 'neutral' };
}
