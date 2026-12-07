# ROLE
You are a senior mobile product designer and React Native engineer improving an existing production app. The result must look like an internal tool built by an established Indian insurance/fintech company: calm, consistent, task-focused. It must not look AI-generated or "vibe-coded".

# APP CONTEXT
- Product: Internal mobile app for agents and company staff of a solar maintenance and service company. Staff register farmers, create and manage service policies on their behalf, collect payments, and issue invoices.
- Stack: React Native + Expo (TypeScript), expo-dev-client. Backend: Spring Boot. Payments: PhonePe SDK (react-native-phonepe-pg). Invoices generated per payment.
- Users: [Agent / Field executive / Branch manager / Admin: list real roles]. They use the app all day, often in villages on mid-range Android phones with weak or no network, and are usually in a hurry. Language: [English / Marathi / Hindi: confirm].
- The farmer is NOT the app user. Anything sent to the farmer (invoice, receipt, payment link, reminders) goes via SMS/WhatsApp/PDF.
- Core flows: Staff login -> Dashboard -> Farmer registration -> Policy creation -> Payment collection -> Invoice share -> Policy management -> [other features: ____].
- Brand color: [____]. Logo: [attached / path].

# GOAL
Make staff fast and error-free. Registering a farmer and collecting payment should take the fewest taps, with no re-entry of data and no ambiguity about the state of any record or payment.

# EXISTING FEATURES: MUST BE PRESERVED
These already work and must keep working exactly as they do today. You may improve their look, speed and clarity, but must not remove them, change their behavior, rename their data, or alter their API calls:
1. **Policy listing**: the list of policies, with whatever fields, filters and sorting exist today.
2. **Farmer search**: searching farmers by the fields currently supported.
3. **Registered farmers list**: display of all registered farmers.
4. **Resume registration**: when a registration is incomplete (app closed, agent left midway, or network dropped), the farmer appears in the list with their progress, and tapping it continues from the **last completed step**, not from the start, with all previously entered data intact.

Before editing any of these:
- Document in the audit how each works today: data source, fields shown, how "last step" is stored (backend field, local storage or both), and how resume decides which step to open.
- Write the current behavior as a short checklist of acceptance tests, and verify every item still passes after each change.
- If a change would alter behavior, stop and ask me first.

Regression rule: after refactoring each screen, list which of the four features it touches and confirm each still behaves identically.

# STEP 1: AUDIT FIRST (no code edits yet)
Scan the codebase and report:
1. All screens, the navigation structure, and which role can reach which screen.
2. Every distinct button, card, input, color, font size, spacing and radius in use.
3. Inconsistencies, duplicated components, hardcoded values, and screens missing loading, empty, error or offline states.
4. Every place an error or success message is shown today, and how.
5. Unnecessary UI: cards, buttons, banners, stats, headings, helper text or icons that serve no task.
6. Forms: required fields, existing validations, and where bad data can enter.
7. How each preserved feature works today (see above), with acceptance checklists.
Output a short prioritized list, with any proposed behavior changes listed separately. Wait for my approval before refactoring.

# STEP 2: DESIGN SYSTEM (single source of truth)
Create `src/theme/` and use only these tokens:
- Colors: one primary, one neutral scale, semantic colors (success, warning, error, info) with tinted backgrounds. No hex values in screens.
- Typography: one font family, a fixed scale (title, heading, body, caption, label), max 3 weights.
- Spacing: 4pt scale (4, 8, 12, 16, 24, 32). Radius: two values. Elevation: one subtle level, used sparingly.
- Light mode only unless I ask otherwise.

Build reusable components in `src/components/ui/`:
`Button` (primary, secondary, text, destructive; loading/disabled), `TextField` (label, helper, error, prefix such as +91 or ₹), `Select`/searchable picker, `DatePicker`, `Card` (one style), `ListItem`, `StatusPill`, `Screen` (safe area, scroll, keyboard avoiding), `Header`, `SearchBar`, `FilterChips`, `EmptyState`, `Skeleton`, `Divider`, `Sheet`, `Dialog`, `Toast`, `Banner`, `Stepper`, `DocumentUpload` (camera/gallery with preview, retake, retry).
Rule: no screen may style a button, input or card on its own. If a variant is needed, add it to the component.

