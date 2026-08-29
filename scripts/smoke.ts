/**
 * Manual smoke test for the demo API. Run with: npx tsx scripts/smoke.ts
 * Requires the server to be running and the database seeded.
 */
const BASE = process.env.BASE ?? 'http://127.0.0.1:4000/api';

async function call(method: string, path: string, body?: unknown, token?: string) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = (await res.json()) as { success: boolean; message?: string; data?: any; errors?: unknown };
  console.log(`${res.status} ${method} ${path} :: ${json.message ?? ''}`);
  if (!json.success && json.errors) console.log('   errors:', JSON.stringify(json.errors));
  return json;
}

async function main() {
  await call('GET', '/health');

  const citizen = await call('POST', '/auth/login', {
    email: 'pooja.deshmukh@example.com',
    password: 'Citizen@123',
  });
  const cToken = citizen.data.token as string;

  await call('GET', '/auth/me', undefined, cToken);
  await call('GET', '/profile/completeness', undefined, cToken);
  await call('GET', '/schemes?page=1&limit=3');
  await call('GET', '/schemes/departments');

  const eligible = await call('GET', '/schemes/eligible/me', undefined, cToken);
  console.log('   eligible count:', eligible.data.eligibleCount);

  // pick an eligible scheme the citizen has not applied for yet
  const existing = await call('GET', '/applications?limit=50', undefined, cToken);
  const usedSchemeIds = new Set(existing.data.applications.map((a: any) => a.scheme.id));
  const target = eligible.data.schemes.find((s: any) => !usedSchemeIds.has(s.schemeId));
  if (!target) {
    console.log('No unused eligible scheme for this citizen; skipping create flow');
    return;
  }

  const draft = await call('POST', '/applications', { schemeId: target.schemeId, academicYear: '2025-26', type: 'FRESH' }, cToken);
  const appId = draft.data.id as string;

  // duplicate must be rejected
  await call('POST', '/applications', { schemeId: target.schemeId, academicYear: '2025-26' }, cToken);

  await call('PATCH', `/applications/${appId}`, { requestedAmount: 15000 }, cToken);

  // submitting without documents must fail, then attach the required ones
  await call('POST', `/applications/${appId}/submit`, undefined, cToken);
  for (const type of draft.data.scheme.requiredDocuments as string[]) {
    await call('POST', `/applications/${appId}/documents`, { type, fileName: `${type}.pdf` }, cToken);
  }
  await call('POST', `/applications/${appId}/submit`, undefined, cToken);
  await call('GET', `/applications/${appId}/timeline`, undefined, cToken);

  const grievance = await call('POST', '/citizen/grievances', {
    category: 'Verification delay',
    subject: 'Smoke test grievance',
    description: 'Created by the smoke test script to verify the grievance flow end to end.',
  }, cToken);

  const admin = await call('POST', '/auth/admin/login', {
    email: 'admin@mahadbt-demo.gov.in',
    password: 'Admin@123',
  });
  const aToken = admin.data.token as string;

  await call('GET', '/admin/stats', undefined, aToken);
  await call('GET', '/admin/applications?status=SUBMITTED&limit=5', undefined, aToken);

  // walk the workflow to PAID
  for (const status of ['UNDER_SCRUTINY', 'INSTITUTE_VERIFICATION', 'DEPARTMENT_VERIFICATION', 'APPROVED', 'PAYMENT_PENDING', 'PAID']) {
    await call('PATCH', `/admin/applications/${appId}/status`, { status, remarks: `Moved to ${status} by smoke test` }, aToken);
  }
  // invalid transition from a final state
  await call('PATCH', `/admin/applications/${appId}/status`, { status: 'SUBMITTED' }, aToken);

  await call('POST', `/admin/applications/${appId}/remarks`, { remarks: 'Reviewed by smoke test' }, aToken);
  await call('PATCH', `/admin/grievances/${grievance.data.id}`, { status: 'RESOLVED', response: 'Resolved by smoke test' }, aToken);

  // citizen-side verification
  const appNo = draft.data.applicationNo as string;
  await call('GET', `/applications/track/${appNo}`, undefined, cToken);
  const notes = await call('GET', '/citizen/notifications', undefined, cToken);
  console.log('   unread notifications:', notes.data.unreadCount);
  await call('PATCH', `/citizen/notifications/${notes.data.notifications[0].id}/read`, undefined, cToken);

  // authorization checks
  await call('GET', '/admin/stats', undefined, cToken);
  await call('GET', '/citizen/dashboard', undefined, aToken);
  await call('GET', '/citizen/dashboard');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
