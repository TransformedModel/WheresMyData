import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BreachDataset, BreachRecord, DismissedClaim, DismissedDataset, RawSignal } from './types.ts';
import { queryNewsForOrganization } from './collectors/newsRss.ts';
import { normalizeOrgName } from './dedupe.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const REFUTATION_PATTERNS = [
  /\bformally denied\b/i,
  /\brefuted\b/i,
  /\bfalse claim\b/i,
  /\bhoax\b/i,
  /\bno breach occurred\b/i,
  /\bdenies (any )?(data )?breach\b/i,
  /\bdenies ransomware\b/i,
  /\bdenies cyberattack\b/i,
  /\bnot a cyberattack\b/i,
  /\bruled out (a )?(cyberattack|cyber attack|breach)\b/i,
  /\bfabricated claim\b/i,
  /\bdismisses (data )?breach (reports|claims)\b/i,
  /\bno evidence of (a )?(cyberattack|breach|data leak)\b/i,
];

const CONFIRMATION_PATTERNS = [
  /\bconfirms (cyberattack|data breach|ransomware|security incident|breach)\b/i,
  /\bdisclosed (a )?(cybersecurity|cyber security) incident\b/i,
  /\bregulation 30\b/i,
  /\bfir filed\b/i,
  /\bstock exchange filing\b/i,
  /\bnotified affected customers\b/i,
  /\bcert-in\b.*\b(alerted|notified|investigating)\b/i,
];

export interface MonitorSummary {
  checked: number;
  promoted: string[];
  removedAsFalse: string[];
  unchanged: number;
}

function classifySignalsForClaim(
  breach: BreachRecord,
  signals: RawSignal[]
): {
  verdict: 'confirm' | 'refute' | 'monitor';
  supportingSignals: RawSignal[];
  reason?: string;
} {
  const normOrg = normalizeOrgName(breach.organization);
  const relevant = signals.filter((s) => {
    const text = `${s.title} ${s.snippet}`.toLowerCase();
    return normOrg.length >= 3 && text.includes(normOrg);
  });

  if (relevant.length === 0) {
    return { verdict: 'monitor', supportingSignals: [] };
  }

  // 1. Check for formal refutation / false-claim evidence FIRST
  const refutations = relevant.filter(
    (s) =>
      s.tier !== 'threat_feed' &&
      REFUTATION_PATTERNS.some((rx) => rx.test(`${s.title} ${s.snippet}`))
  );

  if (refutations.length > 0) {
    return {
      verdict: 'refute',
      supportingSignals: refutations,
      reason: `Automatically removed after credible refutation/denial found in ${refutations[0].source_name}: "${refutations[0].title}"`,
    };
  }

  // 2. Check for authoritative confirmation (Tier 1/2 filing OR >=2 independent newsrooms)
  const officialConfirmations = relevant.filter(
    (s) =>
      s.tier === 'exchange_filing' ||
      s.tier === 'regulator' ||
      s.tier === 'primary_org'
  );

  if (officialConfirmations.length > 0) {
    return {
      verdict: 'confirm',
      supportingSignals: officialConfirmations,
      reason: `Corroborated by official ${officialConfirmations[0].tier.replace('_', ' ')} from ${officialConfirmations[0].source_name}.`,
    };
  }

  const newsConfirmations = relevant.filter(
    (s) =>
      s.tier === 'news' &&
      CONFIRMATION_PATTERNS.some((rx) => rx.test(`${s.title} ${s.snippet}`))
  );

  const uniquePublishers = new Set(newsConfirmations.map((s) => s.source_name.toLowerCase()));
  if (uniquePublishers.size >= 2) {
    return {
      verdict: 'confirm',
      supportingSignals: newsConfirmations,
      reason: `Corroborated independently by ${uniquePublishers.size} newsrooms.`,
    };
  }

  return { verdict: 'monitor', supportingSignals: [] };
}

/**
 * Actively monitors every `Unconfirmed — Claimed` record:
 *  - Promotes to `Confirmed` when corroborated by official filing or >=2 newsrooms.
 *  - Removes immediately from `dataset.breaches` and logs into `dismissed.dismissed` if formally refuted / false.
 *  - Updates `last_checked` and `checks_performed` otherwise.
 */
