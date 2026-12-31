import type { APIRoute } from 'astro';
import { dataset, getAllBreaches } from '../lib/data';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.toString() || 'https://wheresmydata.in').replace(/\/$/, '');
  const breaches = getAllBreaches();

  const items = breaches
    .map((b) => {
      const link = `${origin}/breaches/${b.id}/`;
      const prefix = b.verification_status === 'Unconfirmed — Claimed' ? '[UNCONFIRMED CLAIM] ' : '';
      const pubDate = new Date(`${b.reported_date}T09:00:00Z`).toUTCString();
      const desc =
        b.verification_status === 'Unconfirmed — Claimed' && b.claim_monitoring
          ? `${b.claim_monitoring.disclaimer} ${b.summary}`
          : b.summary;
      return `    <item>
      <title>${escapeXml(`${prefix}${b.organization} — ${b.breach_vector} (${b.sector})`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(b.sector)}</category>
      <description>${escapeXml(desc)}</description>
    </item>`;
    })
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Where&apos;s My Data? — India Cybersecurity Breach Tracker</title>
    <link>${escapeXml(origin)}</link>
    <description>Automated, schema-validated tracker of confirmed Indian cybersecurity breaches and actively monitored unconfirmed claims (Jan 2026+).</description>
    <language>en-IN</language>
    <lastBuildDate>${new Date(dataset.metadata.last_pipeline_run).toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(`${origin}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(rss, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
};
