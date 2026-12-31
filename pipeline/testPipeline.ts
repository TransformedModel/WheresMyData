import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BreachDataset, DismissedDataset, RawSignal } from './types.ts';
import { validateDataset } from './validate.ts';
import { monitorUnconfirmedClaims } from './monitorClaims.ts';
import { isDismissedClaim, findMatchingBreach } from './dedupe.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

async function runTests() {
  const schema = JSON.parse(readFileSync(resolve(ROOT, 'data/schema.json'), 'utf-8'));
  const liveDataset: BreachDataset = JSON.parse(readFileSync(resolve(ROOT, 'data/breaches.json'), 'utf-8'));
  const liveDismissed: DismissedDataset = JSON.parse(readFileSync(resolve(ROOT, 'data/dismissed.json'), 'utf-8'));

  // Test 1: Live dataset passes strict schema & hygiene validation
  const val = validateDataset(liveDataset, liveDismissed, schema);
  assert.equal(val.valid, true, `Live dataset failed validation: ${val.errors.join('; ')}`);
  console.log('✓ Test 1 passed: Live dataset conforms to strict JSON Schema & hygiene rules.');

  // Test 2: Active claim monitor promotes an Unconfirmed claim when an official Reg 30 filing arrives
  const clonedForConfirm: BreachDataset = structuredClone(liveDataset);
  const clonedDismissed1: DismissedDataset = structuredClone(liveDismissed);
  const confirmSignal: RawSignal = {
    source_name: 'BSE India (SEBI Reg 30 Filing)',
    tier: 'exchange_filing',
    title: 'Glenmark Pharmaceuticals — Disclosure under Regulation 30 of SEBI (LODR) regarding cybersecurity incident',
    url: 'https://www.bseindia.com/xml-data/corpfiling/AttachLive/example-glenmark.pdf',
    published_date: '2026-12-31',
    snippet: 'Glenmark Pharmaceuticals confirms a cybersecurity incident affecting IT assets.',
    organization_hint: 'Glenmark Pharmaceuticals',
  };

  const promoResult = await monitorUnconfirmedClaims(clonedForConfirm, clonedDismissed1, [confirmSignal], false);
  assert.ok(
    promoResult.promoted.includes('glenmark-pharma-ransomware-claim-2026-02'),
    'Expected Glenmark unconfirmed claim to be promoted upon Reg 30 filing'
  );
  const promotedEntry = clonedForConfirm.breaches.find((b) => b.id === 'glenmark-pharma-ransomware-claim-2026-02');
  assert.equal(promotedEntry?.verification_status, 'Confirmed');
  assert.equal(promotedEntry?.claim_monitoring, null);
  assert.equal(validateDataset(clonedForConfirm, clonedDismissed1, schema).valid, true);
  console.log('✓ Test 2 passed: Unconfirmed claim promoted to Confirmed cleanly on official filing.');

  // Test 3: Active claim monitor automatically REMOVES false/refuted claim and blocks re-ingestion
  const clonedForRefute: BreachDataset = structuredClone(liveDataset);
  const clonedDismissed2: DismissedDataset = structuredClone(liveDismissed);
  const refuteSignal: RawSignal = {
    source_name: 'The Economic Times',
    tier: 'news',
    title: 'Amagi Media Labs formally denied ransomware breach claim as false',
    url: 'https://economictimes.indiatimes.com/tech/example-amagi-denial',
    published_date: '2026-12-31',
    snippet: 'Amagi Media Labs refuted the n0n extortion listing and confirmed no breach occurred.',
    organization_hint: 'Amagi Media Labs',
  };

  const refuteResult = await monitorUnconfirmedClaims(clonedForRefute, clonedDismissed2, [refuteSignal], false);
  assert.ok(
    refuteResult.removedAsFalse.includes('amagi-media-labs-n0n-claim-2026-10'),
    'Expected refuted claim to be removed from active list'
  );
  assert.equal(
    clonedForRefute.breaches.some((b) => b.id === 'amagi-media-labs-n0n-claim-2026-10'),
    false,
    'Refuted claim must no longer exist in active dataset.breaches'
  );
  assert.equal(
    clonedDismissed2.dismissed.some((d) => d.id === 'amagi-media-labs-n0n-claim-2026-10'),
    true,
    'Refuted claim must be logged in dismissed.json'
  );
  assert.ok(
    isDismissedClaim(
      {
        source_name: 'ransomware.live',
        tier: 'threat_feed',
        title: 'Amagi Media Labs listed again',
        url: 'https://www.ransomware.live/group/n0n',
        published_date: '2026-12-31',
        snippet: 'Re-listed claim',
        organization_hint: 'Amagi Media Labs',
      },
      clonedDismissed2.dismissed
    ),
    'Dismissed blocklist must prevent re-ingestion of refuted claims'
  );
  assert.equal(validateDataset(clonedForRefute, clonedDismissed2, schema).valid, true);
  console.log('✓ Test 3 passed: Refuted claim auto-removed, archived in dismissed.json, and blocked from re-ingestion.');

  // Test 4: Deduplication matches aliases across rolling window
  const sbiMatch = findMatchingBreach(
    {
      source_name: 'Livemint',
      tier: 'news',
      title: 'SBI customer leak confirmed by Parliament at 4,280 accounts',
      url: 'https://www.livemint.com/example-sbi-followup',
      published_date: '2026-12-28',
      snippet: 'State Bank of India follow-up',
      organization_hint: 'SBI',
    },
    liveDataset.breaches
  );
  assert.equal(sbiMatch?.id, 'state-bank-of-india-customer-leak-2026-10');
  console.log('✓ Test 4 passed: Deduplicator matched SBI alias to existing canonical record.');

  console.log('\n✅ All 4 pipeline verification tests passed!');
}

runTests().catch((err) => {
  console.error('❌ Pipeline tests failed:', err);
  process.exit(1);
});
