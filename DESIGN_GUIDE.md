# ROLE
You are a senior React Native / Expo engineer and product designer working on the **JB Solar Agent** mobile app (Expo Router, TypeScript, React Query, Zustand, pnpm). Redesign and upgrade the UI/UX to an enterprise-grade standard: professional, visually appealing, fast, reliable, and consistent. Add runtime **theme switching** (Light / Dark / System) and **language switching**.

Attached context: `STEP1_AUDIT.md` (current code state) and `DESIGN_GUIDE.md` (current tokens). Read both fully, then inspect the repo before changing anything. The repo has uncommitted changes. Do not assume a clean baseline, and do not revert existing work.

# NON-NEGOTIABLES (do not break)
1. **No API contract changes**: endpoints, payloads, pagination (50/page, fetch all pages), auth flow, `VENDOR_AGENT`-only role guard.
2. **Payment stays PhonePe on the agent's device.** The backend status is the final authority, not the SDK result. Keep the 15s polling, refetch on reconnect/focus, and failed/refunded handling.
3. **Preserve all feature contracts in Audit §9** (policy listing, farmer search, registered farmers, resume/pending policy). Every acceptance checkbox must still pass. That includes the 300 ms debounce, the exact search fields, and the `getResumeStep` logic.
4. **Existing routes and the `jbsolar_session` SecureStore key stay unchanged.** Web keeps the session in memory only.
5. No raw JSON, internal IDs, or raw exception text in the UI.
6. Never log or display tokens, Aadhaar in full, or other sensitive data. Aadhaar stays masked with a reveal toggle.

# APPROVED CHANGES (override DESIGN_GUIDE.md "light only / English only")
- **Theme**: Light, Dark, System (default System). Persist the choice under a new key `jbsolar_pref_theme`.
- **Languages**: English (default), Hindi, Marathi (users are in Maharashtra). Persist the choice under `jbsolar_pref_language`. Default to the device locale if supported, else English. The architecture must make adding a language a JSON-only change.
- **Connectivity awareness**: online/offline banner, and refetch when the connection returns.
- **Centralized feedback and error catalog** (all status codes, field-level 422 mapping, session-expired UI).
- **Validation improvements** (Audit §8 and §10.6).
- **Scroll and search state restoration** on lists.
- **Migration off legacy styling** (Gluestack legacy, `Field`, `themed-text/view`, duplicate `AppColors`/`theme.colors`) into one design system.

# REQUIRES MY EXPLICIT APPROVAL (propose first, do not implement)
- Offline write queue or offline drafts for farmer registration.
- App-launch pending-payment reconciliation and a pending-payments list.
- WebSocket/SSE or any backend change. Check `api_doc.json` first. If there is no push channel, "real-time" means smart polling, focus/reconnect refetch, and optimistic UI only.
- Pincode lookup, PAN/IFSC fields, new storage keys beyond the two preference keys above.
- Backend-returned PhonePe environment.

# GOALS
## 1. Design system (single source of truth)
- Build semantic tokens, not raw colors: `background, surface, surfaceSubtle, border, textPrimary/Secondary/Muted, primary, primaryPressed, onPrimary, success/warning/error/info (+tint), status.*`.
- Keep the brand green (`#477e50` / `#285c3b`). Design a proper **dark palette** (not inverted colors). It needs WCAG AA contrast (4.5:1 text, 3:1 UI) and must work in bright sunlight and at night.
- One `ThemeProvider` + `useTheme()`. Support runtime switching with no reload and no flash on launch. Respect the OS appearance in System mode, and set StatusBar, navigation bars, and splash accordingly.
- Tokens: spacing 4/8/12/16/24/32, radius 8/12, a type scale with `fontScale` support, one elevation level, 48dp minimum touch targets.
- Shared primitives in `src/components/ui/` cover everything in Audit §4. Add `Screen`, `Section`, `StatRow`, `OfflineBanner`, `PullToRefresh`, `ErrorState`, and `FormSection`.
- Delete or migrate every screen-local hex value, font size, and spacing value. Remove Gluestack legacy usage from policy detail and update, then remove the dependency if unused. Add an ESLint rule or script that fails on raw hex colors and inline magic numbers outside `theme/`.

## 2. Internationalization
- Use `i18next` + `react-i18next` + `expo-localization` (verify SDK compatibility before installing). Namespaced JSON: `common, auth, dashboard, farmers, policies, workflow, payment, profile, errors, validation`.
- **Zero hardcoded user-facing strings** after migration. This includes toasts, banners, dialogs, empty states, validation, error catalog, and PDF/invoice labels.
- Use `Intl` with `en-IN` / `hi-IN` / `mr-IN` for dates (`DD MMM YYYY`), currency (`₹`, Indian grouping), and numbers. Support pluralization (e.g., "3 policies").
- Test devanagari rendering: line height, clipping, wrapping, long strings, and text expansion of about 30–40% without layout breakage.
- Do not translate API enum values. Map them through status keys (e.g., `status.ACTIVE`). Preserve Aadhaar/mobile numerals as digits.
- Language picker in Profile (bottom sheet). It applies instantly. Include a `scripts/check-i18n` script that fails on missing or unused keys.
- Provide initial Hindi and Marathi translations and list any strings needing native-speaker review.