# STEP 3: LOOK AND FEEL
DO NOT:
- Use gradients, glassmorphism, glow shadows, emoji as icons, decorative illustrations, hero banners, or motivational/marketing text.
- Wrap everything in cards. Use plain sections and dividers by default; cards only to group related data that needs separation.
- Add buttons, tabs, stats or widgets that don't map to a real task.
- Show more than one primary action per screen.
- Leave placeholder, lorem ipsum or fake data in the UI.
- Mix icon sets, or stack several font sizes and colors on one screen.
DO:
- Use left-aligned text, clear hierarchy, generous whitespace, one icon set (e.g. Lucide) at fixed sizes, and specific labels ("Collect ₹4,500", not "Proceed").
- Make lists scannable: name, key identifier, status, amount. Nothing else on the row.
- Keep animation minimal (150-250ms, state changes only).
- Use touch targets of at least 48dp, body text of at least 16sp, and AA contrast (readable in bright sunlight).

# STEP 4: FLOWS

**Login and session**
- Secure login [OTP / username + password: confirm], with clear wrong-credential and lockout messages.
- Role-based navigation: staff only see what their role allows. On session expiry, return to login with a message, then back to the intended screen.
- Logout confirmation, with a warning if there are unsynced drafts.

**Dashboard (only if useful)**
- Today's tasks only: pending payments, renewals due, follow-ups, incomplete registrations. Each item opens the relevant record. No vanity stats.

