import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8'
);

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);

test('firestore.rules enforces default-deny safety net and Eight Pillars invariants', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(
    rulesText.includes(
      'match /{document=**} {\n      allow read, write: if false;\n    }'
    )
  );
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  assert.ok(
    rulesText.includes(
      "request.auth.token.email.lower() == 'myofficework026@gmail.com'"
    )
  );
  assert.ok(rulesText.includes('function isBootstrapAdminUid()'));
  assert.ok(
    rulesText.includes(
      'get(/databases/$(database)/documents/systemConfig/adminBootstrap).data.bootstrapAdminUid == request.auth.uid'
    )
  );

  // Check every collection in blueprint has a matching block in firestore.rules
  const expectedCollections = [
    'match /systemConfig/{docId}',
    'match /staffUsers/{userId}',
    'match /private/{docId}',
    'match /staffInvites/{inviteId}',
    'match /adminSecret/{secretId}',
    'match /adminNotifications/{notifId}',
    'match /cases/{caseId}',
    'match /lenders/{lenderId}',
    'match /transactions/{txId}',
    'match /collaterals/{colId}',
    'match /documents/{docId}',
    'match /investigations/{invId}',
    'match /publicSiteContent/{docId}',
    'match /cmsMedia/{mediaId}',
    'match /membershipRequests/{requestId}',
    'match /auditLogs/{logId}',
  ];
  for (const block of expectedCollections) {
    assert.ok(rulesText.includes(block), `Missing match block: ${block}`);
  }

  // Ensure null-resource safety on publicSiteContent and adminBootstrap
  assert.ok(rulesText.includes("(docId == 'published' && (resource == null || resource.data.status == 'published'))"));
  assert.ok(rulesText.includes('(resource != null && existing().bootstrapAdminUid == request.auth.uid)'));

  // Ensure adminBootstrap cannot be modified or deleted once anchored
  assert.ok(
    rulesText.includes(
      '!exists(/databases/$(database)/documents/systemConfig/adminBootstrap)'
    )
  );
  // Ensure auditLogs and adminBootstrap are immutable
  assert.ok(rulesText.includes('allow update, delete: if false;'));

  // Ensure no blanket allow read/list: if isSignedIn();
  assert.equal(
    /allow\s+(read|list)\s*:\s*if\s*isSignedIn\(\)\s*;/.test(rulesText),
    false
  );
});

test('firestore.rules enforces 4 canonical roles, 12 permissions, and anti-escalation guards', () => {
  const expectedRoles = [
    'super_admin',
    'data_entry_officer',
    'investigation_officer',
    'viewer',
  ];
  for (const role of expectedRoles) {
    assert.ok(rulesText.includes(`'${role}'`), `Missing role: ${role}`);
  }

  const expectedPermissions = [
    'canRegisterVictim',
    'canViewVictims',
    'canEditCases',
    'canManageLenders',
    'canRecordTransactions',
    'canVerifyFinancialDocs',
    'canManageCollateral',
    'canUploadDocuments',
    'canUpdateInvestigation',
    'canExportReports',
    'canViewAuditLogs',
    'canManageUsers',
  ];
  for (const perm of expectedPermissions) {
    assert.ok(rulesText.includes(`'${perm}'`), `Missing permission: ${perm}`);
  }

  // Non-managers cannot modify RBAC fields on their own profile
  assert.ok(
    rulesText.includes(
      "isOwner(userId) && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'nameNe', 'updatedAt'])"
    )
  );
  // Prevent self-assigned roles without trusted admin invite
  assert.ok(rulesText.includes('matchesTrustedInvite(incoming())'));
  // Prevent managers from deactivating themselves
  assert.ok(rulesText.includes('!(isOwner(userId) && incoming().active == false)'));
  // District and selected-case access enforcement
  assert.ok(rulesText.includes('staffCanAccessDistrict(incoming().district)'));
  assert.ok(rulesText.includes('staffCanAccessCase(caseId, existing().district)'));
  assert.ok(rulesText.includes("staffHasPermission('canVerifyFinancialDocs')"));
  // Legacy schema cleanup allows staff manager to remove deprecated districtScope
  assert.ok(rulesText.includes("'districtScope'"));

  // Blueprint alignment
  assert.ok(blueprint.entities.AdminBootstrap);
  assert.ok(blueprint.entities.StaffUser);
  assert.ok(blueprint.entities.StaffInvite);
  assert.ok(blueprint.entities.StaffInviteSecret);
  assert.ok(blueprint.entities.AdminNotification);
  assert.ok(blueprint.entities.VictimCase);
  assert.ok(blueprint.entities.AuditLogEntry);
  assert.ok(blueprint.entities.PublicSiteContent);
  assert.ok(blueprint.entities.CmsMedia);
  assert.ok(blueprint.entities.MembershipRequest);
});

