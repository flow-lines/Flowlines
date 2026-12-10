# Security Specification — FLOW LINES Firestore Rules

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unmatching path is rejected (`allow read, write: if false;`).
2. **Verified Identity**: Write access and PII access strictly require `request.auth != null && request.auth.token.email_verified == true`.
3. **Privilege Hierarchy**:
   - **Super Admin**: Bootstrapped email `flowlines.pro@gmail.com` (verified) or registered in `/admins/{uid}`. Can manage `/admins`, `/staff`, `/siteConfig`, and full operations.
   - **Authorized Staff**: Listed in `/staff/{request.auth.token.email}` with `isActive == true`. Can manage `requests`, `suppliers`, `customers`, `quotations`, `invoices`, `contactMessages`, and `testimonials`. Cannot escalate themselves into `/admins` or modify `/staff`.
4. **PII Isolation**: Collections containing client emails/phones (`requests`, `customers`, `suppliers`, `quotations`, `invoices`, `contactMessages`) NEVER allow unauthenticated or non-staff `get`/`list`.
5. **Public CMS Access**: `/siteConfig/{docId}` supports public `get` ONLY for `'homeModules'`, `'settings'`, `'cmsContent'` (never `list` or `write`), and `/testimonials/{testId}` enforces `resource.data.status == 'approved'` inside `allow list`.
6. **Parent Gate & Temporal Integrity**: `/requests/{requestId}/activity/{actId}` checks `exists(/databases/$(database)/documents/requests/$(requestId))`, and server timestamps (`request.time`) are validated on creation/updates alongside strict string `.size()` bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/requests/req-01` -> DENIED (PII isolation).
2. Unauthenticated list on `/customers` -> DENIED.
3. Unverified Google token (`email_verified: false`) claiming `flowlines.pro@gmail.com` -> DENIED (spoofing guard).
4. Authenticated random user trying `setDoc(/admins/{uid}, { role: 'admin' })` -> DENIED (privilege escalation block).
5. Authenticated staff user trying to delete `/staff/admin@flowlines.pro` -> DENIED (only `isAdmin()` manages staff).
6. Authenticated user writing ghost field `isHacked: true` on `/siteConfig/homeModules` -> DENIED (`keys().hasOnly(...)`).
7. Overlong ID (`> 128` chars or special chars `../../etc`) -> DENIED (`isValidId`).
8. Unauthenticated write to `/siteConfig/settings` -> DENIED.
9. Authenticated user querying `testimonials` where `status == 'pending'` -> DENIED (`resource.data.status == 'approved'`).
10. Activity record written for non-existent parent requisition -> DENIED (`exists(...)` Master Gate).
11. Client-forged timestamp (`updatedAt: "2099-01-01"`) violating `request.time` -> DENIED.
12. Terminal quotation status overwrite (`Approved -> Draft`) by non-admin -> DENIED.
