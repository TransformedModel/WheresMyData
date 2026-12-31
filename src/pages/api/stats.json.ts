import type { APIRoute } from 'astro';
import { computeAggregates, dataset, dismissedDataset } from '../../lib/data';

export const GET: APIRoute = () => {
  const stats = computeAggregates();
  const payload = {
    generated_at: dataset.metadata.last_pipeline_run,
    coverage_start: dataset.metadata.coverage_start,
    summary: {
      total_tracked: stats.totalTracked,
      confirmed_incidents: stats.confirmedCount,
      unconfirmed_claims_monitored: stats.unconfirmedCount,
      false_claims_removed: stats.dismissedCount,
      confirmed_records_exposed: stats.confirmedRecordsTotal,
      confirmed_volume_gb: stats.confirmedVolumeGbTotal,
      confirmed_financial_theft_inr: stats.confirmedFinancialLossInr,
      aadhaar_or_pan_confirmed_incidents: stats.aadhaarOrPanConfirmedCount,
      sebi_exchange_filings: stats.exchangeFiledCount,
      cert_in_notified: stats.certInNotifiedCount,
    },
    monthly: stats.monthly,
    by_sector: stats.sectors,
    by_vector: stats.vectors,
    by_state_ut: stats.states,
    by_data_category: stats.dataCategories,
    threat_actors: stats.threatActors,
    dismissed_audit_count: dismissedDataset.dismissed.length,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
