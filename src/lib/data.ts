import rawDataset from '../../data/breaches.json';
import rawDismissed from '../../data/dismissed.json';
import type { BreachDataset, BreachRecord, DismissedDataset } from '../../pipeline/types';

export const dataset = rawDataset as BreachDataset;
export const dismissedDataset = rawDismissed as DismissedDataset;

export function getAllBreaches(): BreachRecord[] {
  return [...dataset.breaches].sort((a, b) => {
    const dateDiff = b.reported_date.localeCompare(a.reported_date);
    if (dateDiff !== 0) return dateDiff;
    return a.organization.localeCompare(b.organization);
  });
}

export function getBreachById(id: string): BreachRecord | undefined {
  return dataset.breaches.find((b) => b.id === id);
}

export interface MonthlyPoint {
  month: string; // YYYY-MM
  confirmed: number;
  unconfirmed: number;
  total: number;
  records: number;
  financialLossInr: number;
}

export interface CountItem {
  name: string;
  count: number;
  confirmedCount: number;
  unconfirmedCount: number;
}

export interface SiteAggregates {
  totalTracked: number;
  confirmedCount: number;
  developingCount: number;
  unconfirmedCount: number;
  dismissedCount: number;
  confirmedRecordsTotal: number;
  confirmedRecordsDisclosedCount: number;
  confirmedVolumeGbTotal: number;
  confirmedFinancialLossInr: number;
  financialLossIncidentCount: number;
  aadhaarOrPanConfirmedCount: number;
  exchangeFiledCount: number;
  certInNotifiedCount: number;
  serviceDisruptionCount: number;
  thirdPartyVendorCount: number;
  ransomwareCount: number;
  monthly: MonthlyPoint[];
  peakMonth: MonthlyPoint;
  sectors: CountItem[];
  dataCategories: CountItem[];
  vectors: CountItem[];
  states: CountItem[];
  threatActors: CountItem[];
  vendors: CountItem[];
  topFinancialLosses: BreachRecord[];
  topRecordExposures: BreachRecord[];
}

function buildMonths2026(): string[] {
  const months: string[] = [];
  for (let m = 1; m <= 12; m++) {
    months.push(`2026-${String(m).padStart(2, '0')}`);
  }
  return months;
}

function incrementMap(
  map: Map<string, CountItem>,
  key: string,
  isConfirmed: boolean
) {
  const existing = map.get(key) || {
    name: key,
    count: 0,
    confirmedCount: 0,
    unconfirmedCount: 0,
  };
  existing.count += 1;
  if (isConfirmed) existing.confirmedCount += 1;
  else existing.unconfirmedCount += 1;
  map.set(key, existing);
}

