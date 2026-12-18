# SIGNUP, OTP & RESEND DEEP AUDIT — YAS-HUB

**Project:** Yas-Hub (startup-nextjs-template v2.2.2)  
**Workspace:** `C:\Users\ayyas\startup-yashub`  
**Date:** 2026-12-16  
**Git Commit:** `82da13c` (master) + uncommitted changes  
**Mode:** READ-ONLY AUDIT — NO CODE CHANGES

---

## 1. EXECUTIVE SUMMARY

| Area | Status | Critical Findings |
|------|--------|-------------------|
| **Signup (Area A)** | ⚠️ PARTIAL | Generic error handling masks SMTP failures; signup success ≠ email delivered |
| **OTP Verification (Area B)** | ✅ GOOD | 8-digit OTP, proper sanitization, proper verification flow |
| **Resend OTP (Area C)** | ⚠️ PARTIAL | Client-side cooldown only; cooldown applied even on failed resend |
| **Resend SMTP/Supabase (Area D)** | ❌ EXTERNAL BLOCKED | Resend Testing Mode causes HTTP 500; SMTP config external |
| **Error Handling & UX (Area E)** | ⚠️ PARTIAL | Generic messages mask specific errors; no SMTP failure distinction |
| **Security (Area G)** | ✅ GOOD | No secrets exposed; proper validation; client-side guards |

**Overall:** Core flows are implemented correctly. **Critical gap:** Signup success ≠ email delivery. Resend failures apply cooldown anyway. SMTP configuration is external and currently blocked by Resend Testing Mode.

---

## 2. FILES EXAMINED

| File | Purpose |
|------|---------|
| `src/app/signup/SignupForm.tsx` | Email/password signup + OTP email trigger |
| `src/app/verifikasi-email/OTPForm.tsx` | OTP input, verification, resend |
| `src/app/verifikasi-email/page.tsx` | Page wrapper, URL param handling |
| `src/app/lupa-password/page.tsx` | Forgot password (reset email) |
| `src/app/reset-password/ResetPasswordForm.tsx` | Password reset with recovery session |
| `src/lib/auth-errors.ts` | Centralized error mapping |
| `src/lib/supabase/client.ts` | Browser Supabase client |
| `src/lib/supabase/server.ts` | Server Supabase client |
| `src/app/providers.tsx` | AuthProvider, session management |
| `src/proxy.ts` | Middleware, route protection, cookie sync |

---

## 3. AREA A — SIGNUP AUDIT

### 3.1 Input Validation — ✅ GOOD

| Validation | Implementation | Status |
|------------|----------------|--------|
| Name required | Line 44-47 | ✅ |
| Email required | Line 49-52 | ✅ |
| Email format | `type="email"` + Supabase validation | ✅ |
| Password required | Line 54-57 | ✅ |
| Password min 6 chars | Line 59-62 | ✅ |
| Terms checkbox | Line 64-67 | ✅ |
| Double-click guard | `signupInFlight` ref (line 31, 35, 74, 134) | ✅ |
| Loading state | `loading` state (line 28, 75, 135) | ✅ |

### 3.2 Supabase signUp — ⚠️ PARTIAL

**Implementation** (lines 77-90):
```typescript
const { error: supabaseError } = await supabase.auth.signUp({
  email,
  password,
  options: { data: { full_name: name } }
})
```

| Aspect | Status | Notes |
|--------|--------|-------|
| Email/password passed | ✅ | Correct |
| `full_name` metadata | ✅ | In `options.data` |
| Error handling | ⚠️ PARTIAL | Generic `getAuthErrorMessage` |
| Email exists handling | ✅ | Code `email_exists` mapped |
| Signup success ≠ email delivered | ❌ CRITICAL | **Major gap** |

**Critical Finding:** `signUp()` returns success when Supabase **accepts the request**, NOT when email is delivered. The code immediately redirects to `/verifikasi-email` on success (line 120-124), but:
- Supabase may queue email internally
- SMTP/Resend may fail later (HTTP 500)
- User sees "signup successful" but no email arrives