test('firestore.rules enforces 2-step 6-digit verification number for new CMS staff and Admin-only notifications', () => {
  // Super Admin requires cmsVerified == true unless bootstrapped admin
  assert.ok(rulesText.includes('staffDoc().cmsVerified == true'));
  // Newly invited staff cannot self-create with cmsVerified: true
  assert.ok(rulesText.includes('incoming().cmsVerified == false'));
  assert.ok(rulesText.includes("!('verificationCodeAttempt' in incoming())"));
  // Owner can only flip cmsVerified to true when verificationCodeAttempt matches Admin-only adminSecret/code
  assert.ok(rulesText.includes("incoming().diff(existing()).affectedKeys().hasOnly(['cmsVerified', 'verificationCodeAttempt', 'updatedAt'])"));
  assert.ok(rulesText.includes('/adminSecret/code).data.code == incoming().verificationCodeAttempt'));
  assert.ok(rulesText.includes('request.time <= get(/databases/$(database)/documents/staffInvites/$(existing().inviteId)/adminSecret/code).data.expiresAt'));
  // adminSecret is strictly limited to verified Super Admins
  assert.ok(rulesText.includes('allow get, list: if isSuperAdmin();'));
  // Unverified invited staff can only submit empty code_requested notification, never staff_access_code
  assert.ok(rulesText.includes("incoming().type == 'staff_access_code'"));
  assert.ok(rulesText.includes("incoming().type == 'code_requested'"));
  assert.ok(rulesText.includes("incoming().verificationCode == ''"));
});

test('firestore.rules enforces ownership, non-admin authorizedUids lock, batch atomicity, and composite indexes', () => {
  // Non-admin case edit block must NOT permit modifying authorizedUids
  const nonAdminCaseEditMatch = rulesText.match(
    /staffHasPermission\('canEditCases'\)\s*&&\s*staffCanAccessCase\(caseId,\s*existing\(\)\.district\)\s*&&\s*incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(\[([^\]]+)\]\)/
  );
  assert.ok(nonAdminCaseEditMatch, 'Non-admin case edit affectedKeys block missing');
  assert.equal(nonAdminCaseEditMatch[1].includes("'authorizedUids'"), false);

  // Private PII doc locked to 'info'
  assert.ok(rulesText.includes("docId == 'info'"));

  // Ownership checks on subcollection updates & case membership
  assert.ok(rulesText.includes('existing().ownerId == request.auth.uid'));
  assert.ok(
    rulesText.includes(
      'getAfter(/databases/$(database)/documents/cases/$(caseId)).data.updatedAt == request.time'
    )
  );

  // CMS author check & membershipRequests ID guard
  assert.ok(rulesText.includes('data.updatedBy == request.auth.uid'));
  assert.ok(rulesText.includes('isValidMembershipRequestCreate(incoming())'));

  // Composite indexes exist and cover filtered + paginated queries
  const indexes = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firestore.indexes.json'), 'utf8')
  );
  assert.ok(Array.isArray(indexes.indexes) && indexes.indexes.length >= 10);
  const hasCasesComposite = indexes.indexes.some(
    (idx: { collectionGroup: string; fields: { fieldPath: string }[] }) =>
      idx.collectionGroup === 'cases' &&
      idx.fields.some((f) => f.fieldPath === 'authorizedUids') &&
      idx.fields.some((f) => f.fieldPath === 'updatedAt')
  );
  const hasAuditComposite = indexes.indexes.some(
    (idx: { collectionGroup: string; fields: { fieldPath: string }[] }) =>
      idx.collectionGroup === 'auditLogs' &&
      idx.fields.some((f) => f.fieldPath === 'visibleToUids') &&
      idx.fields.some((f) => f.fieldPath === 'timestamp')
  );
  const hasAdminNotifIndex = indexes.indexes.some(
    (idx: { collectionGroup: string; fields: { fieldPath: string }[] }) =>
      idx.collectionGroup === 'adminNotifications' &&
      idx.fields.some((f) => f.fieldPath === 'createdAt')
  );
  assert.ok(hasCasesComposite, 'Missing composite index for cases');
  assert.ok(hasAuditComposite, 'Missing composite index for auditLogs');
  assert.ok(hasAdminNotifIndex, 'Missing composite index for adminNotifications');
});