function sortCountMap(map: Map<string, CountItem>): CountItem[] {
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function computeAggregates(breaches: BreachRecord[] = getAllBreaches()): SiteAggregates {
  const confirmed = breaches.filter((b) => b.verification_status === 'Confirmed');
  const developing = breaches.filter((b) => b.verification_status === 'Developing');
  const unconfirmed = breaches.filter((b) => b.verification_status === 'Unconfirmed — Claimed');

  let confirmedRecordsTotal = 0;
  let confirmedRecordsDisclosedCount = 0;
  let confirmedVolumeGbTotal = 0;
  let confirmedFinancialLossInr = 0;
  let financialLossIncidentCount = 0;
  let aadhaarOrPanConfirmedCount = 0;
  let exchangeFiledCount = 0;
  let certInNotifiedCount = 0;
  let serviceDisruptionCount = 0;
  let thirdPartyVendorCount = 0;
  let ransomwareCount = 0;

  for (const b of confirmed) {
    if (typeof b.records_affected.count === 'number' && b.records_affected.count > 0) {
      confirmedRecordsTotal += b.records_affected.count;
      confirmedRecordsDisclosedCount++;
    }
    if (typeof b.records_affected.data_volume_gb === 'number' && b.records_affected.data_volume_gb > 0) {
      confirmedVolumeGbTotal += b.records_affected.data_volume_gb;
    }
    if (typeof b.financial_loss_inr === 'number' && b.financial_loss_inr > 0) {
      confirmedFinancialLossInr += b.financial_loss_inr;
      financialLossIncidentCount++;
    }
    if (
      b.sensitive_ids_exposed.aadhaar === 'yes' ||
      b.sensitive_ids_exposed.pan === 'yes'
    ) {
      aadhaarOrPanConfirmedCount++;
    }
    if (
      b.regulator_action.sebi_lodr_disclosed === 'Reg 30' ||
      b.regulator_action.sebi_lodr_disclosed === 'Reg 27(2)(ba)'
    ) {
      exchangeFiledCount++;
    }
    if (b.regulator_action.cert_in_notified === 'yes') {
      certInNotifiedCount++;
    }
    if (b.service_disruption) {
      serviceDisruptionCount++;
    }
    if (b.vendor_involved) {
      thirdPartyVendorCount++;
    }
  }

  for (const b of breaches) {
    if (b.breach_vector === 'Ransomware / Extortion') {
      ransomwareCount++;
    }
  }

  const monthMap = new Map<string, MonthlyPoint>();
  for (const m of buildMonths2026()) {
    monthMap.set(m, {
      month: m,
      confirmed: 0,
      unconfirmed: 0,
      total: 0,
      records: 0,
      financialLossInr: 0,
    });
  }

  const sectorMap = new Map<string, CountItem>();
  const categoryMap = new Map<string, CountItem>();
  const vectorMap = new Map<string, CountItem>();
  const stateMap = new Map<string, CountItem>();
  const actorMap = new Map<string, CountItem>();
  const vendorMap = new Map<string, CountItem>();

  for (const b of breaches) {
    const isConf = b.verification_status !== 'Unconfirmed — Claimed';
    const ym = b.reported_date.slice(0, 7);
    if (!monthMap.has(ym)) {
      monthMap.set(ym, {
        month: ym,
        confirmed: 0,
        unconfirmed: 0,
        total: 0,
        records: 0,
        financialLossInr: 0,
      });
    }
    const mp = monthMap.get(ym)!;
    mp.total += 1;
    if (isConf) {
      mp.confirmed += 1;
      if (b.records_affected.count && b.records_affected.count > 0) {
        mp.records += b.records_affected.count;
      }
      if (b.financial_loss_inr && b.financial_loss_inr > 0) {
        mp.financialLossInr += b.financial_loss_inr;
      }
    } else {
      mp.unconfirmed += 1;
    }

    incrementMap(sectorMap, b.sector, isConf);
    incrementMap(vectorMap, b.breach_vector, isConf);
    incrementMap(stateMap, b.state_ut, isConf);
    for (const cat of b.data_categories) {
      incrementMap(categoryMap, cat, isConf);
    }
    if (b.threat_actor) {
      incrementMap(actorMap, b.threat_actor, isConf);
    }
    if (b.vendor_involved) {
      incrementMap(vendorMap, b.vendor_involved, isConf);
    }
  }

  const monthly = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month));
  const peakMonth = monthly.reduce(
    (best, cur) => (cur.total > best.total ? cur : best),
    monthly[0]
  );

  const topFinancialLosses = confirmed
    .filter((b) => typeof b.financial_loss_inr === 'number' && b.financial_loss_inr > 0)
    .sort((a, b) => (b.financial_loss_inr || 0) - (a.financial_loss_inr || 0));

  const topRecordExposures = confirmed
    .filter((b) => typeof b.records_affected.count === 'number' && b.records_affected.count > 0)
    .sort((a, b) => (b.records_affected.count || 0) - (a.records_affected.count || 0));

  return {
    totalTracked: breaches.length,
    confirmedCount: confirmed.length,
    developingCount: developing.length,
    unconfirmedCount: unconfirmed.length,
    dismissedCount: dismissedDataset.dismissed.length,
    confirmedRecordsTotal,
    confirmedRecordsDisclosedCount,
    confirmedVolumeGbTotal: Math.round(confirmedVolumeGbTotal * 10) / 10,
    confirmedFinancialLossInr,
    financialLossIncidentCount,
    aadhaarOrPanConfirmedCount,
    exchangeFiledCount,
    certInNotifiedCount,
    serviceDisruptionCount,
    thirdPartyVendorCount,
    ransomwareCount,
    monthly,
    peakMonth,
    sectors: sortCountMap(sectorMap),
    dataCategories: sortCountMap(categoryMap),
    vectors: sortCountMap(vectorMap),
    states: sortCountMap(stateMap),
    threatActors: sortCountMap(actorMap),
    vendors: sortCountMap(vendorMap),
    topFinancialLosses,
    topRecordExposures,
  };
}
