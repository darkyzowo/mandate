/**
 * Live API verification — prints facts only, never secrets.
 * Run: npx ts-node verify-live.ts
 */
import './load-env';

const UNIFY_BASE = 'https://api.unifygtm.com/data/v1';
const ZERO_BASE = 'https://api.zero.inc';

const results: { check: string; status: 'PASS' | 'FAIL' | 'WARN'; detail: string }[] = [];

function pass(check: string, detail: string) {
  results.push({ check, status: 'PASS', detail });
}
function fail(check: string, detail: string) {
  results.push({ check, status: 'FAIL', detail });
}
function warn(check: string, detail: string) {
  results.push({ check, status: 'WARN', detail });
}

function maskId(id?: string) {
  return id ? `${id.slice(0, 8)}…` : 'n/a';
}

async function unifyPost(path: string, body: unknown) {
  const key = process.env.UNIFY_API_KEY;
  if (!key || key === 'tbc') throw new Error('UNIFY_API_KEY not set');
  const res = await fetch(`${UNIFY_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* */
  }
  return { ok: res.ok, status: res.status, json, text: text.slice(0, 300) };
}

async function zeroGet(path: string) {
  const key = process.env.ZERO_API_KEY;
  if (!key || key === 'tbc') throw new Error('ZERO_API_KEY not set');
  const res = await fetch(`${ZERO_BASE}${path}`, {
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  let json: unknown = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* */
  }
  return { ok: res.ok, status: res.status, json, text: text.slice(0, 300) };
}

async function main() {
  const demoEmail = process.env.ZERO_DEMO_CONTACT_EMAIL?.trim() || 'demo@example.com';
  const wsId = process.env.ZERO_WORKSPACE_ID;

  console.log('=== MANDATE LIVE API VERIFICATION ===\n');
  console.log(`Demo contact: ${demoEmail}`);
  console.log(`Zero workspace: ${wsId ? maskId(wsId) : 'NOT SET'}\n`);

  // ── ENV ──
  if (process.env.UNIFY_API_KEY && process.env.UNIFY_API_KEY !== 'tbc') {
    pass('UNIFY_API_KEY', 'Configured');
  } else fail('UNIFY_API_KEY', 'Missing or tbc');

  if (process.env.ZERO_API_KEY && process.env.ZERO_API_KEY !== 'tbc') {
    pass('ZERO_API_KEY', 'Configured');
  } else fail('ZERO_API_KEY', 'Missing or tbc');

  if (wsId && wsId !== 'tbc') pass('ZERO_WORKSPACE_ID', 'Configured');
  else fail('ZERO_WORKSPACE_ID', 'Missing or tbc');

  // ── UNIFY: domain lookup (wise + marsh) ──
  for (const domain of ['wise.com', 'marsh.com']) {
    const r = await unifyPost('/objects/company/records/find-unique', { match: { domain } });
    if (r.ok) {
      const data = r.json as { data?: { id?: string; attributes?: Record<string, unknown> } | null };
      if (data?.data?.id) {
        const attrs = data.data.attributes ?? {};
        pass(
          `Unify find-unique ${domain}`,
          `Record ${maskId(data.data.id)} | employees=${attrs.employee_count ?? 'n/a'} | industry=${attrs.industry ?? 'n/a'} | lead_source=${attrs.lead_source ?? 'n/a'}`
        );
      } else {
        warn(`Unify find-unique ${domain}`, 'HTTP 200 but no record (null data)');
      }
    } else {
      fail(`Unify find-unique ${domain}`, `HTTP ${r.status}: ${r.text}`);
    }
  }

  // ── UNIFY: demo person lookup ──
  const personLookup = await unifyPost('/objects/person/records/find-unique', {
    match: { email: demoEmail },
  });
  if (personLookup.ok) {
    const pdata = personLookup.json as {
      data?: { id?: string; attributes?: Record<string, unknown> } | null;
    };
    if (pdata?.data?.id) {
      const a = pdata.data.attributes ?? {};
      warn(
        `Unify person ${demoEmail}`,
        `EXISTS id=${maskId(pdata.data.id)} | lead_source=${a.lead_source ?? 'n/a'} | title=${a.title ?? 'n/a'} — re-enroll may NOT fire Email 1 again`
      );
    } else {
      pass(`Unify person ${demoEmail}`, 'Not found — fresh contact, auto-enroll should work on next sync');
    }
  } else {
    fail(`Unify person lookup`, `HTTP ${personLookup.status}`);
  }

  // ── UNIFY: alternate demo person (set DEMO_ALT_EMAIL in env for local checks) ──
  const altEmail = process.env.DEMO_ALT_EMAIL?.trim() || 'demo-alt@example.com';
  const altLookup = await unifyPost('/objects/person/records/find-unique', {
    match: { email: altEmail },
  });
  if (altLookup.ok) {
    const adata = altLookup.json as { data?: { id?: string } | null };
    if (adata?.data?.id) {
      warn(`Unify person ${altEmail}`, `EXISTS id=${maskId(adata.data.id)} — use +tag for fresh demo`);
    } else {
      pass(`Unify person ${altEmail}`, 'Not found — good candidate for live auto-send demo');
    }
  }

  // ── UNIFY: enrollments query (sequences API) ──
  const unifyKey = process.env.UNIFY_API_KEY!;
  try {
    const enrollRes = await fetch('https://api.unifygtm.com/sequences/v1/enrollments/query-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': unifyKey },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(12000),
    });
    if (enrollRes.ok) {
      const ej = (await enrollRes.json()) as { data?: { id?: string; status?: string } };
      pass('Unify sequences enrollments API', `Query job created id=${maskId(ej.data?.id)} status=${ej.data?.status ?? 'unknown'}`);
    } else {
      warn('Unify sequences enrollments API', `HTTP ${enrollRes.status} — may need different scope`);
    }
  } catch (e) {
    warn('Unify sequences enrollments API', String(e));
  }

  // ── ZERO: workspace + companies ──
  const companies = await zeroGet(
    `/api/companies?workspaceId=${wsId}&limit=5&fields=id,name,source`
  );
  if (companies.ok) {
    const list = companies.json as { data?: { id: string; name: string; source?: string }[] };
    pass('Zero companies list', `${list.data?.length ?? 0} companies returned (showing up to 5)`);
    const mandateCo = list.data?.find((c) => c.source === 'mandate' || c.name?.includes('Marsh') || c.name?.includes('Wise'));
    if (mandateCo) {
      pass('Zero Mandate company', `${mandateCo.name} id=${maskId(mandateCo.id)}`);
    } else {
      warn('Zero Mandate company', 'No obvious Mandate-pushed company in first 5 — push may not have run yet');
    }
  } else {
    fail('Zero companies list', `HTTP ${companies.status}: ${companies.text}`);
  }

  // ── ZERO: demo contact ──
  const contactWhere = encodeURIComponent(
    JSON.stringify({ workspaceId: wsId, email: { $eq: demoEmail } })
  );
  const contacts = await zeroGet(`/api/contacts?where=${contactWhere}&limit=3`);
  if (contacts.ok) {
    const clist = contacts.json as { data?: { id: string; email: string; title?: string }[] };
    if (clist.data?.length) {
      pass(
        'Zero demo contact',
        `${demoEmail} id=${maskId(clist.data[0].id)} title=${clist.data[0].title ?? 'n/a'}`
      );
    } else {
      warn('Zero demo contact', `${demoEmail} not in Zero yet — run Push to Zero after Generate`);
    }
  } else {
    fail('Zero contacts lookup', `HTTP ${contacts.status}`);
  }

  // ── ZERO: tasks for mandate ──
  const taskWhere = encodeURIComponent(
    JSON.stringify({ workspaceId: wsId, name: { $contains: 'Mandate' } })
  );
  const tasks = await zeroGet(`/api/tasks?where=${taskWhere}&limit=20`);
  if (tasks.ok) {
    const tlist = tasks.json as { data?: { id: string; name: string }[] };
    const names = tlist.data?.map((t) => t.name) ?? [];
    const intelBrief = names.filter((n) => n.includes('Intel Brief'));
    const emailTasks = names.filter((n) => n.includes('Email'));
    if (intelBrief.length > 0 && emailTasks.length >= 3) {
      pass('Zero rep war room tasks', `${intelBrief.length} intel brief + ${emailTasks.length} email tasks (${tlist.data?.length} total Mandate tasks)`);
    } else if (tlist.data?.length) {
      warn(
        'Zero rep war room tasks',
        `${tlist.data.length} Mandate tasks but expected 1 intel + 3 emails. Names: ${names.slice(0, 4).join(' | ')}`
      );
    } else {
      warn('Zero Mandate tasks', 'No [Mandate] tasks found — run Push to Zero');
    }
  } else {
    fail('Zero tasks lookup', `HTTP ${tasks.status}`);
  }

  // ── Mandate enrich endpoint (if server up) ──
  try {
    const enrichRes = await fetch('http://localhost:3001/api/health', { signal: AbortSignal.timeout(3000) });
    if (enrichRes.ok) {
      pass('Mandate server', 'Running on :3001');
      const cohort = await fetch('http://localhost:3001/api/enrich/cohort', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger: {
            trigger_id: 'CONSUMER_DUTY',
            trigger_name: 'Consumer Duty Fair Value',
            urgency: 'CRITICAL',
            affected_firm_types: ['Payment Institution', 'Insurance Intermediary'],
            regulatory_basis: 'FCA PS22/9',
            id: 'v',
            title: '',
            date: '',
            url: '',
            summary: '',
            source: 'SEED',
            confidence: 0.9,
            buyer_personas: ['HEAD_OF_COMPLIANCE'],
          },
          firms: [
            { frn: '900507', name: 'Wise Payments Limited', firm_type: 'Payment Institution', status: 'Authorised', domain: 'wise.com' },
            { frn: '307511', name: 'Marsh Ltd', firm_type: 'Insurance Intermediary', status: 'Authorised', domain: 'marsh.com' },
          ],
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (cohort.ok) {
        const cj = (await cohort.json()) as { firms?: { name: string; intent_score: number; enrichment?: { source: string } }[] };
        const ranked = cj.firms?.map((f) => `${f.name}:${f.intent_score}(${f.enrichment?.source})`).join(', ');
        pass('Mandate enrich/cohort', `Ranked: ${ranked}`);
      } else {
        fail('Mandate enrich/cohort', `HTTP ${cohort.status}`);
      }
    } else {
      warn('Mandate server', 'Not responding on :3001 — start with npm run dev');
    }
  } catch {
    warn('Mandate server', 'Not running on :3001');
  }

  // ── Zero task breakdown ──
  const taskWhere2 = encodeURIComponent(
    JSON.stringify({ workspaceId: wsId, name: { $contains: 'Mandate' } })
  );
  const tasks2 = await zeroGet(`/api/tasks?where=${taskWhere2}&limit=50`);
  if (tasks2.ok) {
    const tlist2 = tasks2.json as { data?: { name: string }[] };
    const names = tlist2.data?.map((t) => t.name) ?? [];
    const intel = names.filter((n) => n.includes('Intel Brief'));
    const emails = names.filter((n) => n.includes('Email'));
    pass('Zero task breakdown', `Intel brief: ${intel.length} | Email tasks: ${emails.length} | Total Mandate: ${names.length}`);
    if (intel.length === 0) {
      warn('Zero Intel Brief task', 'No Task 0 found — push after latest code deploy, or old pushes pre-war-room');
    }
  }

  // ── Summary ──
  console.log('\n--- RESULTS ---\n');
  for (const r of results) {
    const icon = r.status === 'PASS' ? '✓' : r.status === 'WARN' ? '!' : '✗';
    console.log(`[${icon}] ${r.check}`);
    console.log(`    ${r.detail}\n`);
  }
  const fails = results.filter((r) => r.status === 'FAIL').length;
  const warns = results.filter((r) => r.status === 'WARN').length;
  console.log(`\n=== ${results.length - fails - warns} PASS | ${warns} WARN | ${fails} FAIL ===\n`);

  if (fails > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