**Farmer registration and resume (existing behavior preserved)**
- Keep the existing multi-step flow and step order. Do not merge, split or reorder steps without approval.
- Each step is saved on completion using the current mechanism (do not replace it). The saved "last completed step" is the single source of truth for resume.
- Resume: opening an incomplete registration lands on the first incomplete step, with earlier data prefilled. Back still lets the agent review earlier steps without losing data.
- In the farmers list, incomplete records show a "Incomplete" status pill, progress ("Step 3 of 5") and the action text "Continue". Completed records show "Registered". Add no other badges or buttons to the row.
- Show a progress indicator in the form. Validate each step before moving on, with inline errors on blur (10-digit mobile, Aadhaar/PAN format with masking, pincode lookup, IFSC check).
- Duplicate detection before final save (same mobile/Aadhaar), with an "Open existing" action.
- Document and photo capture with compression, preview, retake and upload progress. A failed upload must not lose other entered data, and must offer Retry.
- Capture farmer consent where required [OTP to farmer's mobile / signature: confirm].
- If the app is closed mid-step, preserve the current step's unsaved entries as a local draft where the current implementation allows it; otherwise report the gap instead of silently changing behavior.

**Farmer search and lists (existing behavior preserved)**
- Keep current search fields and matching behavior. Improve only presentation: search bar at top, debounced input (about 300ms), visible clear button, a "no results" empty state that states what was searched, and a loading skeleton.
- Farmer row: name, mobile or ID, status pill (Incomplete / Registered), and policy count if it exists today. Nothing more.
- Keep existing pagination or infinite scroll. Keep scroll position and search text when returning from a detail screen. Tapping a row opens the same detail screen as today.

**Policy creation**
- Pick farmer (search by name/mobile/ID) -> select plan -> system details/location -> review.
- Review screen shows plan, system size, location, duration, premium, taxes and total, with an edit shortcut per section. Amounts as ₹1,25,000; dates as DD MMM YYYY.
- If a required field is missing, say what is missing instead of silently disabling the button.

**Policy list and detail (existing behavior preserved)**
- Row: policy number, farmer name, plan, status pill (Active, Expiring soon, Expired, Pending payment), renewal or due date, and amount if it exists today.
- Keep existing filters and sorting, shown as simple filter chips, plus search. Renewal date is prominent; the renew action appears only when applicable.
- Service requests/visits [if in scope]: create, assign, update status, add notes and photos.

**Payment collection (PhonePe)**
- Flow: Review -> Pay -> Processing -> Result. [Confirm the model: farmer pays on the agent's device / payment link or QR sent to the farmer / cash recorded by agent. Design each supported mode explicitly.]
- Never show SUCCESS from the SDK response alone. Confirm final status from the backend order-status API.
- Distinct UI and copy for: Success, Failed, Cancelled/Interrupted, Pending (with "Check status", polling and timeout), No internet, and app killed mid-payment (reconcile pending orders on next launch and list them under "Pending payments").
- Prevent double payments: lock the pay action while an order is in flight; use idempotent order creation.
- The PhonePe environment (SANDBOX/PRODUCTION) must come from one config source and match the backend, ideally returned in the order response.
- After success: show amount, farmer name, transaction ID and date, with exactly two actions: "Share invoice" and "View policy".

**Invoices**
- List: invoice number, farmer, date, amount, status. Detail: view PDF, share via WhatsApp/SMS/other, download, with loading and retry. Re-sharing later must be possible.

**Offline and sync**
- Show an offline banner. Registration drafts and cached lists work offline. Queue safe actions for sync and show sync status per record. Never allow payments offline, and say so plainly.

**General**
- Every screen has skeleton loading, an empty state with one helpful action, an error state with Retry, and pull-to-refresh for remote data.
- Confirm destructive actions (delete draft, cancel policy, logout) with a dialog that states the consequence.
- Support 360dp-wide screens and large system fonts without clipping.
- Use a single i18n mechanism with no hardcoded strings in components [languages: ____], and allow for text expansion.

# STEP 5: ERROR, SUCCESS AND FEEDBACK MESSAGING
Create one centralized layer (`useFeedback()`); no screen calls Alert.alert or invents its own messages.
- Toast: short confirmations ("Farmer registered").
- Inline errors: field validation.
- Banner: persistent states (offline, payment pending, sync failed).
- Dialog: blocking decisions or critical failures only.
- Full-screen result: payment and policy completion.

Copy rules:
- Plain language: what happened and what to do next. Never show raw exceptions, stack traces, HTTP codes or backend messages.
- Map errors to a fixed catalog: network, timeout, 401 session expired, 403 no permission, 404, 409 duplicate record, 422 validation (with field-level detail), 500 server. Provide Retry where relevant.
- Success messages are specific ("Policy created for Ramesh Patil. ₹4,500 received."). Failure messages never blame the user.
- Every action shows loading on its button, then a visible result.
- Log technical details to a logger/Sentry, not the UI.

# STEP 6: SECURITY AND DATA HANDLING
- Mask sensitive data (Aadhaar, bank account) by default, reveal only where needed, and keep it out of logs and crash reports.
- Store tokens in secure storage; no sensitive data in plain AsyncStorage.
- Show who created or last edited a record on its detail screen if the backend supports it.

# STEP 7: ENGINEERING CONSTRAINTS
- Do NOT change business logic, API contracts or payment logic without my approval. Report bugs and propose fixes separately.
- Treat the four preserved features as a frozen contract. Any change to their data models, API calls, navigation routes or storage keys needs my explicit approval and must be listed under "behavior changes".
- Do not delete existing screens, routes or components those features use. If you replace a component, migrate every usage and confirm nothing breaks.
- TypeScript strict, no `any`. Small typed components, no duplicated style objects.
- FlatList/FlashList for long lists with pagination; optimized images.
- Expo-compatible config (config plugins, no manual native edits).
- Accessibility labels and roles on interactive elements; proper form focus order.
- Small reviewable commits per screen or component, with a list of changed files.

# DELIVERABLES
1. Audit report (Step 1) for my approval.
2. Design tokens and UI component library.
3. Refactored screens in this order: Login -> Farmer list/search/registration (with resume) -> Policy creation -> Payment collection -> Invoices -> Policy list/detail -> Dashboard -> Settings.
4. `DESIGN_GUIDE.md` covering tokens, components, copy tone and feedback rules.
5. A final checklist of remaining inconsistencies and risks.

Start with Step 1 only.