export async function monitorUnconfirmedClaims(
  dataset: BreachDataset,
  dismissed: DismissedDataset,
  freshBatchSignals: RawSignal[] = [],
  enableLiveQueries = true
): Promise<MonitorSummary> {
  const today = new Date().toISOString().slice(0, 10);
  const summary: MonitorSummary = {
    checked: 0,
    promoted: [],
    removedAsFalse: [],
    unchanged: 0,
  };

  const keptBreaches: BreachRecord[] = [];

  for (const breach of dataset.breaches) {
    if (breach.verification_status !== 'Unconfirmed — Claimed') {
      keptBreaches.push(breach);
      continue;
    }

    summary.checked++;
    let candidateSignals = [...freshBatchSignals];

    if (enableLiveQueries) {
      const liveOrgSignals = await queryNewsForOrganization(breach.organization);
      candidateSignals = candidateSignals.concat(liveOrgSignals);
    }

    const decision = classifySignalsForClaim(breach, candidateSignals);

    if (decision.verdict === 'refute') {
      const refSource = decision.supportingSignals[0];
      const dismissedEntry: DismissedClaim = {
        id: breach.id,
        organization: breach.organization,
        aliases: breach.aliases || [],
        claim_date: breach.reported_date,
        removed_date: today,
        reason: decision.reason || 'Claim formally refuted / determined false during automated status monitoring.',
        refutation_source: {
          publisher: refSource.source_name,
          title: refSource.title,
          url: refSource.url,
          published_date: refSource.published_date,
        },
      };
      if (!dismissed.dismissed.some((d) => d.id === dismissedEntry.id)) {
        dismissed.dismissed.unshift(dismissedEntry);
      }
      summary.removedAsFalse.push(breach.id);
      console.log(`[monitor] REMOVED false/refuted claim: ${breach.organization} (${breach.id})`);
      continue; // Dropped from active dataset.breaches!
    }

    if (decision.verdict === 'confirm') {
      breach.verification_status = 'Confirmed';
      breach.claim_monitoring = null;
      breach.last_verified = today;
      breach.breach_date.display = breach.breach_date.display.replace(/\s*\(Claimed\)/i, '');
      breach.regulator_action.status = decision.supportingSignals.some((s) => s.tier === 'exchange_filing')
        ? 'Exchange Filing Submitted'
        : 'Contained & Disclosed';
      if (decision.supportingSignals.some((s) => s.tier === 'exchange_filing')) {
        breach.regulator_action.sebi_lodr_disclosed = 'Reg 30';
      }

      for (const sig of decision.supportingSignals.slice(0, 3)) {
        if (!breach.sources.some((s) => s.url === sig.url)) {
          breach.sources.unshift({
            tier: sig.tier,
            publisher: sig.source_name,
            title: sig.title,
            url: sig.url,
            published_date: sig.published_date,
          });
        }
      }

      breach.timeline.push({
        date: today,
        label: 'Status Promoted to Confirmed',
        detail: decision.reason || 'Corroborated by authoritative sources during automated verification.',
      });

      summary.promoted.push(breach.id);
      console.log(`[monitor] PROMOTED to Confirmed: ${breach.organization} (${breach.id})`);
      keptBreaches.push(breach);
      continue;
    }

    // Still unconfirmed — refresh active monitoring timestamp
    breach.claim_monitoring = {
      active: true,
      first_seen: breach.claim_monitoring?.first_seen || breach.reported_date,
      last_checked: today,
      checks_performed: (breach.claim_monitoring?.checks_performed || 0) + 1,
      disclaimer:
        breach.claim_monitoring?.disclaimer ||
        `Unconfirmed threat-actor claim not yet corroborated by ${breach.organization}. Actively monitored for confirmation or removal if false.`,
    };
    summary.unchanged++;
    keptBreaches.push(breach);
  }

  dataset.breaches = keptBreaches;
  return summary;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const dataPath = resolve(ROOT, 'data/breaches.json');
  const dismissedPath = resolve(ROOT, 'data/dismissed.json');

  const dataset: BreachDataset = JSON.parse(readFileSync(dataPath, 'utf-8'));
  const dismissed: DismissedDataset = JSON.parse(readFileSync(dismissedPath, 'utf-8'));

  const result = await monitorUnconfirmedClaims(dataset, dismissed, [], true);
  console.log(
    `[monitor] Checked ${result.checked} unconfirmed claims -> ` +
      `${result.promoted.length} promoted, ${result.removedAsFalse.length} removed as false, ${result.unchanged} still monitoring.`
  );

  if (!dryRun) {
    dataset.metadata.last_pipeline_run = new Date().toISOString();
    writeFileSync(dataPath, JSON.stringify(dataset, null, 2) + '\n', 'utf-8');
    writeFileSync(dismissedPath, JSON.stringify(dismissed, null, 2) + '\n', 'utf-8');
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
