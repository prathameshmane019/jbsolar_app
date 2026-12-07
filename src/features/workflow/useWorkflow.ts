import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  createFarmer,
  createPhonePeOrder,
  createPolicy,
  getAgentProfile,
  getApiErrorMessage,
  getInvoice,
  getPaymentStatus,
  getPolicyFiles,
  getPolicies,
  getPolicy,
  getPolicyPlans,
  searchFarmers,
  updatePolicy,
} from '@/lib/api';
import {
  optimizeImageForUpload,
  PolicyEvidenceAlreadyUploadedError,
  uploadAttachment,
  type LocalAttachment,
} from '@/lib/files';
import { createInvoicePdf, downloadInvoicePdf, shareInvoicePdf } from '@/lib/invoice-pdf';
import { assertPhonePeReady, startPhonePeCheckout } from '@/lib/phonepe';
import { useAuthStore } from '@/store/auth-store';
import { useFeedback } from '@/components/feedback-provider';
import type {
  Farmer,
  FarmerRequest,
  FileMetadata,
  Invoice,
  PhonePeOrder,
  Policy,
  PolicyFilePurpose,
  PolicyPlan,
} from '@/types';

import {
  farmerToRequest,
  getResumeStep,
  initialFarmerForm,
  normalizeMobile,
  workflowSteps,
  type Evidence,
  type Step,
} from './helpers';

