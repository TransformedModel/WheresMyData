import type { APIRoute } from 'astro';
import { getAllBreaches } from '../../lib/data';

function csvEscape(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const GET: APIRoute = () => {
  const breaches = getAllBreaches();
  const headers = [
    'id',
    'organization',
    'verification_status',
    'sector',
    'org_type',
    'state_ut',
    'reported_date',
    'breach_window',
    'breach_vector',
    'threat_actor',
    'records_display',
    'records_count',
    'data_volume_gb',
    'financial_loss_inr',
    'aadhaar_exposed',
    'pan_exposed',
    'sebi_lodr_disclosed',
    'cert_in_notified',
    'primary_source_url',
  ];

  const rows = breaches.map((b) =>
    [
      b.id,
      b.organization,
      b.verification_status,
      b.sector,
      b.org_type,
      b.state_ut,
      b.reported_date,
      b.breach_date.display,
      b.breach_vector,
      b.threat_actor || '',
      b.records_affected.display,
      b.records_affected.count ?? '',
      b.records_affected.data_volume_gb ?? '',
      b.financial_loss_inr ?? '',
      b.sensitive_ids_exposed.aadhaar,
      b.sensitive_ids_exposed.pan,
      b.regulator_action.sebi_lodr_disclosed,
      b.regulator_action.cert_in_notified,
      b.sources[0]?.url || '',
    ]
      .map(csvEscape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n') + '\n';

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="wheres-my-data-india-2026.csv"',
    },
  });
};
