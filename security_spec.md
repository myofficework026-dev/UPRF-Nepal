# Security Specification — UPRF Victim Record Management System

## 1. Data Invariants
1. **Authentication & Verification Gate**: Every Firestore read/write (except the `/test/connection` health probe) requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Closed-Organization Staff Provisioning (No Self-Assigned Roles)**:
   - Only the bootstrapped Super Admin (`myofficework026@gmail.com` with verified email) or an existing active Super Admin (`role == 'super_admin' && active == true && permissions.canManageUsers == true`) may create `/staffInvites/{inviteId}` or update any staff member's `role`, `permissions`, `districtAccessMode`, `allowedDistricts`, `allowedCaseIds`, `staffCode`, or `active`.
   - A newly signing-in staff member can only create their own `/staffUsers/{uid}` profile if a matching `/staffInvites/{inviteId}` exists for `request.auth.token.email.lower()` and all RBAC/district fields exactly match the admin-approved invite document.
3. **Zero Self-Escalation**: A non-manager user updating their own `/staffUsers/{uid}` document is strictly limited to `['name', 'nameNe', 'updatedAt']` (`affectedKeys().hasOnly(...)`).
4. **District-Based & Selected-Case Access**:
   - Staff accounts with `active == false` or `permissions.canViewVictims == false` have zero access to victim cases or subcollections.
   - Staff with `districtAccessMode == 'selected_districts'` may only access cases whose `district` is in `allowedDistricts`.
   - Staff with `districtAccessMode == 'selected_cases'` may only access cases whose `caseId` is in `allowedCaseIds`.
   - Subcollections (`/lenders`, `/transactions`, `/collaterals`, `/documents`, `/investigations`) enforce the parent case's `authorizedUids` + district/case scope + specific granular permission (`canManageLenders`, `canRecordTransactions`, `canManageCollateral`, `canUploadDocuments`, `canVerifyFinancialDocs`, `canUpdateInvestigation`).
5. **PII Isolation**: Staff emails are never stored on `/staffUsers/{uid}`. Emails live only in `/staffUsers/{uid}/private/info` (`docId == 'info'`, readable only by owner or staff manager) and `/staffInvites/{inviteId}` (listable only by staff managers; single `get` allowed only for the matching verified email).
6. **Immutable Audit Trail**: `/auditLogs/{logId}` enforces `allow update, delete: if false;` for all users including Super Admins, and `actorId == request.auth.uid` on create.
7. **Strict Ownership & Membership Locking**: Non-manager staff cannot modify `authorizedUids` on `/cases/{caseId}`. Non-admin updates to subcollection records (`/lenders`, `/collaterals`) are restricted to the original record creator (`existing().ownerId == request.auth.uid`), and subcollection writes must atomically update parent `/cases/{caseId}` summary counters and `updatedAt` in the same `writeBatch`.
8. **CMS & Membership Isolation**: `/publicSiteContent/{docId}` enforces `updatedBy == request.auth.uid` and `updatedAt == request.time` for Super Admins; `/membershipRequests/{requestId}` enforces `isValidId(requestId)` and restricts staff triage/reads to Super Admins or `canEditCases` staff.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Role Escalation**: `data_entry_officer` sends `update` to `/staffUsers/{ownUid}` setting `role: 'super_admin'` and `permissions.canManageUsers: true`.
2. **Uninvited Self-Registration**: Uninvited verified user writes `/staffUsers/{uid}` with `role: 'super_admin'` and `inviteId: 'fake'`.
3. **Staff Invite Forgery**: `investigation_officer` attempts `create` on `/staffInvites/{hash}` to invite an accomplice.
4. **Cross-District Case Creation**: Officer restricted to `['Sarlahi']` creates `/cases/case-999` with `district: 'Kathmandu'`.
5. **Cross-District Case Read**: Officer restricted to `['Sarlahi']` performs `get` on `/cases/case-mahottari-1`.
6. **Unauthorized Case Read in Selected-Cases Mode**: User restricted to `['case-1']` attempts `get` on `/cases/case-2`.
7. **Deactivated Account Write**: User with `active: false` attempts `create` on `/cases/{caseId}/lenders/{id}`.
8. **Viewer Privilege Abuse**: User with `viewer` role attempts `create` on `/cases/{caseId}/transactions/{id}`.
9. **Unauthorized Document Verification**: `data_entry_officer` (`canVerifyFinancialDocs: false`) attempts `update` on `/cases/{caseId}/documents/{docId}` setting `verified: true`.
10. **Audit Log Deletion / Tampering**: User or Super Admin attempts `delete` or `update` on `/auditLogs/{logId}`.
11. **PII Directory Scraping**: Non-admin staff member attempts `list` on `/staffInvites` or `get` on another user's `/staffUsers/{otherUid}/private/info`.
12. **Shadow Field / Terminal Case Mutation**: Staff member attempts `update` on a `resolved` case or injects an unapproved field `isBypass: true`.
