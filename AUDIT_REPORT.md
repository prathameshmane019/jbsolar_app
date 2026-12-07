# JB Solar Agent - Step 1 Audit

**Audit date:** 2026-12-05

**Scope:** Current working-tree implementation. The repository is already modified and contains uncommitted UI/workflow changes; this report documents the code as it exists now, not an assumed clean baseline.

## 1. File structure

```text
jbsolar_app/
|-- app.json
|-- eas.json
|-- package.json
|-- pnpm-lock.yaml
|-- README.md
|-- DESIGN_GUIDE.md
|-- api_doc.json
|-- public/
|   `-- brand icons and logo assets
|-- plugins/
|   |-- with-local-api-http.js
|   `-- with-phonepe-pg.js
`-- src/
    |-- app/
    |   |-- _layout.tsx
    |   |-- index.tsx
    |   |-- login.tsx
    |   |-- workflow.tsx
    |   |-- update.tsx
    |   |-- (tabs)/
    |   |   |-- _layout.tsx
    |   |   |-- dashboard.tsx
    |   |   |-- policies.tsx
    |   |   |-- profile.tsx
    |   |   `-- farmers/
    |   |       |-- index.tsx
    |   |       `-- [id].tsx
    |   `-- policy/
    |       `-- [id].tsx
    |-- components/
    |   |-- feedback-provider.tsx
    |   |-- form-field.tsx
    |   |-- signature-canvas.tsx
    |   |-- themed-text.tsx
    |   |-- themed-view.tsx
    |   `-- ui/
    |       |-- index.ts
    |       |-- primitives.tsx
    |       |-- inputs.tsx
    |       `-- icons.tsx
    |-- constants/theme.ts
    |-- features/workflow/
    |   |-- WorkflowScreen.tsx
    |   |-- useWorkflow.ts
    |   |-- helpers.ts
    |   |-- workflow.styles.ts
    |   |-- components/
    |   `-- steps/
    |       |-- FarmerStep.tsx
    |       |-- SystemStep.tsx
    |       |-- EvidenceStep.tsx
    |       |-- PaymentStep.tsx
    |       `-- CompleteStep.tsx
    |   `-- components/
    |       |-- shared.tsx
    |       `-- WorkflowOverview.tsx
    |-- lib/
    |   |-- api.ts
    |   |-- files.ts
    |   |-- invoice-pdf.ts
    |   `-- phonepe.ts
    |-- store/auth-store.ts
    |-- theme/index.ts
    `-- types/index.ts