export function useWorkflow() {
  const router = useRouter();
  const { policyId: routePolicyId } = useLocalSearchParams<{ policyId?: string }>();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.userId);
  const agentMobile = useAuthStore((s) => s.mobile);
  const { showToast } = useFeedback();

  // ── Local state ──────────────────────────────────────────────
  const [searchValue, setSearchValue] = useState('');
  const [farmerForm, setFarmerForm] = useState<FarmerRequest>(initialFarmerForm);
  const [farmer, setFarmer] = useState<Farmer | null>(null);
  const [stepOverride, setStep] = useState<Step | null>(null);
  const [powerHpInput, setPowerHp] = useState<string | null>(null);
  const [headMetersInput, setHeadMeters] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PolicyPlan | null>(null);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [phonePeOrder, setPhonePeOrder] = useState<PhonePeOrder | null>(null);
  const [invoiceAction, setInvoiceAction] = useState<'share' | 'download' | null>(null);
  const [evidence, setEvidence] = useState<Evidence>({
    CUSTOMER_SIGNATURE: null,
    PUMP_SET_IMAGE: null,
  });
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  // Lets the signature canvas freeze the parent ScrollView while the user draws.
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const uploadLocks = useRef(new Set<PolicyFilePurpose>());

  // ── Queries ──────────────────────────────────────────────────
  const profileQuery = useQuery({
    queryKey: ['agent-profile', userId, agentMobile],
    queryFn: async () => {
      if (!userId || !agentMobile) {
        throw new Error('Your login session is incomplete. Please sign in again.');
      }
      return getAgentProfile(userId, agentMobile);
    },
    enabled: Boolean(userId && agentMobile),
  });

  const agentPoliciesQuery = useQuery({
    queryKey: ['agent-policies', userId],
    queryFn: getPolicies,
    enabled: Boolean(userId && farmer?.id),
  });

  const resumePolicyQuery = useQuery({
    queryKey: ['policy', routePolicyId],
    queryFn: async () => {
      if (!routePolicyId) throw new Error('Policy ID is required.');
      return getPolicy(routePolicyId);
    },
    enabled: Boolean(routePolicyId),
  });

  const currentPolicy = policy ?? resumePolicyQuery.data ?? null;

  const policyFilesQuery = useQuery({
    queryKey: ['mobile-policy-files', currentPolicy?.id],
    queryFn: async () => {
      if (!currentPolicy) throw new Error('Policy details are required to retrieve evidence files.');
      return getPolicyFiles(currentPolicy.id);
    },
    enabled: Boolean(currentPolicy?.id && currentPolicy.status !== 'ACTIVE'),
  });

  const paymentStatusQuery = useQuery({
    queryKey: ['payment-status', phonePeOrder?.paymentNumber],
    queryFn: async () => {
      if (!phonePeOrder) throw new Error('A PhonePe order is required to check payment status.');
      return getPaymentStatus(phonePeOrder.paymentNumber);
    },
    enabled: Boolean(phonePeOrder?.paymentNumber),
    refetchInterval: (query) => (query.state.data?.status === 'PENDING' ? 15_000 : false),
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
  });

  const payment = paymentStatusQuery.data ?? null;
  const currentPolicyId = currentPolicy?.id;

  const resolvedEvidence = useMemo(() => {
    const files = policyFilesQuery.isError ? undefined : policyFilesQuery.data;
    if (!files) return evidence;

    let resolved = evidence;
    for (const purpose of ['CUSTOMER_SIGNATURE', 'PUMP_SET_IMAGE'] as const) {
      const file = files.find((item) => item.purpose === purpose);
      const existing = resolved[purpose];
      if (!file || existing?.status === 'uploading' || existing?.status === 'uploaded') continue;

      resolved = {
        ...resolved,
        [purpose]: {
          uri: file.viewUrl ?? '',
          name: file.originalFilename,
          contentType: file.contentType,
          size: file.fileSize,
          status: 'uploaded',
        },
      };
    }
    return resolved;
  }, [evidence, policyFilesQuery.data, policyFilesQuery.isError]);

  const step: Step =
    stepOverride ??
    (currentPolicy
      ? getResumeStep(currentPolicy, policyFilesQuery.isError ? [] : policyFilesQuery.data)
      : 'farmer');

  const powerHp =
    powerHpInput ?? (currentPolicy?.pumpPowerHp ? String(currentPolicy.pumpPowerHp) : '');
  const headMeters =
    headMetersInput ?? (currentPolicy?.motorHeadMeters ? String(currentPolicy.motorHeadMeters) : '');

  const isFinished =
    step === 'complete' || payment?.status === 'SUCCESS' || currentPolicy?.status === 'ACTIVE';

  const policyQuery = useQuery({
    queryKey: ['policy', currentPolicy?.id],
    queryFn: async () => {
      if (!currentPolicy) throw new Error('Policy details are required.');
      return getPolicy(currentPolicy.id);
    },
    enabled: Boolean(currentPolicy?.id && isFinished),
  });

  const invoiceQuery = useQuery({
    queryKey: ['invoice', currentPolicy?.id, payment?.invoice?.invoiceNumber],
    queryFn: async () => {
      if (!currentPolicy) throw new Error('Policy details are required to retrieve the invoice.');
      return payment?.invoice ?? getInvoice(currentPolicy.id);
    },
    enabled: Boolean(currentPolicy?.id && isFinished),
    retry: 2,
  });

  const plansQuery = useQuery({
    queryKey: ['policy-plans'],
    queryFn: getPolicyPlans,
    enabled: step === 'system',
  });

  // ── Mutations ────────────────────────────────────────────────
  const farmerSearch = useMutation({
    mutationFn: (search: string) => {
      const normalizedSearch = search.trim();
      return queryClient.fetchQuery({
        queryKey: ['farmer-search', userId, normalizedSearch],
        queryFn: () => searchFarmers(normalizedSearch),
        staleTime: 2 * 60_000,
      });
    },
    onSuccess: (records, aadhaarQuery) => {
      const exactMatch = records.find((r) => r.aadhaarNumber === aadhaarQuery);
      const match = exactMatch ?? (records.length === 1 ? records[0] : null);
      if (match) {
        setFarmer(match);
        setFarmerForm(farmerToRequest(match, aadhaarQuery));
        setStep('system');
      } else if (!records.length) {
        setFarmerForm((current) => ({ ...current, aadhaarNumber: aadhaarQuery }));
      }
    },
  });

  const farmerRegistration = useMutation({
    mutationFn: createFarmer,
    onSuccess: (result) => {
      setFarmer(result);
      setStep('system');
      void queryClient.invalidateQueries({ queryKey: ['agent-farmers'] });
      void queryClient.invalidateQueries({ queryKey: ['farmer-search', userId] });
    },
  });

  const policyCreation = useMutation({
    mutationFn: createPolicy,
    onSuccess: (result) => {
      setPolicy(result);
      setStep('evidence');
      void queryClient.invalidateQueries({ queryKey: ['agent-policies', userId] });
    },
  });

  const policyUpdate = useMutation({
    mutationFn: updatePolicy,
    onSuccess: (result) => {
      setPolicy(result);
      setStep('evidence');
      void queryClient.invalidateQueries({ queryKey: ['policy', result.id] });
      void queryClient.invalidateQueries({ queryKey: ['agent-policies', userId] });
    },
  });

  const phonePeCheckout = useMutation({
    mutationFn: startPhonePeCheckout,
    onSuccess: () => {
      void paymentStatusQuery.refetch();
    },
  });

  const paymentOrder = useMutation({
    mutationFn: async (policyId: string) => {
      assertPhonePeReady();
      const order = await createPhonePeOrder(policyId);
      assertPhonePeReady(order);
      return order;
    },
    onSuccess: (result) => {
      setPhonePeOrder(result);
      phonePeCheckout.mutate(result);
    },
  });

  const paymentStatusRefresh = useMutation({
    mutationFn: async () => {
      if (!phonePeOrder) throw new Error('A PhonePe order is required to check payment status.');
      return getPaymentStatus(phonePeOrder.paymentNumber);
    },
    onSuccess: (result) => {
      queryClient.setQueryData(['payment-status', phonePeOrder?.paymentNumber], result);
    },
  });

  const phonePeCheckoutResult = phonePeCheckout.data;

  useEffect(() => {
    if (payment?.status === 'SUCCESS' && currentPolicyId) {
      void queryClient.invalidateQueries({
        queryKey: ['policy', currentPolicyId],
        refetchType: 'all',
      });
      void queryClient.invalidateQueries({
        queryKey: ['agent-policies', userId],
        refetchType: 'all',
      });
      void queryClient.invalidateQueries({
        queryKey: ['invoice', currentPolicyId],
        refetchType: 'all',
      });
    }
  }, [currentPolicyId, payment?.status, queryClient, userId]);

  /*
   * ── Derived ──────────────────────────────────────────────────
   */
  const stepIndex = workflowSteps.findIndex((s) => s.id === step);
  const effectiveMobile = farmerForm.mobile.trim();
  const canRegisterFarmer =
    farmerForm.fullName.trim().length > 1 &&
    normalizeMobile(effectiveMobile).length >= 10 &&
    /^\d{12}$/.test(farmerForm.aadhaarNumber ?? '') &&
    farmerForm.address.trim().length > 0 &&
    farmerForm.district.trim().length > 0 &&
    farmerForm.taluka.trim().length > 0 &&
    farmerForm.village.trim().length > 0;

  const numericPower = Number(powerHp);
  const numericHead = Number(headMeters);
  const hasValidPump =
    Number.isFinite(numericPower) && numericPower > 0 &&
    Number.isFinite(numericHead) && numericHead > 0;

  const isCompletingExisting = Boolean(currentPolicy);
  const canCreatePolicy =
    hasValidPump &&
    (isCompletingExisting || Boolean(farmer && selectedPlan && profileQuery.data));

  const haveBothImages =
    resolvedEvidence.CUSTOMER_SIGNATURE?.status === 'uploaded' &&
    resolvedEvidence.PUMP_SET_IMAGE?.status === 'uploaded';
  const loadingResumePolicy = Boolean(
    (routePolicyId && resumePolicyQuery.isPending) ||
      (currentPolicy?.status === 'PENDING' &&
        stepOverride === null &&
        (policyFilesQuery.isPending || policyFilesQuery.isFetching)),
  );

  const pendingFarmerPolicies =
    agentPoliciesQuery.data?.filter(
      (p) => p.farmerId === farmer?.id && p.status === 'PENDING',
    ) ?? [];

  // ── Handlers ─────────────────────────────────────────────────
  const chooseFarmer = (record: Farmer) => {
    setFarmer(record);
    setFarmerForm(farmerToRequest(record, searchValue.trim()));
    setStep('system');
  };

  const resumePendingPolicy = (pending: Policy) => {
    setPolicy(pending);
    setPhonePeOrder(null);
    setEvidence({ CUSTOMER_SIGNATURE: null, PUMP_SET_IMAGE: null });
    setPowerHp(pending.pumpPowerHp ? String(pending.pumpPowerHp) : null);
    setHeadMeters(pending.motorHeadMeters ? String(pending.motorHeadMeters) : null);
    setStep(null);
  };

  const registerFarmer = () => {
    farmerRegistration.mutate({
      ...farmerForm,
      fullName: farmerForm.fullName.trim(),
      mobile: effectiveMobile,
      aadhaarNumber: farmerForm.aadhaarNumber?.trim() || undefined,
      address: farmerForm.address.trim(),
      district: farmerForm.district.trim(),
      taluka: farmerForm.taluka.trim(),
      village: farmerForm.village.trim(),
    });
  };

  const startPolicy = () => {
    if (!canCreatePolicy) return;

    if (currentPolicy) {
      if (policyUpdate.isPending) return;
      policyUpdate.mutate({
        id: currentPolicy.id,
        farmerId: currentPolicy.farmerId,
        policyPlanId: currentPolicy.planId,
        startDate: currentPolicy.startDate,
        vendorId: currentPolicy.vendorId,
        agentId: currentPolicy.agentId,
        pumpPowerHp: numericPower,
        motorHeadMeters: numericHead,
      });
      return;
    }

    if (!farmer || !selectedPlan) return;
    policyCreation.mutate({
      farmerId: farmer.id,
      agentId: profileQuery.data?.id,
      policyPlanId: selectedPlan.id,
      startDate: new Date().toISOString().slice(0, 10),
      vendorId: profileQuery.data?.vendorId,
      pumpPowerHp: numericPower,
      motorHeadMeters: numericHead,
    });
  };

  const uploadEvidenceImage = async (purpose: PolicyFilePurpose, attachment: LocalAttachment) => {
    if (
      !currentPolicy ||
      uploadLocks.current.has(purpose) ||
      resolvedEvidence[purpose]?.status === 'uploaded'
    ) {
      return;
    }
    uploadLocks.current.add(purpose);
    setEvidenceError(null);
    setEvidence((c) => ({ ...c, [purpose]: { ...attachment, status: 'uploading' } }));

    try {
      const optimized = await optimizeImageForUpload(attachment);
      setEvidence((c) => ({ ...c, [purpose]: { ...optimized, status: 'uploading' } }));
      const metadata = await uploadAttachment('POLICY', currentPolicy.id, optimized, purpose);
      queryClient.setQueryData<FileMetadata[]>(
        ['mobile-policy-files', currentPolicy.id],
        (files = []) => [...files.filter((file) => file.purpose !== purpose), metadata],
      );
      setEvidence((c) => ({
        ...c,
        [purpose]: {
          ...optimized,
          uri: metadata.viewUrl ?? optimized.uri,
          name: metadata.originalFilename,
          status: 'uploaded',
        },
      }));
    } catch (error) {
      if (error instanceof PolicyEvidenceAlreadyUploadedError) {
        setEvidence((current) => ({ ...current, [purpose]: null }));
        try {
          const { data: files } = await policyFilesQuery.refetch({ throwOnError: true });
          const isConfirmed = files?.some(
            (file) =>
              file.resourceType === 'POLICY' &&
              file.resourceId === currentPolicy.id &&
              file.purpose === purpose,
          );
          if (!isConfirmed) {
            const message =
              'Evidence was already uploaded but could not be confirmed. Refresh the evidence list before trying again.';
            setEvidence((current) => ({
              ...current,
              [purpose]: { ...attachment, status: 'failed', error: message },
            }));
            setEvidenceError(message);
            return;
          }

          setEvidenceError(null);
          setStep(getResumeStep(currentPolicy, files));
          return;
        } catch (refreshError) {
          const message = getApiErrorMessage(refreshError);
          setEvidence((current) => ({
            ...current,
            [purpose]: { ...attachment, status: 'failed', error: message },
          }));
          setEvidenceError(message);
          return;
        }
      }

      const message = getApiErrorMessage(error);
      setEvidence((c) => ({
        ...c,
        [purpose]: { ...(c[purpose] ?? attachment), status: 'failed', error: message },
      }));
      setEvidenceError(message);
    } finally {
      uploadLocks.current.delete(purpose);
    }
  };

  const isPumpSetImageLocked = () => {
    const purpose: PolicyFilePurpose = 'PUMP_SET_IMAGE';
    const status = resolvedEvidence[purpose]?.status;
    return status === 'uploaded' || status === 'uploading';
  };

  const uploadPumpSetImage = (image: ImagePicker.ImagePickerAsset) =>
    uploadEvidenceImage('PUMP_SET_IMAGE', {
      uri: image.uri,
      name: image.fileName ?? 'pump-set.jpg',
      contentType: image.mimeType ?? 'image/jpeg',
      size: image.fileSize ?? 0,
      width: image.width,
      height: image.height,
    });

  const capturePumpSetImage = async () => {
    if (isPumpSetImageLocked()) return;
    setEvidenceError(null);

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setEvidenceError('Please allow camera access in device settings to capture the pump-set image.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });
      if (result.canceled) return;

      await uploadPumpSetImage(result.assets[0]);
    } catch (error) {
      setEvidenceError(getApiErrorMessage(error));
    }
  };

  const selectPumpSetImage = async () => {
    if (isPumpSetImageLocked()) return;
    setEvidenceError(null);

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setEvidenceError('Please allow photo library access in device settings to select the pump-set image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (result.canceled) return;

      await uploadPumpSetImage(result.assets[0]);
    } catch (error) {
      setEvidenceError(getApiErrorMessage(error));
    }
  };

  const createPayment = () => {
    if (!currentPolicy || paymentOrder.isPending) return;
    setPhonePeOrder(null);
    phonePeCheckout.reset();
    paymentOrder.mutate(currentPolicy.id);
  };

  const launchPhonePePayment = () => {
    if (!phonePeOrder || phonePeCheckout.isPending) return;
    phonePeCheckout.mutate(phonePeOrder);
  };

  const proceedToPayment = () => {
    setStep('payment');
    if (!phonePeOrder || payment?.status === 'FAILED') createPayment();
  };

  const confirmPayment = () => {
    if (!phonePeOrder || paymentStatusRefresh.isPending) return;
    paymentStatusRefresh.mutate();
  };

  const goBack = () => setStep(workflowSteps[Math.max(0, stepIndex - 1)].id);

  const handleInvoiceAction = async (invoice: Invoice, action: 'share' | 'download') => {
    if (invoiceAction) return;
    const targetPolicy = policyQuery.data ?? currentPolicy;
    if (!targetPolicy) {
      showToast('Policy details are still loading. Please try again.', 'info');
      return;
    }

    setInvoiceAction(action);
    try {
      const pdfFile = await createInvoicePdf(invoice, targetPolicy);
      if (action === 'share') {
        await shareInvoicePdf(pdfFile, invoice.invoiceNumber);
      } else {
        const downloaded = await downloadInvoicePdf(pdfFile, invoice.invoiceNumber);
        if (downloaded) {
          showToast('Invoice saved to your device.');
        }
      }
    } catch (error) {
      console.error(`Could not ${action} invoice PDF.`, error);
      showToast(
        action === 'share'
          ? 'Could not share the invoice. Please try again.'
          : 'Could not save the invoice. Please try again.',
        'error',
      );
    } finally {
      setInvoiceAction(null);
    }
  };

  return {
    router, step, stepIndex, setStep, loadingResumePolicy, scrollEnabled, setScrollEnabled,
    // farmer
    searchValue, setSearchValue, farmerForm, setFarmerForm, farmer, farmerSearch,
    farmerRegistration, canRegisterFarmer, chooseFarmer, registerFarmer,
    // system
    powerHp, setPowerHp, headMeters, setHeadMeters, selectedPlan, setSelectedPlan,
    plansQuery, pendingFarmerPolicies, resumePendingPolicy, policyCreation, policyUpdate,
    canCreatePolicy, isCompletingExisting, startPolicy,
    // evidence
    currentPolicy, evidence: resolvedEvidence, evidenceError, haveBothImages, uploadEvidenceImage,
    capturePumpSetImage, selectPumpSetImage, proceedToPayment, policyFilesQuery,
    // payment
    payment, phonePeOrder, paymentOrder, paymentStatusQuery, paymentStatusRefresh,
    phonePeCheckout, phonePeCheckoutResult, createPayment, launchPhonePePayment, confirmPayment,
    // complete
    policyQuery, invoiceQuery, invoiceAction, handleInvoiceAction,
    // nav
    goBack,
  };
}

export type WorkflowController = ReturnType<typeof useWorkflow>;
