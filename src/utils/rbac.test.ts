import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_PERMISSION_KEYS,
  applyRolePreset,
  canAccessCase,
  canAccessDistrict,
  computeAuthorizedUidsForCase,
  createAuditEntry,
  filterCasesForUser,
  hasPermission,
  normalizeLegacyRole,
  ROLE_PRESETS,
} from './rbac';
import type { StaffUser, VictimCase } from '../types';

const superAdmin: StaffUser = {
  uid: 'uid-super-1',
  staffCode: 'UPRF-STF-001',
  name: 'Fictional Super Admin',
  nameNe: 'काल्पनिक सुपर प्रशासक',
  email: 'superadmin@uprf-test.org',
  role: 'super_admin',
  districtAccessMode: 'all',
  allowedDistricts: [],
  allowedCaseIds: [],
  permissions: { ...ROLE_PRESETS.super_admin },
  active: true,
};

const dataEntrySarlahi: StaffUser = {
  uid: 'uid-entry-2',
  staffCode: 'UPRF-STF-002',
  name: 'Fictional Data Entry Officer',
  nameNe: 'काल्पनिक डाटा प्रविष्टि अधिकृत',
  email: 'dataentry@uprf-test.org',
  role: 'data_entry_officer',
  districtAccessMode: 'selected_districts',
  allowedDistricts: ['Sarlahi', 'Mahottari'],
  allowedCaseIds: [],
  permissions: { ...ROLE_PRESETS.data_entry_officer },
  active: true,
};

const investigatorCaseOnly: StaffUser = {
  uid: 'uid-inv-3',
  staffCode: 'UPRF-STF-003',
  name: 'Fictional Investigation Officer',
  nameNe: 'काल्पनिक अनुसन्धान अधिकृत',
  email: 'investigator@uprf-test.org',
  role: 'investigation_officer',
  districtAccessMode: 'selected_cases',
  allowedDistricts: [],
  allowedCaseIds: ['case-sarlahi-1'],
  permissions: { ...ROLE_PRESETS.investigation_officer },
  active: true,
};

const viewerAll: StaffUser = {
  uid: 'uid-view-4',
  staffCode: 'UPRF-STF-004',
  name: 'Fictional Viewer',
  nameNe: 'काल्पनिक अवलोकनकर्ता',
  email: 'viewer@uprf-test.org',
  role: 'viewer',
  districtAccessMode: 'all',
  allowedDistricts: [],
  allowedCaseIds: [],
  permissions: { ...ROLE_PRESETS.viewer },
  active: true,
};

const sampleCases: Pick<VictimCase, 'id' | 'district'>[] = [
  { id: 'case-sarlahi-1', district: 'Sarlahi' },
  { id: 'case-mahottari-2', district: 'Mahottari' },
  { id: 'case-kathmandu-3', district: 'Kathmandu' },
];

test('4 canonical roles expose all 12 permissions accurately', () => {
  assert.equal(ALL_PERMISSION_KEYS.length, 12);

  // Super Admin has all 12
  for (const key of ALL_PERMISSION_KEYS) {
    assert.equal(hasPermission(superAdmin, key), true);
  }

  // Data Entry Officer can enter cases/lenders/tx/collateral/docs but NOT verify, investigate, export, audit, or manage users
  assert.equal(hasPermission(dataEntrySarlahi, 'canRegisterVictim'), true);
  assert.equal(hasPermission(dataEntrySarlahi, 'canRecordTransactions'), true);
  assert.equal(hasPermission(dataEntrySarlahi, 'canVerifyFinancialDocs'), false);
  assert.equal(hasPermission(dataEntrySarlahi, 'canUpdateInvestigation'), false);
  assert.equal(hasPermission(dataEntrySarlahi, 'canManageUsers'), false);

  // Investigation Officer can verify financial docs, update investigation, export reports, view audit logs, but NOT manage users
  assert.equal(hasPermission(investigatorCaseOnly, 'canVerifyFinancialDocs'), true);
  assert.equal(hasPermission(investigatorCaseOnly, 'canUpdateInvestigation'), true);
  assert.equal(hasPermission(investigatorCaseOnly, 'canViewAuditLogs'), true);
  assert.equal(hasPermission(investigatorCaseOnly, 'canManageUsers'), false);

  // Viewer can only view victims and export reports
  assert.equal(hasPermission(viewerAll, 'canViewVictims'), true);
  assert.equal(hasPermission(viewerAll, 'canExportReports'), true);
  assert.equal(hasPermission(viewerAll, 'canRegisterVictim'), false);
  assert.equal(hasPermission(viewerAll, 'canEditCases'), false);
  assert.equal(hasPermission(viewerAll, 'canManageUsers'), false);
});