```

## 2. Screens and navigation

| Route | Screen | Main functions | Reachable role |
|---|---|---|---|
| `/` | Root redirect | Restores secure session, redirects to login or dashboard | Unauthenticated and `VENDOR_AGENT` |
| `/login` | Login | Mobile/password login, role validation, session creation | Unauthenticated |
| `/(tabs)/dashboard` | Dashboard | Profile summary, start policy, pending policy continuation, recent policy list | `VENDOR_AGENT` |
| `/(tabs)/farmers/index` | Farmers | Registered-farmer list, debounced local search, policy-count summary, refresh | `VENDOR_AGENT` |
| `/(tabs)/farmers/[id]` | Farmer details | Farmer identity/location/Aadhaar mask, policies for farmer | `VENDOR_AGENT` |
| `/(tabs)/policies` | Policies | Search, All/Active/Pending filters, policy list, refresh | `VENDOR_AGENT` |
| `/policy/[id]` | Policy detail | Policy/farmer/system details, status, pending continuation, invoice share/download | `VENDOR_AGENT` |
| `/workflow` | Policy workflow | Farmer search/registration, pump/plan, evidence, PhonePe, completion | `VENDOR_AGENT` |
| `/(tabs)/profile` | Profile | Agent/vendor details, app updates, logout confirmation | `VENDOR_AGENT` |
| `/update` | App updates | EAS update check/download/restart | `VENDOR_AGENT` |

Navigation is Expo Router Stack plus bottom Tabs. Tabs are Home, Farmers, Policies and Profile. Policy details and the workflow are Stack routes outside the tab bar. Hidden tab route `farmers/[id]` is still reached from the Farmers tab.

Authentication is enforced at the root layout. It redirects unauthenticated users to `/login`, authenticated users away from `/login` to `/dashboard`, and rejects every role except `VENDOR_AGENT` at login. No separate role-based route tree exists beyond this single-role guard.

## 3. App flows

### Login and session

1. Agent enters mobile and password.
2. Login uses `POST /auth/agent/login`.
3. The app accepts only `VENDOR_AGENT`.
4. It stores the complete login response, including bearer token, in Expo SecureStore under key `jbsolar_session`.
5. Web does not use SecureStore and keeps the session only in memory.
6. API interceptor adds `Authorization: Bearer <token>`.
7. A `401` response logs out the authenticated session.
8. Logout removes the SecureStore value and clears React Query cache.

### Dashboard

- Loads agent profile and policies.
- Shows one pending policy under “Needs attention”.
- Shows up to three recent policies.
- Primary task is “Start new policy”.
- Pending policy items open the workflow with `policyId`.

### Registered-farmer list and search

- First loads agent profile to obtain agent ID.
- Loads farmers through paginated `GET /farmers?createdByAgentId=<agentId>`.
- Loads policies to calculate policy counts.
- Search is 300 ms debounced and performed locally over name, customer code, mobile, village, taluka and district.
- Scroll/list presentation uses `FlatList`.
- Rows show name, customer code/mobile, status and policy count.
- Refresh refetches profile, farmers and policies.

No local scroll-position or search-state persistence was found after leaving the screen.

### Farmer registration workflow

1. Search for the farmer using an exact 12-digit Aadhaar query.
2. Matching API records are shown with continue actions.
3. Selecting a match sends the app to Pump and Plan.
4. If no match is found, Aadhaar is prefilled and the app shows required registration fields.
5. `createFarmer` creates the record; success opens Pump and Plan.

Fields and current validation:

- Aadhaar: exactly 12 numeric digits.
- Mobile: UI limits input to 10 digits; registration currently allows at least 10 digits after stripping non-digits.
- Full name: more than one trimmed character.
- Address, district, taluka and village: non-empty.
- The UI does not show separate blur-time inline validation for all fields.
- There is no Pincode lookup, PAN field or IFSC field.
- Duplicate detection exists by Aadhaar search, not by a final-save mobile/Aadhaar duplicate endpoint.

### Policy creation

1. Search/select farmer.
2. Enter pump power and motor head.
3. Load active plans.
4. Create policy or update an existing pending policy.
5. Continue to evidence.

Plan and policy API calls are unchanged. System uses `pumpPowerHp`, `motorHeadMeters`, plan ID, start date, agent ID and vendor ID.

### Evidence

- Requires a customer signature and pump-set photo.
- Signature is converted to SVG and uploaded for `CUSTOMER_SIGNATURE`.
- Camera photo is resized/compressed and uploaded for `PUMP_SET_IMAGE`.
- Upload URL is obtained through the backend, image bytes go directly to signed storage, then upload completion is confirmed.
- Retrying failed uploads is supported.
- Evidence state is held in React memory; unsaved uploads are not drafted to AsyncStorage.

### Payment

- Agent-device PhonePe flow.
- Creates a backend PhonePe order.
- Initializes the SDK and starts checkout.
- Backend payment status is queried by payment ID.
- Pending status polls every 15 seconds and also refreshes on reconnect/window focus.
- Success moves to completion.
- Failed allows a new order.
- Refunded is a warning.
- SDK result text is not the final authority; backend status is used.

### Completion and invoices

- On confirmed success, retrieves policy and invoice.
- Generates a PDF locally from invoice/policy metadata.
- Supports share and save/download.
- Saves to a selected folder on Android, or uses sharing behavior as implemented.
- Policy detail also offers the same PDF actions for an existing active invoice.

## 4. UI inventory

### Shared components

- `Button`: primary, secondary, text, destructive; loading and disabled states.
- `TextField`: label, helper, error, prefix/suffix, sensitive reveal, trailing control.
- `Select`, `DatePicker`, `DocumentUpload`.
- `Card`: default, subtle, selected, warning.
- `ListItem`, `StatusPill`, `Screen`, `Header`, `SearchBar`, `FilterChips`.
- `EmptyState`, `Skeleton`, `Divider`, `Sheet`, `Dialog`, `Toast`, `Banner`, `Stepper`.
- `Field` legacy wrapper and signature canvas are separate from the UI library.

### Design tokens currently used

- Primary/dark/tint green, primary text and dark-green headings.
- Neutral scale and light surfaces.
- Semantic success, warning, error and info foreground/tint pairs.
- Status tones for active, pending, neutral and failed.
- Platform system font.
- Typography sizes observed: 12, 14, 16, 20 and 24.
- Font weights observed: 400, 500 and 600.
- Spacing tokens: 4, 8, 12, 16, 24 and 32.
- Radii: 8 and 12.
- Elevation: one subtle value.
- Light mode only.

### Duplicated/inconsistent UI

- Several screens still use Gluestack legacy components and screen-local styles:
  - Login, dashboard and workflow use shared UI.
  - Policy detail and app update use Gluestack plus custom styles.
  - Shared workflow styles duplicate UI spacing, color and typography decisions.
- Policy detail is a mixed implementation of custom React Native styles and Gluestack components.
- `AppColors` and `theme.colors` overlap in `constants/theme.ts` and `src/theme/index.ts`.
- Font sizes and spacing outside the theme exist in workflow and policy-detail style sheets.
- Radii include 8/12 plus screen-specific values.
- Farmer and policy rows use shared `ListItem`; policy detail cards do not.
- `Select`, `DatePicker`, `DocumentUpload` exist but are not the only form primitives in use.
- Legacy `Field`, themed text/view and Gluestack primitives remain and should be audited before migration.

## 5. Loading, empty, error and offline states

| Area | Loading | Empty | Error | Offline |
|---|---|---|---|---|
| Login | Button loading | N/A | Inline Banner | No explicit offline banner |
| Dashboard | Skeleton | Recent-policies empty state | Profile/policies retry states | None |
| Farmers | FlatList skeleton rows/empty component | No registered farmers; no search matches | Retry empty state and refresh warning banner | No explicit banner |
| Farmer detail | Card skeleton | Farmer not found; no policies | Retry | None |
| Policies | Skeleton | No policies/no matches | Retry | None |
| Policy detail | Activity indicator/card | No explicit no-invoice handling | Retry | None |
| Workflow | Step/loading skeleton | No active plans | Step and mutation retry/error | None |
| Payment | Mutation/button loading | N/A | Inline banners/mutation errors | None |
| Profile | Skeleton/card | N/A | Retry | None |
| Update | Native status/activity indicator | N/A | Inline status/error card | No explicit network state |

Refresh-to-refresh behavior exists on dashboard, farmers, farmer detail, policies and profile, but not as a consistent shared component.

No offline connectivity banner, offline draft queue, sync status, cached-list fallback or pending-payment reconciliation is implemented.

## 6. Feedback and error handling

`useFeedback()` provides a global toast context. Existing feedback:

- Toast for logout failure, policy loading gaps, invoice save/share success/failure and evidence/ad hoc errors.
- Inline `Banner` for login errors, farmer search, evidence, payment status and warning states.
- `Dialog` for logout confirmation.
- Full-screen-style result section for workflow completion.
- Inline text and custom `ErrorMessage` / `MutationError` components.
- No `Alert.alert` usages found.

API feedback:

- Network, timeout, 401, 403, 404, 409, 422 and 500/502/503/504 have mapped plain-English copy in `getApiErrorMessage`.
- Technical console logging remains in API/upload/PDF/logout paths.
- 401 clears the SecureStore session.
- 422 copy is generic and does not currently map backend field-level details.

## 7. Unnecessary UI / task mapping

No final visual verdict can be made until Step 2, but the current audit found likely simplification targets:

- Dashboard “recent policies” and “needs attention” are task-related.
- The profile app-updates list item is valid settings task, though the update screen is a separate route.
- Policy status banners are task/state context, not decorative.
- Policy detail contains rich section cards and status UI that may be useful, but several can be converted from cards to plain sections.
- Workflow has a branded header and close control for a full-screen task; the logo is task branding, not a marketing banner.
- Dashboard/section headings and policy/agent stats are sparse and mostly task-focused.
- Search count text and policy summaries are useful task context.
- Development-only technical update copy should remain out of production UI or be condensed.

## 8. Forms and data-entry risk

| Field | Current behavior | Risk |
|---|---|---|
| Login mobile | Required, only non-empty | No 10-digit validation before API |
| Password | Required, only non-empty | No lockout copy; backend controls lockout |
| Aadhaar | Exactly 12 digits in workflow UI | Sensitive value reveal mask exists; no Aadhaar format or backend duplicate error mapping in field UI |
| Mobile | 10-digit input, at least 10 digits accepted | Allows 11? UI slices to 10; strips characters |
| Name/address/location | Trimmed, non-empty for registration | No blur-level inline validation or field max-length |
| Pump power/head | Positive finite number, preset chips | No upper-bound validation |
| Plan | Active plans; requires selection | Missing selected-plan copy is visible |
| Signature | Drawing required | Signature upload status; no separate typed consent |
| Pump photo | Camera capture required | Camera permission and retry copy |
| Invoice/PDF | Download/share requires policy/invoice | State is disabled while action is pending |

Sensitive Aadhaar is masked in farmer detail and the TextField supports reveal. Aadhaar and bank data do not appear in this code’s farmer model besides Aadhaar. Tokens are in SecureStore on native builds. Web intentionally stores session only in memory.

## 9. Preserved feature contracts

### Policy listing

**Current data source**

- `GET /policies`, paginated 50 records per page, all pages fetched into one array.
- Search is local on farmer name, policy number and plan name.
- Filter is local All/Active/Pending.
- Row fields: policy number, farmer name, plan name, status and total amount.
- Row opens `/policy/[id]`.

**Acceptance checklist**

- [ ] All policy pages remain fetched and visible.
- [ ] All/Active/Pending filters retain the same matching behavior.
- [ ] Search text remains debounced about 300 ms.
- [ ] Search matches only farmer name, policy number and plan name.
- [ ] Policy number, farmer/plan, status and amount remain on the row.
- [ ] Pull-to-refresh refetches data.
- [ ] Tapping a row opens the same policy-detail route.

### Farmer search

**Current data source and fields**

- Registered-farmer list uses `GET /farmers?createdByAgentId=<agentId>`.
- Local search is 300 ms debounced.
- Supported fields: full name, customer code, mobile, village, taluka and district.
- Registered list also fetches policies for counts.

**Acceptance checklist**

- [ ] Search remains 300 ms debounced.
- [ ] Matches remain case-insensitive substring matches.
- [ ] Search fields remain unchanged.
- [ ] Clear search returns all records.
- [ ] No-results copy identifies the search and offers clear action.
- [ ] A row opens `/farmers/[id]`.

### Registered farmers list

**Current data source and fields**

- Agent profile supplies `agentId`.
- Paginated API fetch supplies farmers created by that agent.
- Rows show full name, customer code, mobile and optional policy count.
- Pull-to-refresh refetches profile/farmers/policies.

**Acceptance checklist**

- [ ] Same agent-only API filter remains.
- [ ] Pagination remains complete.
- [ ] Names, customer code/mobile and policy count remain unchanged.
- [ ] Search text and list behavior remain identical.
- [ ] Tapping a row opens the same detail route.

### Resume registration / pending policy

**What exists today**

- The app does not store a general “last completed registration step” field or a local draft.
- A pending policy can be resumed by passing `policyId` to `/workflow`.
- `resumePolicyQuery` fetches `GET /policies/{id}`.
- `getResumeStep` determines the step:
  1. Active policy: Complete.
  2. Missing pump HP or motor head: Pump and Plan.
  3. Both signature and pump-set file purposes uploaded: Payment.
  4. Otherwise: Evidence.
- Policy data pre-populates pump/head values.
- Pending policies for the selected farmer are also listed in the Pump and Plan step.
- Evidence files are fetched and rehydrated into evidence state.

**Acceptance checklist**

- [ ] Opening `/workflow?policyId=<id>` loads the policy before rendering the step.
- [ ] Active policy opens Complete.
- [ ] Missing pump/head opens Pump and Plan.
- [ ] Both evidence files open Payment.
- [ ] One or fewer evidence files open Evidence.
- [ ] Pump/head values are prefilled for existing policies.
- [ ] Existing uploaded evidence is prefilled; failed or missing evidence can be retried.
- [ ] Back navigation does not discard entered React state during the session.
- [ ] Pending policy remains in status PENDING until backend-confirmed payment.
- [ ] Existing policy update and create API calls remain unchanged.

**Contract gap**

Farmer registration itself has no incomplete-farmer backend status or persisted `last completed step`. App closure while entering an unsaved farmer step loses current React state. This is a preservation gap: it is not safe to claim general resume registration works today. Changing to a real draft mechanism requires explicit approval.

## 10. Prioritized findings

1. **Resume registration gap:** no incomplete-farmer record, progress field or local unsaved draft exists.
2. **Payment reconciliation gap:** no offline banner, app-killed pending-order reconciliation or pending-payments list.
3. **Offline and sync gap:** no connectivity state, safe-action queue or sync status.
4. **UI/library inconsistency:** Gluestack, custom UI primitives and screen-local styles coexist.
5. **Hardcoded UI and copy:** screen-level hex/value duplication and hardcoded English copy remain.
6. **Validation gap:** login/mobile/aadhaar/blurs, field length, Pincode, PAN, IFSC and field-level 422 details are incomplete or absent.
7. **Error catalog gap:** central feedback catalog and centralized session expiration UI are incomplete.
8. **Payment environment gap:** SDK environment comes from an app environment variable rather than an order-response field; backend alignment is documented but not enforced in response.
9. **Desktop-only legacy components:** legacy themed/form components and duplicate theme constants remain.
10. **Cache/scroll gap:** farmers/policy list search and scroll state may reset when navigating back.

## 11. Proposed behavior changes - none approved

The following items are proposals only. They require approval before implementation because they may alter behavior or add storage/API contracts:

- Add incomplete-farmer status/progress storage and local unsaved drafts.
- Add app-launch pending-payment reconciliation and a pending-payments list.
- Add offline banner, sync queue and per-record sync status.
- Centralize feedback and 401/403/404/409/422/500 handling.
- Add Pincode lookup, PAN/IFSC validation or masking if required by the backend.
- Add mobile exact-10-digit login validation and lockout copy.
- Centralize environment configuration and consume backend-returned PhonePe environment if the API provides it.
- Add scroll/search restoration to lists.
- Preserve search text and scroll position when returning from details.

No business logic, API contract, route, storage key or payment behavior is changed by this audit.
