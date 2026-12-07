import { StyleSheet } from 'react-native';
import { AppColors } from '@/constants/theme';
import { theme } from '@/theme';

const colors = theme.colors;

/**
 * All workflow styles in one place. Keys are grouped by the component that uses them.
 * If you want one file per component later, just cut the matching block out.
 */
export const styles = StyleSheet.create({
  // ── Screen / header ────────────────────────────────────────────
  safeArea: { flex: 1, backgroundColor: AppColors.bg },
  screen: { flex: 1, paddingHorizontal: theme.spacing[4], paddingTop: theme.spacing[2] },
  topbar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: theme.spacing[3], paddingVertical: theme.spacing[2],
  },
  headerBrand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3] },
  headerCopy: { flex: 1, minWidth: 0, gap: theme.spacing[1] },
  workflowContent: { gap: theme.spacing[4] },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[3] },
  loadingCopy: { flex: 1, gap: theme.spacing[2] },
  topLogo: {
    width: 48, height: 48, borderRadius: theme.radius.control, overflow: 'hidden',
  },
  workflowLogo: { width: '100%', height: '100%' },
  eyebrow: { color: AppColors.textMuted, fontSize: 12, fontWeight: '600', letterSpacing: 1.3 },
  heading: { color: AppColors.brand, fontSize: 20, fontWeight: '600' },
  closeButton: {
    height: 48, width: 48, borderRadius: theme.radius.control, alignItems: 'center', justifyContent: 'center',
    backgroundColor: AppColors.surface, borderWidth: 1, borderColor: AppColors.border,
  },
  scrollContent: { paddingBottom: 32 },

  // ── Step progress ──────────────────────────────────────────────
  progressCard: {
    borderRadius: theme.radius.surface, paddingVertical: 12, paddingHorizontal: 8,
    backgroundColor: AppColors.surface, borderWidth: 1, borderColor: AppColors.border,
  },
  progressTrack: { paddingHorizontal: 6 },
  progressStepWrap: { alignItems: 'center', flex: 1 },
  progressCircle: {
    width: 24, height: 24, borderRadius: theme.radius.pill, backgroundColor: colors.status.neutral.background,
    alignItems: 'center', justifyContent: 'center',
  },
  progressCircleDone: { backgroundColor: colors.primary.main },
  progressCircleCurrent: {
    backgroundColor: AppColors.brand, borderWidth: 2, borderColor: AppColors.accent,
  },
  progressNum: { fontSize: 12, fontWeight: '500', color: colors.text.secondary },
  progressNumCurrent: { color: colors.surface.default },
  progressTitle: { fontSize: 12, color: AppColors.textMuted, marginTop: 4, fontWeight: '500' },
  progressTitleCurrent: { color: AppColors.brand, fontWeight: '600' },

  // ── Section ────────────────────────────────────────────────────
  section: { gap: theme.spacing[4] },
  sectionHeadingBlock: { gap: theme.spacing[2] },
  sectionHeading: { color: AppColors.brand, fontSize: 20, fontWeight: '600' },
  sectionSubtitle: { color: AppColors.textMuted, fontSize: 16, lineHeight: 24 },

  // ── Farmer step ────────────────────────────────────────────────
  stepContent: { gap: theme.spacing[3] },
  matchCopy: { gap: theme.spacing[1], marginBottom: theme.spacing[3] },
  matchName: { color: colors.text.primary, ...theme.typography.label },
  matchMeta: { color: colors.text.secondary, ...theme.typography.secondary },
  matchAddress: { color: colors.text.body, ...theme.typography.secondary },
  searchButton: { minHeight: 48, borderRadius: theme.radius.control, borderColor: AppColors.brand, marginTop: 4 },
  searchButtonText: { color: AppColors.brand, fontSize: 16, fontWeight: '500' },
  farmerMatchCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: colors.primary.tint,
    borderWidth: 1, borderColor: colors.border.default,
  },
  farmerAvatar: {
    width: 40, height: 40, borderRadius: theme.radius.surface, backgroundColor: AppColors.accentLight,
    alignItems: 'center', justifyContent: 'center',
  },
  farmerNameHeading: { color: AppColors.brand, fontSize: 16, fontWeight: '600' },
  farmerMeta: { color: AppColors.primaryLight, fontSize: 14, fontWeight: '500' },
  farmerAddress: { color: AppColors.textMuted, fontSize: 14 },
  newFarmerFormBox: {
    marginTop: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: AppColors.borderSubtle,
  },
  newFarmerNotice: {
    backgroundColor: colors.status.pending.background, borderColor: colors.border.default, borderWidth: 1,
    borderRadius: theme.radius.surface, padding: 12,
  },
  newFarmerNoticeTitle: { color: colors.status.pending.text, fontSize: 14, fontWeight: '500' },
  newFarmerNoticeSub: { color: colors.text.body, fontSize: 14, marginTop: 4, lineHeight: 20 },
  formSectionHeader: {
    color: AppColors.textMuted, fontSize: 12, fontWeight: '600', letterSpacing: 1.2,
  },

  // ── System step ────────────────────────────────────────────────
  selectedFarmerBadge: {
    borderRadius: theme.radius.surface, padding: 12, backgroundColor: colors.primary.tint,
    borderWidth: 1, borderColor: colors.border.default,
  },
  selectedFarmerName: { color: AppColors.brand, fontSize: 16, fontWeight: '600' },
  selectedFarmerSub: { color: AppColors.textMuted, fontSize: 14 },
  pendingPoliciesCard: {
    borderRadius: theme.radius.surface, padding: 12, backgroundColor: colors.status.pending.background,
    borderWidth: 1, borderColor: colors.border.default,
  },
  pendingCardHeading: { color: colors.status.pending.text, fontSize: 16, fontWeight: '600' },
  pendingCardSub: { color: colors.text.body, fontSize: 14, lineHeight: 20 },
  resumePendingBtn: { minHeight: 48, borderRadius: theme.radius.control, backgroundColor: colors.primary.main, marginTop: 8 },
  resumePendingBtnText: { color: colors.surface.default, fontSize: 16, fontWeight: '500' },
  presetRow: { alignItems: 'center', flexWrap: 'wrap', marginTop: 2 },
  presetLabel: { fontSize: 12, color: AppColors.textMuted, fontWeight: '500', marginRight: 4 },
  presetChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: theme.radius.control,
    backgroundColor: AppColors.bg, borderWidth: 1, borderColor: AppColors.border,
  },
  presetChipActive: { backgroundColor: AppColors.brand, borderColor: AppColors.brand },
  presetChipText: { fontSize: 12, fontWeight: '500', color: AppColors.brand },
  presetChipTextActive: { color: colors.surface.default },
  planCardWrapper: { marginVertical: 4 },
  planCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.surface,
    borderWidth: 1.5, borderColor: AppColors.border,
  },
  planCardSelected: { borderColor: AppColors.brand, backgroundColor: colors.primary.tint },
  planName: { color: AppColors.brand, fontSize: 16, fontWeight: '600' },
  durationPill: {
    backgroundColor: AppColors.accentLight, paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.control,
  },
  durationPillText: { color: AppColors.brand, fontSize: 12, fontWeight: '500' },
  planDesc: { color: AppColors.textMuted, fontSize: 14, marginTop: 4 },
  radioCircle: {
    width: 24, height: 24, borderRadius: theme.radius.pill, borderWidth: 1, borderColor: AppColors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  radioCircleSelected: { borderColor: AppColors.brand, backgroundColor: AppColors.brand },
  planDivider: { height: 1, backgroundColor: AppColors.borderSubtle, marginVertical: 10 },
  planPriceLabel: { color: AppColors.textMuted, fontSize: 12 },
  planPrice: { color: AppColors.brand, fontSize: 18, fontWeight: '600' },
  gstTag: { color: AppColors.textSubtle, fontSize: 12 },

  // ── Evidence step ──────────────────────────────────────────────
  policyBriefCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.bg,
    borderWidth: 1, borderColor: AppColors.border,
  },
  policyBriefNum: { color: AppColors.brand, fontSize: 16 },
  briefPill: {
    backgroundColor: AppColors.surface, paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: theme.radius.control, borderWidth: 1, borderColor: AppColors.border,
  },
  briefPillSuccess: { backgroundColor: colors.status.active.background, borderColor: colors.border.default },
  briefPillPending: { backgroundColor: colors.status.pending.background, borderColor: colors.border.default },
  briefPillText: { fontSize: 12, fontWeight: '500', color: AppColors.brand },
  evidenceSectionCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.surface,
    borderWidth: 1, borderColor: AppColors.border,
  },
  evidenceTitle: { color: AppColors.brand, fontSize: 16, fontWeight: '600' },
  verifiedTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.status.active.background,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.pill,
  },
  verifiedTagText: { color: colors.status.active.text, fontSize: 12, fontWeight: '500' },
  cameraBtn: { minHeight: 48, borderRadius: theme.radius.control, borderColor: AppColors.border, marginTop: 8 },
  cameraBtnText: { color: AppColors.brand, fontSize: 16, fontWeight: '500' },
  imagePreviewWrap: {
    borderRadius: theme.radius.surface, overflow: 'hidden', marginTop: 8, borderWidth: 1, borderColor: AppColors.border,
  },
  imagePreview: { width: '100%', height: 180 },
  attachmentRow: { borderRadius: theme.radius.surface, padding: 12, backgroundColor: AppColors.bg, marginTop: 8 },
  statusMiniCircle: {
    width: 24, height: 24, borderRadius: theme.radius.pill, backgroundColor: colors.status.neutral.background,
    alignItems: 'center', justifyContent: 'center',
  },
  statusMiniCircleSuccess: { backgroundColor: colors.status.active.background },
  statusMiniCircleError: { backgroundColor: colors.status.failed.background },
  attachmentCopy: { flex: 1 },
  attachmentName: { color: AppColors.brand, fontSize: 14, fontWeight: '500' },
  attachmentStatus: { color: colors.status.active.text, fontSize: 14 },
  retryPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.control, backgroundColor: colors.status.failed.background },
  retryText: { color: colors.status.failed.text, fontSize: 12, fontWeight: '500' },

  // ── Payment step ───────────────────────────────────────────────
  orderSummaryCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.surfaceSubtle,
    borderWidth: 1, borderColor: AppColors.border,
  },
  orderPolicyNum: { color: AppColors.brand, fontSize: 16 },
  orderFarmer: { color: AppColors.primaryLight, fontSize: 14, fontWeight: '500' },
  orderTotal: { color: AppColors.brand, fontSize: 20, fontWeight: '600' },
  paymentCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.surface,
    borderWidth: 1, borderColor: AppColors.border,
  },
  paymentOrderNum: { color: AppColors.brand, fontSize: 16 },
  totalLabel: { color: AppColors.brand, fontSize: 14, fontWeight: '600' },

  // ── Complete step ──────────────────────────────────────────────
  successBannerCard: {
    borderRadius: theme.radius.surface, padding: 24, backgroundColor: colors.status.active.background,
    borderWidth: 1, borderColor: colors.border.default,
  },
  successCheckCircle: {
    width: 60, height: 60, borderRadius: theme.radius.pill, backgroundColor: colors.surface.default,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  successTitle: { color: colors.status.active.text, fontSize: 20, fontWeight: '600' },
  successSub: { color: AppColors.brand, fontSize: 16, fontWeight: '500' },
  successFarmer: { color: AppColors.textMuted, fontSize: 14, marginTop: 4 },
  invoiceCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.surface,
    borderWidth: 1, borderColor: colors.border.default,
  },
  invoiceNum: { color: AppColors.brand, fontSize: 16 },
  invoiceDate: { color: AppColors.textMuted, fontSize: 14 },
  priceLabel: { color: AppColors.textMuted, fontSize: 14 },
  invoiceAmount: { color: AppColors.brand, fontSize: 20, fontWeight: '600' },
  downloadBtn: { flex: 1, minHeight: 48, borderRadius: theme.radius.control, backgroundColor: AppColors.brand },
  shareBtn: { flex: 1, minHeight: 48, borderRadius: theme.radius.control, borderColor: AppColors.border },
  btnTextWhite: { color: colors.surface.default, fontSize: 16, fontWeight: '500' },
  btnTextDark: { color: AppColors.brand, fontSize: 16, fontWeight: '500' },

  // ── Shared ─────────────────────────────────────────────────────
  primaryButton: { minHeight: 48, borderRadius: theme.radius.control, backgroundColor: AppColors.brand, marginTop: 4 },
  primaryButtonText: { color: colors.surface.default, fontSize: 16, fontWeight: '500' },
  resultCard: {
    borderRadius: theme.radius.surface, padding: 16, backgroundColor: AppColors.bg,
    borderWidth: 1, borderColor: AppColors.border,
  },
  resultKicker: { color: AppColors.primaryLight, fontSize: 12, fontWeight: '500', letterSpacing: 1 },
  mutedText: { color: AppColors.textMuted, fontSize: 14, lineHeight: 20 },
  navRow: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: theme.spacing[3], marginTop: theme.spacing[2],
  },
  navHint: { color: AppColors.textMuted, fontSize: 14, fontWeight: '500' },
  errorBox: {
    backgroundColor: AppColors.errorBg, borderColor: AppColors.errorBorder,
    borderWidth: 1, borderRadius: theme.radius.surface, padding: 12,
  },
  errorText: { color: AppColors.error, fontSize: 14, lineHeight: 20, flex: 1 },
});