test('deactivated accounts lose all permissions and record access immediately', () => {
  const deactivated = { ...superAdmin, active: false };
  assert.equal(hasPermission(deactivated, 'canManageUsers'), false);
  assert.equal(hasPermission(deactivated, 'canViewVictims'), false);
  assert.equal(canAccessDistrict(deactivated, 'Sarlahi'), false);
  assert.equal(filterCasesForUser(deactivated, sampleCases).length, 0);
});

test('district-based and selected-case access restricts unauthorized records', () => {
  // Super Admin sees all districts and cases
  assert.equal(filterCasesForUser(superAdmin, sampleCases).length, 3);

  // Data Entry Officer assigned to Sarlahi & Mahottari cannot access Kathmandu
  assert.equal(canAccessDistrict(dataEntrySarlahi, 'Sarlahi'), true);
  assert.equal(canAccessDistrict(dataEntrySarlahi, 'Kathmandu'), false);
  const entryCases = filterCasesForUser(dataEntrySarlahi, sampleCases);
  assert.deepEqual(
    entryCases.map((c) => c.id),
    ['case-sarlahi-1', 'case-mahottari-2']
  );

  // Investigation Officer assigned to selected case-sarlahi-1 cannot see other cases even in Sarlahi/Mahottari
  assert.equal(canAccessCase(investigatorCaseOnly, sampleCases[0]), true);
  assert.equal(canAccessCase(investigatorCaseOnly, sampleCases[1]), false);
  assert.equal(canAccessCase(investigatorCaseOnly, sampleCases[2]), false);

  // Staff without canViewVictims cannot view any cases even if district mode is all
  const blindViewer: StaffUser = {
    ...viewerAll,
    permissions: { ...viewerAll.permissions, canViewVictims: false },
  };
  assert.equal(filterCasesForUser(blindViewer, sampleCases).length, 0);
});

test('computeAuthorizedUidsForCase includes only active authorized staff', () => {
  const allStaff = [
    superAdmin,
    dataEntrySarlahi,
    investigatorCaseOnly,
    { ...viewerAll, active: false },
  ];

  // For case-sarlahi-1: superAdmin + dataEntrySarlahi + investigatorCaseOnly (viewerAll is inactive)
  assert.deepEqual(
    computeAuthorizedUidsForCase(sampleCases[0], allStaff, 'uid-super-1'),
    ['uid-super-1', 'uid-entry-2', 'uid-inv-3']
  );

  // For case-kathmandu-3: only superAdmin
  assert.deepEqual(
    computeAuthorizedUidsForCase(sampleCases[2], allStaff, 'uid-super-1'),
    ['uid-super-1']
  );
});

test('applyRolePreset and normalizeLegacyRole map cleanly', () => {
  const promoted = applyRolePreset(dataEntrySarlahi, 'investigation_officer');
  assert.equal(promoted.role, 'investigation_officer');
  assert.equal(hasPermission(promoted, 'canVerifyFinancialDocs'), true);
  assert.equal(hasPermission(promoted, 'canManageUsers'), false);

  assert.equal(normalizeLegacyRole('admin'), 'super_admin');
  assert.equal(normalizeLegacyRole('field_staff'), 'data_entry_officer');
  assert.equal(normalizeLegacyRole('case_officer'), 'investigation_officer');
  assert.equal(normalizeLegacyRole('auditor'), 'viewer');
});

test('createAuditEntry produces sanitized audit log records with visibleToUids', () => {
  const entry = createAuditEntry({
    actor: dataEntrySarlahi,
    action: 'REGISTER_CASE',
    entityType: 'victim_case',
    entityId: 'case-sarlahi-1',
    summary: '   Registered synthetic case SYNTH-101   ',
    offlineOrigin: true,
    timestampIso: '2026-11-17T08:00:00.000Z',
    visibleToUids: ['uid-super-1', 'uid-inv-3'],
  });
  assert.equal(entry.summary, 'Registered synthetic case SYNTH-101');
  assert.equal(entry.offlineOrigin, true);
  assert.equal(entry.actorRole, 'data_entry_officer');
  assert.deepEqual(entry.visibleToUids, ['uid-super-1', 'uid-inv-3']);
});
