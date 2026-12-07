import PhonePePaymentSDK from 'react-native-phonepe-pg';
import { Platform } from 'react-native';

import type { PhonePeOrder } from '@/types';

export type PhonePeCheckoutResult = {
  status: 'SUCCESS' | 'FAILURE' | 'INTERRUPTED';
  error?: string;
};

export class PhonePeConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PhonePeConfigurationError';
  }
}

function hasCompleteOrder(order: unknown): order is PhonePeOrder {
  return Boolean(
    order &&
      typeof order === 'object' &&
      'paymentNumber' in order &&
      'merchantId' in order &&
      'orderId' in order &&
      'token' in order &&
      [order.paymentNumber, order.merchantId, order.orderId, order.token].every(
        (value) => typeof value === 'string' && value.trim().length > 0,
      ),
  );
}

export function assertPhonePeReady(order?: unknown): void {
  if (Platform.OS === 'web') {
    throw new PhonePeConfigurationError(
      'PhonePe payments are available only in the JB Solar Android or iOS app.',
    );
  }
  if (!PhonePePaymentSDK) {
    throw new PhonePeConfigurationError(
      'PhonePe is not included in this app build. Install the JB Solar development or production app to collect payment.',
    );
  }
  getPhonePeEnvironment();
  if (order !== undefined && !hasCompleteOrder(order)) {
    throw new PhonePeConfigurationError(
      'Payment setup is incomplete. Contact your administrator before collecting payment.',
    );
  }
}

function normalizeCheckoutResult(value: unknown): PhonePeCheckoutResult {
  if (typeof value !== 'object' || value === null || !('status' in value)) {
    throw new Error('PhonePe returned an unexpected checkout response.');
  }

  const nativeStatus = value.status;
  const status = nativeStatus === 'INTERUPTED' ? 'INTERRUPTED' : nativeStatus;
  if (status !== 'SUCCESS' && status !== 'FAILURE' && status !== 'INTERRUPTED') {
    throw new Error('PhonePe returned an unexpected checkout response.');
  }

  const error = 'error' in value && typeof value.error === 'string' ? value.error : undefined;
  return { status, ...(error ? { error } : {}) };
}

function getPhonePeEnvironment(): 'SANDBOX' | 'PRODUCTION' {
  const configuredEnvironment = process.env.EXPO_PUBLIC_PHONEPE_ENV?.trim().toUpperCase();
  if (!configuredEnvironment) {
    if (__DEV__) return 'SANDBOX';
    throw new PhonePeConfigurationError(
      'Payment setup is incomplete. Contact your administrator before collecting payment.',
    );
  }

  const environment = configuredEnvironment;
  if (environment !== 'SANDBOX' && environment !== 'PRODUCTION') {
    throw new PhonePeConfigurationError(
      'Payment setup is incomplete. Contact your administrator before collecting payment.',
    );
  }
  return environment;
}

export async function startPhonePeCheckout(order: PhonePeOrder): Promise<PhonePeCheckoutResult> {
  assertPhonePeReady(order);
  const environment = getPhonePeEnvironment();
  const flowId = order.paymentNumber.replace(/[^a-zA-Z0-9]/g, '');

  const initialized: unknown = await PhonePePaymentSDK.init(
    environment,
    order.merchantId,
    flowId,
    false,
  );
  if (initialized !== true) {
    throw new Error('PhonePe SDK could not initialize. Check the PhonePe environment and merchant configuration.');
  }

  const result: unknown = await PhonePePaymentSDK.startTransaction(
    JSON.stringify({
      orderId: order.orderId,
      merchantId: order.merchantId,
      token: order.token,
      paymentMode: { type: 'PAY_PAGE' },
    }),
    Platform.OS === 'ios' ? 'jbsolarapp' : null,
  );

  return normalizeCheckoutResult(result);
}