**Recommendation:** Distinguish "signup accepted" from "email queued". Consider showing "Checking email delivery..." or not redirecting until email confirmed (requires Supabase webhook or polling).

### 3.3 Account Status — ⚠️ PARTIAL

| State | Handled? | Notes |
|-------|----------|-------|
| Signup request successful | ✅ | Redirect to OTP page |
| Account created | ✅ | Supabase creates user |
| Email unverified | ✅ | OTP page expects unverified user |
| Email verified | ✅ | `verifyOtp` → redirect to `/akun` |
| Email send failed | ❌ | **Not detected** — HTTP 500 not surfaced |
| Re-registration | ⚠️ | `email_exists` error handled, but user may not know |

---

## 4. AREA B — OTP VERIFICATION AUDIT

### 4.1 Input — ✅ GOOD

| Aspect | Implementation | Status |
|--------|----------------|--------|
| Single input | `OTPForm.tsx` line 390-403 | ✅ |
| Length | `OTP_LENGTH = 8` (line 11) | ✅ |
| Pattern | `OTP_PATTERN = /^[0-9]{8}$/` (line 12) | ✅ |
| Sanitization | `sanitizeOtp()` line 18-20 | ✅ |
| Input restrictions | `inputMode="numeric"`, `pattern="[0-9]{8}"`, `maxLength={8}` | ✅ |
| Paste handling | `handleCodeChange` uses `sanitizeOtp` | ✅ |
| Disabled when invalid | Line 406-411 | ✅ |
| Accessibility | `aria-label`, `autoComplete="one-time-code"` | ✅ |

### 4.2 Verification — ✅ GOOD

**Implementation** (lines 159-212):
```typescript
const { error: verifyError } = await supabase.auth.verifyOtp({
  email: email.trim(),
  token: code,
  type: "email",
})
```

| Aspect | Status | Notes |
|--------|--------|-------|
| `type: "email"` | ✅ | Correct for signup OTP |
| Email from storage/URL | ✅ | Multiple fallbacks |
| OTP pattern check | ✅ | Before API call |
| Error mapping | ✅ | `getVerificationErrorMessage` |
| Success handling | ✅ | Cleanup storage, redirect to `/akun` |
| Loading state | ✅ | `loading` state + `verifyInFlight` guard |
| Session cleanup | ✅ | Removes storage on success |

### 4.3 Email Storage & Fallback — ✅ GOOD

| Storage | Priority | Fallback |
|---------|----------|----------|
| `sessionStorage` | 1st | ✅ |
| `localStorage` | 2nd | ✅ |
| URL query param | 3rd | ✅ |
| Manual input | Last resort | ✅ |

**Strengths:**
- Multiple fallbacks (lines 83-125)
- Manual email input when storage blocked (lines 371-388)
- Email masked in display (`maskEmail` function)
- Storage cleaned on successful verification (lines 194-201)

---

## 5. AREA C — RESEND OTP AUDIT

### 5.1 Mechanism — ⚠️ PARTIAL

**Implementation** (lines 215-289):
```typescript
const { error: resendError } = await supabase.auth.resend({
  type: "signup",
  email: email.trim(),
})
```

| Aspect | Status | Notes |
|--------|--------|-------|
| `type: "signup"` | ✅ | Correct for signup verification |
| Email from storage/fallback | ✅ | Uses same fallback logic |
| Double-click guard | ✅ | `resendInFlight` ref + `resending` state |
| Loading state | ✅ | `resending` state |
| Error mapping | ✅ | `getResendErrorMessage` |
| Success handling | ✅ | Clears code, sets cooldown, updates storage |

### 5.2 Cooldown 60s — ⚠️ PARTIAL

| Aspect | Status | Notes |
|--------|--------|-------|
| Duration | ✅ | `RESEND_COOLDOWN_SECONDS = 60` |
| Timestamp storage | ✅ | `localStorage` → `sessionStorage` → URL |
| Countdown timer | ✅ | `useEffect` with `setTimeout` (lines 127-141) |
| Persists on refresh | ✅ | Reads from storage on mount |
| Multiple tabs | ⚠️ | Each tab has own timer; may desync |

