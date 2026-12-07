import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import enCommon from '@/locales/en/common.json';
import enAuth from '@/locales/en/auth.json';
import enErrors from '@/locales/en/errors.json';
import enValidation from '@/locales/en/validation.json';
import hiCommon from '@/locales/hi/common.json';
import hiAuth from '@/locales/hi/auth.json';
import hiErrors from '@/locales/hi/errors.json';
import hiValidation from '@/locales/hi/validation.json';
import mrCommon from '@/locales/mr/common.json';
import mrAuth from '@/locales/mr/auth.json';
import mrErrors from '@/locales/mr/errors.json';
import mrValidation from '@/locales/mr/validation.json';

export const localeResources = {
  en: { common: enCommon, auth: enAuth, errors: enErrors, validation: enValidation },
  hi: { common: hiCommon, auth: hiAuth, errors: hiErrors, validation: hiValidation },
  mr: { common: mrCommon, auth: mrAuth, errors: mrErrors, validation: mrValidation },
} as const;

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources: localeResources,
  lng: 'en',
  fallbackLng: 'en',
  defaultNS: 'common',
  ns: ['common', 'auth', 'errors', 'validation'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
