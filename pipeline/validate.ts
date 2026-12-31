import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import type { BreachDataset, DismissedDataset } from './types.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  stats: {
    total: number;
    confirmed: number;
    developing: number;
    unconfirmed: number;
    dismissed: number;
  };
}

export function validateDataset(
  dataset: BreachDataset,
  dismissed: DismissedDataset,
  schemaObj: Record<string, unknown>
): ValidationResult {
  const errors: string[] = [];

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schemaObj);

  if (!validate(dataset)) {
    for (const err of validate.errors || []) {
      errors.push(`Schema error at ${err.instancePath || '/'}: ${err.message}`);
    }
  }

  const seenIds = new Set<string>();
  const dismissedIds = new Set(dismissed.dismissed.map((d) => d.id));
  const coverageStart = dataset.metadata?.coverage_start || '2026-01-01';

  let confirmed = 0;
  let developing = 0;
  let unconfirmed = 0;

  for (const breach of dataset.breaches || []) {
    if (seenIds.has(breach.id)) {
      errors.push(`Duplicate breach ID: ${breach.id}`);
    }
    seenIds.add(breach.id);

    if (dismissedIds.has(breach.id)) {
      errors.push(
        `Breach "${breach.id}" exists in dismissed.json and must not appear in active breaches.json`
      );
    }

    if (breach.reported_date < coverageStart) {
      errors.push(
        `Breach "${breach.id}" reported_date (${breach.reported_date}) predates coverage_start (${coverageStart})`
      );
    }

    if (breach.verification_status === 'Confirmed') confirmed++;
    else if (breach.verification_status === 'Developing') developing++;
    else if (breach.verification_status === 'Unconfirmed — Claimed') {
      unconfirmed++;
      if (!breach.claim_monitoring || !breach.claim_monitoring.disclaimer) {
        errors.push(
          `Unconfirmed breach "${breach.id}" MUST include a claim_monitoring object with a clear disclaimer`
        );
      }
    }

    // Hygiene check: ensure no onion links or raw leaked dump links are cited
    for (const src of breach.sources || []) {
      if (/\.onion(\/|$)/i.test(src.url) || /breachforums|raidforums|darkweb/i.test(src.url)) {
        errors.push(
          `Disallowed dark-web or leak-forum URL in "${breach.id}": ${src.url}`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      total: (dataset.breaches || []).length,
      confirmed,
      developing,
      unconfirmed,
      dismissed: dismissed.dismissed.length,
    },
  };
}

function main() {
  const schemaPath = resolve(ROOT, 'data/schema.json');
  const dataPath = resolve(ROOT, 'data/breaches.json');
  const dismissedPath = resolve(ROOT, 'data/dismissed.json');

  const schemaObj = JSON.parse(readFileSync(schemaPath, 'utf-8'));
  const dataset: BreachDataset = JSON.parse(readFileSync(dataPath, 'utf-8'));
  const dismissed: DismissedDataset = JSON.parse(readFileSync(dismissedPath, 'utf-8'));

  const result = validateDataset(dataset, dismissed, schemaObj);

  if (!result.valid) {
    console.error('❌ Dataset validation FAILED:\n');
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `✅ Dataset valid: ${result.stats.total} active records ` +
      `(${result.stats.confirmed} Confirmed, ${result.stats.developing} Developing, ` +
      `${result.stats.unconfirmed} Unconfirmed — Claimed) | ${result.stats.dismissed} refuted claims archived.`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