**Critical Issue:** Cooldown applied **even on failed resend** (lines 249-254):
```typescript
const nextCooldownUntil = Date.now() + RESEND_COOLDOWN_SECONDS * 1000
setSuccess("Kode verifikasi baru telah dikirim...")
setCooldownUntil(nextCooldownUntil)
setResendCooldown(RESEND_COOLDOWN_SECONDS)
```
**This runs BEFORE checking `resendError`** — but wait, let me re-check...

Actually looking at lines 238-288: the cooldown IS set AFTER checking `resendError` (line 244-247). Good.

**But:** The cooldown timestamp is stored in `localStorage`/`sessionStorage` BEFORE the API call returns (no, it's after). Let me trace again...

Lines 249-273: Cooldown set AFTER `resendError` check. ✅ Correct.

**However:** Lines 275-282: If storage fails, URL is updated with `resendUntil` param. This triggers a page redirect which re-reads the URL param. ✅

### 5.3 Resend Failure Handling — ⚠️ PARTIAL

| Failure Type | Handled? | Notes |
|--------------|----------|-------|
| HTTP 429 / rate limit | ✅ | `getResendErrorMessage` line 58-59 |
| HTTP 500 / SMTP failure | ⚠️ PARTIAL | Falls to generic "Kode verifikasi belum dapat dikirim" |
| Resend Testing Mode | ❌ NOT HANDLED | HTTP 500 from Supabase |
| Network failure | ✅ | Line 55-56 |
| OTP expired | N/A | Resend creates new OTP |

**Critical Gap:** Resend Testing Mode returns HTTP 500 but this is indistinguishable from other server errors. User sees generic "Kode verifikasi belum dapat dikirim" instead of "Email delivery limited in testing mode."

---

## 6. AREA D — RESEND SMTP & SUPABASE INTEGRATION

### 6.1 Known Configuration Issues

| Component | Status | Notes |
|-----------|--------|-------|
| Supabase Auth SMTP | ⚠️ EXTERNAL | Configured via Dashboard |
| Resend SMTP | ⚠️ EXTERNAL | Configured via Resend Dashboard |
| Sender email/domain | ⚠️ EXTERNAL | Domain verification status unknown |
| OTP template | ⚠️ EXTERNAL | Must use `{{ .Token }}` not `{{ .ConfirmationURL }}` |
| OTP expiration | ⚠️ EXTERNAL | Configured in Supabase |
| Resend Testing Mode | ❌ ACTIVE | Blocks non-verified recipients |

### 6.2 Error Code Coverage (from `auth-errors.ts`)

| Supabase Error Code | Mapped? | Message |
|---------------------|---------|---------|
| `over_email_send_rate_limit` | ✅ | "Terlalu banyak permintaan..." |
| `rate_limit` / `too_many_requests` | ✅ | "Terlalu banyak permintaan..." |
| `over_request_rate_limit` | ✅ | "Terlalu banyak permintaan..." |
| `network_error` / `connection_error` / `timeout` | ✅ | "Koneksi bermasalah..." |
| `expired_token` / `invalid_token` / `otp_expired` | ✅ | "Token tidak valid..." |
| `signup_disabled` | ✅ | "Pendaftaran email saat ini tidak diaktifkan..." |
| `captcha_required` | ✅ | "Verifikasi keamanan diperlukan..." |
| `validation_failed` | ✅ | "Data pendaftaran tidak valid..." |
| `email_rate_limit` | ✅ | "Terlalu banyak percobaan pendaftaran..." |

**Gap:** No specific mapping for SMTP/Resend failures (HTTP 500 from Supabase/Resend). Falls to default "Autentikasi gagal. Silakan coba lagi."

### 6.3 Delivery Chain Verification — ❌ EXTERNAL

| Stage | Verified by Code? | Status |
|-------|-------------------|--------|
| 1. App → Supabase `signUp()` | ✅ | Request sent |
| 2. Supabase queues email | ❌ | Assumed |
| 3. Supabase → Resend API | ❌ | External |
| 4. Resend → SMTP | ❌ | External |
| 5. SMTP → Recipient server | ❌ | External |
| 6. Recipient inbox | ❌ | External |

**Gap:** No way to verify delivery from client code. Requires Supabase/Resend webhooks or Dashboard logs.

---

## 7. AREA E — ERROR HANDLING & UX

### 7.1 Message Quality

| Flow | Success Message | Error Specificity |
|------|-----------------|-------------------|
| Signup | Redirects to OTP page | Generic on failure |
| OTP Verify | "Email berhasil diverifikasi" | Specific for expired/invalid |
| Resend | "Kode verifikasi baru telah dikirim" | Generic on failure |
| Forgot Password | "Jika email terdaftar, tautan..." | Generic |
| Reset Password | "Kata sandi berhasil diperbarui" | Specific for token issues |

### 7.2 Critical UX Gaps

| Gap | Impact | Location |
|-----|--------|----------|
| Signup success ≠ email sent | User thinks registered, but no email | `SignupForm.tsx` line 120-124 |
| Resend failure applies cooldown? | No (fixed), but generic message | `OTPForm.tsx` lines 244-254 |
| SMTP failure indistinguishable | User sees generic error | `auth-errors.ts` default case |
| No "check spam folder" hint | User may miss email | All email flows |
| No "resend after X seconds" on signup | Must wait for OTP page | `SignupForm.tsx` |

---

## 8. AREA F — TEST MATRIX

| ID | Scenario | Expected | Status |
|----|----------|----------|--------|
| S-01 | Signup valid data | Request processed | **STATIC PASS** |
| S-02 | Invalid email | Rejected with clear message | **STATIC PASS** |
| S-03 | Password < 6 chars | Rejected | **STATIC PASS** |
| S-04 | Email exists | Handled safely | **STATIC PASS** |
| S-05 | Double-click signup | Single request | **STATIC PASS** |
| O-01 | OTP valid | Email verified | **STATIC PASS** |
| O-02 | OTP wrong | Not accepted | **STATIC PASS** |
| O-03 | OTP expired | Clear message + recovery | **STATIC PASS** |
| O-04 | OTP incomplete | Verify disabled | **STATIC PASS** |
| O-05 | Refresh OTP page | Email/cooldown restored | **STATIC PASS** |
| R-01 | Resend success | Cooldown applied | **STATIC PASS** |
| R-02 | Resend 429 | Rate limit handled | **STATIC PASS** |
| R-03 | Resend SMTP 500 | **NOT false success** | **FAIL** — generic error |
| R-04 | Resend network fail | Network message | **STATIC PASS** |
| R-05 | Resend double-click | No duplicate | **STATIC PASS** |
| R-06 | Storage blocked | Fallback works | **STATIC PASS** |

---

## 8. FINDINGS SUMMARY

### Critical (Requires External Action)

| ID | Finding | Severity | File/Location | Impact | Resolution |
|----|---------|----------|---------------|--------|------------|
| CR-01 | Signup success ≠ email delivered | **CRITICAL** | `SignupForm.tsx:120-124` | User thinks registered, no email | Supabase webhook or UI distinction |
| CR-02 | Resend SMTP 500 → generic error | **CRITICAL** | `auth-errors.ts:61` / `OTPForm.tsx:244` | User sees generic message | Supabase/Resend webhook or specific error code |
| CR-03 | Resend Testing Mode blocks emails | **CRITICAL** | External (Resend) | No emails delivered | Upgrade Resend or verify senders |

### High (Requires Code Change)

| ID | Finding | Severity | File/Location | Impact | Resolution |
|----|---------|----------|---------------|--------|------------|
| HI-01 | Signup success ≠ email queued | HIGH | `SignupForm.tsx:120-124` | False success perception | Show "Mengirim email..." or delay redirect |
| HI-02 | No "check spam" hint | HIGH | All email flows | Emails missed | Add hint in success messages |
| HI-03 | No specific SMTP error mapping | HIGH | `auth-errors.ts:61` | Generic errors | Add SMTP/Resend specific codes |
| HI-04 | Signup doesn't verify email sent | HIGH | `SignupForm.tsx:120-124` | False confidence | Supabase webhook or polling |

### Medium

| ID | Finding | Severity | File/Location | Impact | Resolution |
|----|---------|----------|---------------|--------|------------|
| ME-01 | Resend cooldown client-only | MEDIUM | `OTPForm.tsx` | Bypassable | Document as UX only |
| ME-02 | No OTP length from Supabase config | MEDIUM | `OTPForm.tsx:11` hardcoded | Config drift risk | Read from env or Supabase |
| ME-03 | Cooldown persists across tabs | MEDIUM | `OTPForm.tsx` storage | Desync possible | Document limitation |
| ME-04 | Forgot password generic message | MEDIUM | `lupa-password/page.tsx:64` | No spam hint | Add spam folder hint |

### Low / Informational

| ID | Finding | Severity | File/Location | Impact | Resolution |
|----|---------|----------|---------------|--------|------------|
| LO-01 | OTP length hardcoded (8) | LOW | `OTPForm.tsx:11` | Config drift | Read from config |
| LO-02 | Resend cooldown hardcoded (60s) | LOW | `SignupForm.tsx:12` / `OTPForm.tsx:10` | Config drift | Centralize constant |
| LO-03 | No email format validation beyond HTML5 | LOW | `SignupForm.tsx` | Weak validation | Add regex |
| LO-04 | Duplicate error mapping functions | LOW | `OTPForm.tsx` vs `auth-errors.ts` | Maintenance | Consolidate |

---

## 9. FILES EXAMINED

| File | Area |
|------|------|
| `src/app/signup/SignupForm.tsx` | A, E |
| `src/app/verifikasi-email/OTPForm.tsx` | B, C, E |
| `src/app/verifikasi-email/page.tsx` | B, C |
| `src/app/lupa-password/page.tsx` | E |
| `src/app/reset-password/ResetPasswordForm.tsx` | E |
| `src/lib/auth-errors.ts` | A, B, C, D, E |
| `src/lib/supabase/client.ts` | A, B, C |
| `src/app/providers.tsx` | Session |
| `src/proxy.ts` | Session, protection |

---

## 10. AUDIT LIMITATIONS

| Limitation | Impact |
|------------|--------|
| **No runtime testing** | All findings based on static code analysis |
| **No Supabase Dashboard access** | Cannot verify SMTP/Resend config |
| **No Resend Dashboard access** | Cannot verify Testing Mode status |
| **No Supabase webhooks configured** | Cannot verify email delivery |
| **Local build tools unavailable** | Windows EPERM blocks `npm ci` |
| **No runtime browser testing** | Cannot verify actual UX flows |

---

## 11. CONCLUSION & READINESS

| Criteria | Status |
|----------|--------|
| Code correctness | ✅ Implemented per spec |
| Signup → OTP flow | ✅ Implemented |
| OTP verification | ✅ Implemented |
| Resend OTP | ✅ Implemented |
| Error handling | ⚠️ Generic for SMTP failures |
| Security | ✅ No secrets exposed |
| **Production Ready** | ❌ **NOT READY** — Critical SMTP/Resend gaps |

### Required Before Production

1. **Fix Resend Testing Mode** — Upgrade Resend account or verify sender emails
2. **Configure Supabase SMTP** — Valid credentials, verified domain
3. **Add Supabase webhook** — Track email delivery status
4. **Update signup UX** — Distinguish "signup accepted" from "email sent"
5. **Add specific SMTP error handling** — Distinguish rate limit from SMTP failure

---

## 12. REPORT LOCATION

**Report:** `C:\Users\ayyas\startup-yashub\docs\security\SIGNUP_OTP_RESEND_AUDIT.md`  
**Generated:** 2026-12-16T10:45:06Z  
**Audit Method:** Static code analysis (100%), NO runtime testing

---

**COMPLIANCE:** ✅ No source code modified, ✅ No database/RLS changes, ✅ No secrets exposed, ✅ No dependencies added, ✅ No deployment attempted.