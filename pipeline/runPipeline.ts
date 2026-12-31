import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BreachDataset, DismissedDataset, RawSignal } from './types.ts';
import { collectRansomwareLiveIndia } from './collectors/ransomwareLive.ts';
import { collectExchangeCyberFilings } from './collectors/nseBse.ts';
import { collectNewsRssSignals } from './collectors/newsRss.ts';
import { collectHibpIndiaBreaches } from './collectors/hibp.ts';
import { findMatchingBreach, isDismissedClaim, normalizeOrgName } from './dedupe.ts';
import { buildBreachRecordFromSignal } from './extractor.ts';
import { monitorUnconfirmedClaims } from './monitorClaims.ts';
import { validateDataset } from './validate.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const EXPLICIT_CONFIRM_RX =
  /\b(confirms|confirmed|disclosed|discloses|security notice|exchange filing|regulation 30|reg 30|fir filed|lok sabha|rajya sabha|notified affected|reports data breach|reports cybersecurity incident|flags cybersecurity incident)\b/i;

async function run() {
  const dryRun = process.argv.includes('--dry-run');
  console.log(`=== Where's My Data? Automated Ingestion Pipeline (${dryRun ? 'DRY RUN' : 'LIVE'}) ===`);

  const schemaPath = resolve(ROOT, 'data/schema.json');
  const dataPath = resolve(ROOT, 'data/breaches.json');
  const dismissedPath = resolve(ROOT, 'data/dismissed.json');

  const schemaObj = JSON.parse(readFileSync(schemaPath, 'utf-8'));
  const dataset: BreachDataset = JSON.parse(readFileSync(dataPath, 'utf-8'));
  const dismissed: DismissedDataset = JSON.parse(readFileSync(dismissedPath, 'utf-8'));
  const coverageStart = dataset.metadata.coverage_start || '2026-01-01';

  // 1. Collect fresh signals across ALL 4 Indian & global source layers in parallel
  const [exchangeSignals, hibpSignals, newsSignals, ransomwareSignals] = await Promise.all([
    collectExchangeCyberFilings(14),
    collectHibpIndiaBreaches(coverageStart),
    collectNewsRssSignals(coverageStart),
    collectRansomwareLiveIndia(coverageStart),
  ]);

  const allSignals: RawSignal[] = [
    ...exchangeSignals,
    ...hibpSignals,
    ...newsSignals,
    ...ransomwareSignals,
  ];
  console.log(
    `[pipeline] Raw signals collected: ${allSignals.length} ` +
      `(exchange=${exchangeSignals.length}, hibp=${hibpSignals.length}, news=${newsSignals.length}, ransomware=${ransomwareSignals.length})`
  );

  // 2. Actively monitor existing Unconfirmed — Claimed entries (promote confirmed / remove false!)
  const monitorSummary = await monitorUnconfirmedClaims(dataset, dismissed, allSignals, true);
  console.log(
    `[pipeline] Claim monitor: checked=${monitorSummary.checked}, promoted=${monitorSummary.promoted.length}, removed_false=${monitorSummary.removedAsFalse.length}`
  );

  // 3. Attach corroborating signals to existing incidents & cluster brand-new candidates by organization
  let attachedSources = 0;
  let newRecordsAdded = 0;
  let skippedDismissed = 0;

  const newClusters = new Map<string, RawSignal[]>();

  for (const signal of allSignals) {
    if (signal.published_date < coverageStart) continue;

    // Never re-ingest a previously refuted / false claim
    if (isDismissedClaim(signal, dismissed.dismissed)) {
      skippedDismissed++;
      continue;
    }

    const match = findMatchingBreach(signal, dataset.breaches);
    if (match) {
      if (!match.sources.some((s) => s.url === signal.url)) {
        match.sources.push({
          tier: signal.tier,
          publisher: signal.source_name,
          title: signal.title,
          url: signal.url,
          published_date: signal.published_date,
        });
        match.last_verified = new Date().toISOString().slice(0, 10);
        attachedSources++;
      }
      continue;
    }

    // Group unmatched signals by canonical organization name (requires an identifiable org)
    if (!signal.organization_hint) continue;
    const key = normalizeOrgName(signal.organization_hint);
    if (key.length < 3) continue;

    const bucket = newClusters.get(key) || [];
    bucket.push(signal);
    newClusters.set(key, bucket);
  }

  // Prioritize clusters with official filings / HIBP / multi-newsroom corroboration first
  const rankedClusters = [...newClusters.values()].sort((a, b) => {
    const score = (list: RawSignal[]) => {
      let s = list.length;
      if (list.some((x) => x.tier === 'exchange_filing' || x.tier === 'regulator')) s += 50;
      if (list.some((x) => x.tier === 'news')) s += 10;
      return s;
    };
    return score(b) - score(a);
  });

  for (const cluster of rankedClusters) {
    if (newRecordsAdded >= 12) break;

    const primary =
      cluster.find((s) => s.tier === 'exchange_filing' || s.tier === 'regulator') ||
      cluster.find((s) => s.tier === 'news') ||
      cluster[0];

    const uniqueNewsrooms = new Set(
      cluster.filter((s) => s.tier === 'news').map((s) => s.source_name.toLowerCase())
    );
    const hasOfficial = cluster.some(
      (s) => s.tier === 'exchange_filing' || s.tier === 'regulator' || s.tier === 'primary_org'
    );
    const hasExplicitNewsConfirm = cluster.some(
      (s) => s.tier === 'news' && EXPLICIT_CONFIRM_RX.test(`${s.title} ${s.snippet}`)
    );
    const isExplicitlySuspected = cluster.every(
      (s) =>
        s.tier === 'threat_feed' ||
        /\b(suspected|alleged|unconfirmed|fears surface|not confirmed|yet to confirm)\b/i.test(
          `${s.title} ${s.snippet}`
        )
    );

    const record = await buildBreachRecordFromSignal(primary);

    // Determine verification status rigorously:
    // - Official filing / HIBP / (>=2 independent newsrooms or explicit confirm, unless all coverage says suspected/unconfirmed) => Confirmed
    // - Threat-feed only, single rumor, or explicitly suspected/unconfirmed news => Unconfirmed — Claimed (with mandatory disclaimer)
    const shouldConfirm =
      hasOfficial || (!isExplicitlySuspected && (uniqueNewsrooms.size >= 2 || hasExplicitNewsConfirm));
    if (shouldConfirm && record.verification_status !== 'Confirmed') {
      record.verification_status = 'Confirmed';
      record.claim_monitoring = null;
      record.breach_date.display = record.breach_date.display.replace(/\s*\(Claimed\)/i, '');
    } else if (!shouldConfirm && record.verification_status !== 'Unconfirmed — Claimed') {
      const today = new Date().toISOString().slice(0, 10);
      record.verification_status = 'Unconfirmed — Claimed';
      record.claim_monitoring = {
        active: true,
        first_seen: record.reported_date,
        last_checked: today,
        checks_performed: 1,
        disclaimer: `Unconfirmed report: Single-source report naming ${record.organization} without official confirmation or multi-newsroom corroboration yet. Actively monitored every 4 hours — will be promoted if verified or removed automatically if proven false.`,
      };
    }

    // Attach up to 4 additional corroborating sources from the same cluster
    for (const extra of cluster) {
      if (record.sources.length >= 5) break;
      if (!record.sources.some((s) => s.url === extra.url)) {
        record.sources.push({
          tier: extra.tier,
          publisher: extra.source_name,
          title: extra.title,
          url: extra.url,
          published_date: extra.published_date,
        });
      }
    }

    if (dataset.breaches.some((b) => b.id === record.id)) continue;

    dataset.breaches.unshift(record);
    newRecordsAdded++;
    console.log(
      `[pipeline] Added new ${record.verification_status} record: ${record.organization} (${record.id}) [${record.sources.length} source(s)]`
    );
  }

  // Sort breaches newest reported first
  dataset.breaches.sort((a, b) => b.reported_date.localeCompare(a.reported_date));

  const nowIso = new Date().toISOString();
  dataset.metadata.last_pipeline_run = nowIso;
  if (
    newRecordsAdded > 0 ||
    attachedSources > 0 ||
    monitorSummary.promoted.length > 0 ||
    monitorSummary.removedAsFalse.length > 0
  ) {
    dataset.metadata.last_updated = nowIso.slice(0, 10);
  }

  // 4. Hard validation gate — NEVER write invalid data
  const validation = validateDataset(dataset, dismissed, schemaObj);
  if (!validation.valid) {
    console.error('❌ Pipeline output failed schema validation; aborting write:');
    for (const err of validation.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[pipeline] Summary: +${newRecordsAdded} new, +${attachedSources} source updates, ` +
      `${skippedDismissed} blocked by dismissed registry | Total valid: ${validation.stats.total} ` +
      `(${validation.stats.confirmed} Confirmed, ${validation.stats.unconfirmed} Unconfirmed).`
  );

  if (dryRun) {
    console.log('[pipeline] Dry run complete — no files modified.');
    return;
  }

  writeFileSync(dataPath, JSON.stringify(dataset, null, 2) + '\n', 'utf-8');
  writeFileSync(dismissedPath, JSON.stringify(dismissed, null, 2) + '\n', 'utf-8');
  console.log('✅ Updated data/breaches.json and data/dismissed.json successfully.');
}

run().catch((err) => {
  console.error('❌ Pipeline crashed:', err);
  process.exit(1);
});
