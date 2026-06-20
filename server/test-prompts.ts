import dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
dotenv.config({ path: '../.env' });

import { TriggerClassificationService } from './services/TriggerClassificationService';
import { SequenceGenerationService } from './services/SequenceGenerationService';
import { RegulatoryItem, FCAFirm } from './types';

async function main() {
  const seedTriggers: RegulatoryItem[] = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../data/seed-triggers.json'), 'utf8')
  );

  console.log('\n=== TEST 1: Classification ===\n');
  const classifier = new TriggerClassificationService();
  const classified = await classifier.classify(seedTriggers);

  for (const item of classified) {
    const pass = item.trigger_id !== 'UNCLASSIFIED' && item.confidence >= 0.70;
    console.log(`${pass ? '✓' : '✗'} ${item.id}: ${item.trigger_id} (${item.confidence.toFixed(2)}) — ${item.trigger_name}`);
  }

  const consumerDuty = classified.find(c => c.trigger_id === 'CONSUMER_DUTY');
  if (!consumerDuty) {
    console.error('\n✗ CRITICAL: Consumer Duty item not classified correctly. Fix the classification prompt before tomorrow.\n');
    process.exit(1);
  }
  if (consumerDuty.confidence < 0.85) {
    console.warn(`\n⚠ Consumer Duty confidence is ${consumerDuty.confidence.toFixed(2)} — target is ≥0.85. Consider refining the prompt.\n`);
  } else {
    console.log('\n✓ Consumer Duty classification PASSED\n');
  }

  console.log('\n=== TEST 2: Sequence Generation ===\n');
  const generator = new SequenceGenerationService();

  const demoFirm: FCAFirm = {
    frn: '000001',
    name: 'Demo Insurance Intermediary Ltd',
    firm_type: 'Insurance Intermediary',
    status: 'Authorised',
  };

  const sequence = await generator.generate(
    consumerDuty,
    'FairView automates FCA Consumer Duty fair-value assessments for insurance intermediaries. We generate board-ready fair value reports in 48 hours, cutting compliance team effort by 60%.',
    'CCO',
    demoFirm
  );

  const email1 = sequence.steps[0];
  console.log('Email 1 Subject:', email1.subject);
  console.log('Email 1 Body:\n', email1.body);

  // Validation checks
  const checks = [
    { name: 'Contains "Enforcement Watch"', pass: email1.body.includes('Enforcement Watch') },
    { name: 'Contains "2026" (date reference)', pass: email1.body.includes('2026') },
    { name: 'Subject ≤60 chars', pass: email1.subject.length <= 60 },
    { name: 'Body ≥150 words', pass: email1.body.split(' ').length >= 150 },
    { name: 'Body ≤220 words', pass: email1.body.split(' ').length <= 220 },
    { name: 'No forbidden phrase: "regulatory environment"', pass: !email1.body.toLowerCase().includes('regulatory environment') },
    { name: 'No forbidden phrase: "stay compliant"', pass: !email1.body.toLowerCase().includes('stay compliant') },
    { name: 'No em-dashes in body', pass: !/[—–]/.test(email1.body) },
    { name: 'Contains mandatory footer', pass: email1.body.includes('commercial marketing') },
  ];

  let allPassed = true;
  for (const check of checks) {
    console.log(`${check.pass ? '✓' : '✗'} ${check.name}`);
    if (!check.pass) allPassed = false;
  }

  if (allPassed) {
    console.log('\n✓ Sequence generation PASSED — saving to data/demo-sequence.json\n');
    fs.writeFileSync(
      path.join(__dirname, '../data/demo-sequence.json'),
      JSON.stringify(sequence, null, 2)
    );
  } else {
    console.error('\n✗ Sequence generation has failures — refine the prompt and re-run.\n');
  }
}

main().catch(console.error);