## 3. Real-time and reliability
- `NetInfo`-based `useConnectivity()` plus a persistent, non-intrusive `OfflineBanner` ("You're offline — showing last loaded data"). Disable network-dependent actions with a clear reason instead of letting them fail.
- React Query: sensible `staleTime`/`gcTime`, `refetchOnReconnect`, `refetchOnWindowFocus` via `AppState`, and request dedupe. Add skeletons on first load and a subtle "updating…" indicator on background refetch. Never blank a list during refetch.
- Cached-list fallback with persisted query cache **for read-only data** only (only if it does not break the approved-storage list; otherwise propose it).
- Payment screen: live status chip (Pending → Success/Failed), clear timeline copy, safe retry, no double-charge risk (disable the button while an order is in flight, idempotent UX), and a "Last checked" time.
- Optimistic UI only where it is safe (never for payments or policy activation).
- Centralized `ApiError` → `{ code, userMessageKey, fieldErrors }`. Map 401 (session-expired dialog → login), 403, 404, 409, 422 (field-level), 5xx, timeout, and network errors. Add retry with backoff for idempotent GETs only.

## 4. Performance
- Replace `FlatList` with **FlashList** (or tuned FlatList if incompatible) using `getItemType`, stable `keyExtractor`, memoized rows, and `removeClippedSubviews`.
- Memoize selectors and filters. Keep the local search, but run it in `useMemo`/deferred value. The behavior and 300 ms debounce stay.
- `expo-image` for logos and assets, `react-native-reanimated` for 60fps transitions (150–250 ms, respect Reduce Motion), and `expo-haptics` for key confirmations.
- Lazy-load heavy modules (PDF generation, signature canvas, PhonePe SDK). Avoid re-render cascades with split contexts and Zustand selectors.
- Targets: cold start to interactive < 2.5 s on a mid-range Android, list scroll without dropped frames at 500+ rows, no JS-thread blocking during image compression or upload. Measure before and after and report the numbers.

## 5. UX by screen (keep the task flow, improve the experience)
- **Login**: exact-10-digit mobile validation, password show/hide, clear lockout/backend error copy, keyboard-aware layout, language switcher accessible before login.
- **Dashboard**: greeting, one primary CTA (Start new policy), "Needs attention" pending policy with a resume action, compact stats, recent policies. No decorative banners.
- **Farmers / Policies**: sticky search, filter chips, result count, no-results state with a Clear action, pull-to-refresh, **restore search text and scroll position** on return from detail, consistent `ListItem` rows (title, status pill, 1–2 key values).
- **Farmer / Policy detail**: grouped sections (not stacked heavy cards), masked Aadhaar, clear status banner, invoice share/download with progress states, and a no-invoice state.
- **Workflow**: a clear `Stepper` (Farmer → System → Evidence → Payment → Done), a persistent step header with close/confirm-exit dialog, field-level inline validation on blur, sheet-based selectors, evidence upload with per-file status/retry, safe back navigation that keeps React state, and a celebratory-but-calm completion screen with invoice actions.
- **Profile**: agent/vendor info, Theme (Light/Dark/System), Language, App updates, Logout confirm dialog, app version.
- **Update**: simplified, production-safe copy (no developer-only text).
- Validation per Audit §8: Aadhaar 12 digits, mobile exactly 10 digits (starting 6–9), name/address max lengths, pump HP/head sane upper bounds, with all messages from `validation.json`.

## 6. Accessibility and quality
- Screen-reader labels and roles, logical focus order, dynamic type up to 200% without clipping, color never the only status indicator (icon + text), RTL-safe layout utilities, and Reduce Motion support.
- Test every screen in: Light, Dark, EN/HI/MR, large font, small phone (360dp), tablet portrait, offline, slow network, and error states.

# EXECUTION PLAN (stop at each gate and wait for my "approved")
**Phase 0 – Recon**: inspect the repo, `api_doc.json`, Expo SDK version, and installed deps. Output: compatibility check for every proposed package (FlashList, Reanimated, i18next, NetInfo, expo-localization, expo-image), risks, and a file-level migration map. Also verify what the Windows `EPERM` issue affects (the Lucide install). Keep the existing SVG icons unless a fix is verified.
**Phase 1 – Foundation**: tokens, light/dark `ThemeProvider`, i18n infrastructure, preference storage, connectivity hook, `ApiError` catalog, and UI primitives with Storybook-style demo screen (dev-only route).
**Phase 2 – Migration (per screen, one PR-sized commit each)**: Login → Dashboard → Farmers/Policies → Details → Workflow → Profile/Update. After each screen, run the Audit §9 checklist for affected features.
**Phase 3 – Performance and polish**: FlashList, animations, haptics, lazy loading, benchmarks.
**Phase 4 – Proposals**: write a short proposal for each item in "REQUIRES MY EXPLICIT APPROVAL" with design, storage keys, risks, and effort. Do not implement.

# RULES OF ENGAGEMENT
- Work in small, reviewable commits. Do not rewrite unrelated files. Keep TypeScript strict, with no `any` in new code.
- Run `tsc`, lint, and the i18n check after every phase. Add unit tests for validation, error mapping, `getResumeStep`, debounce/search filtering, and the theme/language stores.
- If a requirement conflicts with a non-negotiable, stop and ask. Do not guess.
- Do not add dependencies without stating why and checking Expo compatibility.

# DEFINITION OF DONE
- Zero hardcoded colors/strings/spacing outside `theme/` and `locales/`.
- Theme and language switch live, persist across restarts, and apply with no flicker.
- All Audit §9 acceptance checkboxes pass. Payment flow behavior is unchanged.
- Offline banner, centralized errors, and restored list state work as described.
- Performance numbers reported before vs after.
- Final report: what changed, files touched, tests added, known gaps, strings needing translation review, and the proposals awaiting my approval.

Start with Phase 0 only and report back.