import * as Print from 'expo-print';
import { Directory, File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { formatDateTime as formatAppDateTime, theme } from '@/theme';
import type { Invoice, Policy } from '@/types';

const COLORS = {
  brand: theme.colors.primary.dark,
  primary: theme.colors.primary.main,
  accent: theme.colors.primary.focus,
  accentLight: theme.colors.primary.tint,
  surface: theme.colors.surface.subtle,
  border: theme.colors.border.default,
  muted: theme.colors.text.secondary,
  white: theme.colors.surface.default,
} as const;

export type InvoicePdf = {
  file: File;
  base64: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(value?: string): string {
  if (!value) return '—';
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const formatted = formatAppDateTime(value);
  return formatted === 'Not provided' ? '—' : formatted;
}

function formatMoney(value: number): string {
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function valueOrDash(value?: string | number | null): string {
  return value === undefined || value === null || value === '' ? '—' : String(value);
}

function toPaise(value: number | string | null | undefined): number {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function withInvoiceEnvironmentDefaults(invoice: Invoice): Invoice {
  const reverseCharge = process.env.EXPO_PUBLIC_INVOICE_REVERSE_CHARGE?.trim().toLowerCase();
  const configuredTerms = process.env.EXPO_PUBLIC_INVOICE_TERMS
    ?.split(/\r?\n/)
    .map((term) => term.trim())
    .filter(Boolean);

  return {
    ...invoice,
    supplierLegalName: invoice.supplierLegalName?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_LEGAL_NAME?.trim()
      || 'JB Solar',
    supplierGstin: invoice.supplierGstin?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_GSTIN?.trim()
      || '',
    supplierPan: invoice.supplierPan?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_PAN?.trim()
      || undefined,
    supplierAddress: invoice.supplierAddress?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_ADDRESS?.trim()
      || 'Address not configured',
    supplierMobile: invoice.supplierMobile?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_MOBILE?.trim()
      || invoice.vendorMobile
      || undefined,
    supplierEmail: invoice.supplierEmail?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_EMAIL?.trim()
      || invoice.vendorEmail
      || undefined,
    placeOfSupplyState: invoice.placeOfSupplyState?.trim()
      || process.env.EXPO_PUBLIC_INVOICE_PLACE_OF_SUPPLY_STATE?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_STATE?.trim()
      || 'Not configured',
    placeOfSupplyStateCode: invoice.placeOfSupplyStateCode?.trim()
      || process.env.EXPO_PUBLIC_INVOICE_PLACE_OF_SUPPLY_STATE_CODE?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_STATE_CODE?.trim()
      || '00',
    sacCode: invoice.sacCode?.trim()
      || process.env.EXPO_PUBLIC_INVOICE_SAC_CODE?.trim()
      || 'NOT PROVIDED',
    supportContact: invoice.supportContact?.trim()
      || process.env.EXPO_PUBLIC_SUPPLIER_SUPPORT?.trim()
      || undefined,
    authorizedSignatory: invoice.authorizedSignatory?.trim()
      || process.env.EXPO_PUBLIC_INVOICE_AUTHORIZED_SIGNATORY?.trim()
      || undefined,
    reverseCharge: invoice.reverseCharge ?? reverseCharge === 'true',
    terms: invoice.terms?.length ? invoice.terms : configuredTerms?.length ? configuredTerms : undefined,
  };
}

export function getInvoiceTaxBreakdown(invoice: Invoice) {
  const resolved = withInvoiceEnvironmentDefaults(invoice);
  const taxableItems = resolved.lineItems?.length
    ? resolved.lineItems
    : [{ quantity: 1, rate: resolved.amount, taxableValue: resolved.amount }];
  const taxablePaise = taxableItems.reduce((sum, item) => {
    const quantity = item.quantity ?? 1;
    const itemTaxablePaise = item.taxableValue !== undefined
      ? toPaise(item.taxableValue)
      : Math.round(quantity * toPaise(item.rate));
    return sum + itemTaxablePaise;
  }, 0);
  const gstPaise = toPaise(resolved.gstAmount);
  const totalPaise = toPaise(resolved.totalAmount);
  const intraState = Boolean(
    /^\d{2}/.test(resolved.supplierGstin ?? '')
    && resolved.supplierGstin?.slice(0, 2) === resolved.placeOfSupplyStateCode,
  );
  const cgstPaise = intraState ? Math.floor(gstPaise / 2) : 0;
  const sgstPaise = intraState ? gstPaise - cgstPaise : 0;

  return {
    taxablePaise,
    gstPaise,
    totalPaise,
    cgstPaise,
    sgstPaise,
    igstPaise: intraState ? 0 : gstPaise,
    roundOffPaise: totalPaise - taxablePaise - gstPaise,
    intraState,
  };
}

function belowTwenty(value: number): string {
  const words = [
    'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  return words[value] ?? '';
}

function belowHundred(value: number): string {
  if (value < 20) return belowTwenty(value);
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  return `${tens[Math.floor(value / 10)]}${value % 10 ? ` ${belowTwenty(value % 10)}` : ''}`;
}

function belowThousand(value: number): string {
  const hundreds = Math.floor(value / 100);
  const remainder = value % 100;
  return [
    hundreds ? `${belowTwenty(hundreds)} Hundred` : '',
    remainder ? belowHundred(remainder) : '',
  ].filter(Boolean).join(' ');
}

export function amountInWords(paise: number): string {
  const absolute = Math.abs(Math.round(paise));
  const rupees = Math.floor(absolute / 100);
  const cents = absolute % 100;
  const groups = [
    { value: Math.floor(rupees / 10_000_000), label: 'Crore' },
    { value: Math.floor((rupees % 10_000_000) / 100_000), label: 'Lakh' },
    { value: Math.floor((rupees % 100_000) / 1_000), label: 'Thousand' },
    { value: rupees % 1_000, label: '' },
  ];
  const rupeeWords = groups
    .filter((group) => group.value > 0)
    .map((group) => `${belowThousand(group.value)}${group.label ? ` ${group.label}` : ''}`)
    .join(' ') || 'Zero';
  return `Rupees ${rupeeWords}${cents ? ` and ${belowHundred(cents)} Paise` : ''} Only`;
}

export async function createInvoicePdf(invoice: Invoice, policy: Policy): Promise<InvoicePdf> {
  invoice = withInvoiceEnvironmentDefaults(invoice);
  const farmerName = invoice.farmerName || policy.farmerName;
  const planName = invoice.planName || policy.planName;
  const policyNumber = invoice.policyNumber || policy.policyNumber;
  const farmerAddress = invoice.farmerAddress || '';
  const coverageStart = invoice.policyStartDate || invoice.startDate || policy.startDate;
  const coverageEnd = invoice.policyEndDate || invoice.endDate || policy.endDate;
  const paymentReference = invoice.paymentNumber || invoice.paymentId || '—';
  const methodAndGateway = [invoice.paymentMethod, invoice.gateway].filter(Boolean).join(' / ');
  const sellerName = invoice.supplierLegalName || 'JB Solar';
  const tax = getInvoiceTaxBreakdown(invoice);
  const lineItems = invoice.lineItems?.length ? invoice.lineItems : [{
    description: `${planName || 'Policy plan'} - Policy premium`,
    subText: `Policy ${policyNumber}${invoice.durationMonths ? `  |  ${invoice.durationMonths} months cover` : ''}`,
    sacCode: invoice.sacCode,
    quantity: 1,
    rate: invoice.amount,
    taxableValue: invoice.amount,
  }];
  const paid = ['SUCCESS', 'PAID', 'CAPTURED', 'COMPLETED'].includes(invoice.paymentStatus.toUpperCase());
  const documentTitle = invoice.documentType === 'CREDIT_NOTE' ? 'CREDIT NOTE' : 'TAX INVOICE';
  const totalLabel = invoice.documentType === 'CREDIT_NOTE' ? 'TOTAL CREDIT' : paid ? 'TOTAL PAID' : 'TOTAL AMOUNT';
  const gstHalfRate = invoice.gstPercentage == null ? null : Number(invoice.gstPercentage) / 2;
  const gstFullRate = invoice.gstPercentage == null ? null : Number(invoice.gstPercentage);

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          @page { size: A4; margin: 18mm 16mm; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            color: ${COLORS.brand};
            font-family: Arial, Helvetica, sans-serif;
            font-size: 11px;
            line-height: 1.5;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .top-accent { height: 8px; background: ${COLORS.accent}; }
          .page { padding: 24px 28px; }
          .header, .invoice-meta, .parties, .summary, .payment {
            display: flex;
            justify-content: space-between;
            gap: 24px;
          }
          .header { align-items: flex-start; padding-bottom: 22px; border-bottom: 2px solid ${COLORS.brand}; }
          .brand { color: ${COLORS.brand}; font-size: 20px; font-weight: 800; letter-spacing: 1px; }
          .brand-subtitle { color: ${COLORS.muted}; font-size: 10px; margin-top: 3px; }
          .document-title { text-align: right; }
          h1 { color: ${COLORS.brand}; font-size: 23px; line-height: 1.2; margin: 0 0 5px; }
          .tax-label { color: ${COLORS.primary}; font-size: 10px; font-weight: 700; letter-spacing: 1px; }
          .invoice-meta { display: flex; flex-wrap: wrap; padding: 15px 0 18px; gap: 14px 20px; }
          .meta-item { flex: 1 1 28%; min-width: 120px; }
          .label, .section-title { color: ${COLORS.muted}; font-size: 9px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase; }
          .value { color: ${COLORS.brand}; font-size: 11px; font-weight: 700; margin-top: 3px; overflow-wrap: anywhere; }
          .parties { margin: 0 0 20px; }
          .party { flex: 1; min-width: 0; padding: 13px 15px; background: ${COLORS.surface}; border: 1px solid ${COLORS.border}; border-radius: 8px; }
          .section-title { color: ${COLORS.primary}; margin: 0 0 8px; }
          .party-name { color: ${COLORS.brand}; font-size: 13px; font-weight: 700; margin-bottom: 4px; }
          .party-line { color: ${COLORS.muted}; font-size: 10px; overflow-wrap: anywhere; }
          .coverage { border: 1px solid ${COLORS.border}; border-radius: 8px; margin-bottom: 20px; padding: 14px 15px; }
          .coverage-grid { display: flex; flex-wrap: wrap; gap: 12px 20px; margin-top: 10px; }
          .coverage-item { flex: 1 1 28%; min-width: 100px; }
          .tax-details { display: flex; flex-wrap: wrap; gap: 12px 20px; margin: 0 0 20px; padding: 13px 15px; background: ${COLORS.surface}; border: 1px solid ${COLORS.border}; border-radius: 8px; }
          .tax-item { flex: 1 1 28%; min-width: 120px; }
          table { width: 100%; border-collapse: collapse; margin: 0 0 16px; }
          th { padding: 8px 7px; background: ${COLORS.brand}; color: ${COLORS.white}; font-size: 8px; letter-spacing: .4px; text-align: left; text-transform: uppercase; }
          th:nth-last-child(-n+3), td:nth-last-child(-n+3) { text-align: right; }
          td { padding: 12px; border-bottom: 1px solid ${COLORS.border}; vertical-align: top; }
          .description { font-weight: 700; }
          .sub-description { color: ${COLORS.muted}; font-size: 9px; margin-top: 3px; }
          .amount { white-space: nowrap; }
          .summary { align-items: flex-start; justify-content: space-between; margin: 0 0 20px; gap: 20px; }
          .amount-words { flex: 1; min-width: 180px; }
          .totals { width: 270px; max-width: 54%; }
          .total-row { display: flex; justify-content: space-between; gap: 12px; padding: 5px 0; color: ${COLORS.muted}; }
          .grand-total { margin-top: 5px; padding: 11px 12px; color: ${COLORS.brand}; background: ${COLORS.accentLight}; border-radius: 6px; font-size: 14px; font-weight: 800; }
          .payment { align-items: flex-start; padding: 13px 15px; background: ${COLORS.surface}; border: 1px solid ${COLORS.border}; border-radius: 8px; }
          .payment-column { flex: 1; min-width: 0; }
          .terms { margin: 18px 0 0; padding: 12px 15px; border: 1px solid ${COLORS.border}; border-radius: 8px; }
          .terms-list { margin: 7px 0 0; padding-left: 18px; }
          .signatory { margin: 18px 0 0; text-align: right; color: ${COLORS.brand}; font-size: 10px; font-weight: 700; }
          .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid ${COLORS.border}; color: ${COLORS.muted}; font-size: 9px; text-align: center; }
          .footer strong { display: block; color: ${COLORS.primary}; font-size: 10px; margin-bottom: 3px; }
          @media print {
            .page { padding: 0; }
            .party, .coverage, .payment, .grand-total { break-inside: avoid; }
            .tax-details, .terms { break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="top-accent"></div>
        <main class="page">
          <header class="header">
            <div>
              <div class="brand">${escapeHtml(sellerName)}</div>
              <div class="brand-subtitle">Solar Pump Policy &amp; Service</div>
            </div>
            <div class="document-title">
              <h1>${documentTitle}</h1>
              <div class="tax-label">PAYMENT STATUS: ${escapeHtml(invoice.paymentStatus)}</div>
            </div>
          </header>

          <section class="invoice-meta">
            <div class="meta-item">
              <div class="label">Invoice number</div>
              <div class="value">${escapeHtml(invoice.invoiceNumber)}</div>
            </div>
            <div class="meta-item">
              <div class="label">Invoice date</div>
              <div class="value">${escapeHtml(formatDate(invoice.invoiceDate))}</div>
            </div>
            <div class="meta-item">
              <div class="label">Policy number</div>
              <div class="value">${escapeHtml(policyNumber)}</div>
            </div>
            <div class="meta-item">
              <div class="label">Place of supply</div>
              <div class="value">${escapeHtml(valueOrDash(invoice.placeOfSupplyState))} (${escapeHtml(valueOrDash(invoice.placeOfSupplyStateCode))})</div>
            </div>
            <div class="meta-item">
              <div class="label">Reverse charge</div>
              <div class="value">${invoice.reverseCharge ? 'Yes' : 'No'}</div>
            </div>
            ${invoice.documentType === 'CREDIT_NOTE' ? `
              <div class="meta-item">
                <div class="label">Original invoice</div>
                <div class="value">${escapeHtml(valueOrDash(invoice.originalInvoiceNumber))}</div>
              </div>
              <div class="meta-item">
                <div class="label">Original invoice date</div>
                <div class="value">${escapeHtml(formatDate(invoice.originalInvoiceDate))}</div>
              </div>
              <div class="meta-item">
                <div class="label">Credit note reason</div>
                <div class="value">${escapeHtml(valueOrDash(invoice.creditNoteReason))}</div>
              </div>
            ` : ''}
          </section>

          <section class="parties">
            <div class="party">
              <h2 class="section-title">Billed to</h2>
              <div class="party-name">${escapeHtml(farmerName)}</div>
              <div class="party-line">Customer ID: ${escapeHtml(valueOrDash(invoice.farmerCode || invoice.customerCode || policy.customerCode))}</div>
              <div class="party-line">Mobile: ${escapeHtml(valueOrDash(invoice.farmerMobile))}</div>
              ${invoice.customerGstin ? `<div class="party-line">GSTIN: ${escapeHtml(invoice.customerGstin.toUpperCase())}</div>` : ''}
              ${farmerAddress ? `<div class="party-line">${escapeHtml(farmerAddress)}</div>` : ''}
              <div class="party-line">State: ${escapeHtml(valueOrDash(invoice.placeOfSupplyState))} (${escapeHtml(valueOrDash(invoice.placeOfSupplyStateCode))})</div>
            </div>
            <div class="party">
              <h2 class="section-title">Issued by</h2>
              <div class="party-name">${escapeHtml(sellerName)}</div>
              <div class="party-line">GSTIN: ${escapeHtml(valueOrDash(invoice.supplierGstin?.toUpperCase()))}</div>
              ${invoice.supplierPan ? `<div class="party-line">PAN: ${escapeHtml(invoice.supplierPan.toUpperCase())}</div>` : ''}
              <div class="party-line">${escapeHtml(valueOrDash(invoice.supplierAddress))}</div>
              <div class="party-line">Mobile: ${escapeHtml(valueOrDash(invoice.supplierMobile || invoice.vendorMobile))}</div>
              <div class="party-line">Email: ${escapeHtml(valueOrDash(invoice.supplierEmail || invoice.vendorEmail))}</div>
              ${invoice.vendorName ? `<div class="party-line">Vendor: ${escapeHtml(invoice.vendorName)} · ${escapeHtml(valueOrDash(invoice.vendorCode))}</div>` : ''}
              ${invoice.supportContact ? `<div class="party-line">Support: ${escapeHtml(invoice.supportContact)}</div>` : ''}
            </div>
          </section>

          <section class="coverage">
            <h2 class="section-title">Policy &amp; system coverage</h2>
            <div class="coverage-grid">
              <div class="coverage-item"><div class="label">Plan</div><div class="value">${escapeHtml(planName)}</div></div>
              <div class="coverage-item"><div class="label">Plan code</div><div class="value">${escapeHtml(valueOrDash(invoice.planCode))}</div></div>
              <div class="coverage-item"><div class="label">Coverage period</div><div class="value">${escapeHtml(formatDate(coverageStart))} – ${escapeHtml(formatDate(coverageEnd))}</div></div>
              <div class="coverage-item"><div class="label">Duration</div><div class="value">${escapeHtml(valueOrDash(invoice.durationMonths ? `${invoice.durationMonths} months` : undefined))}</div></div>
              <div class="coverage-item"><div class="label">Pump capacity</div><div class="value">${escapeHtml(valueOrDash(invoice.pumpPowerHp ?? policy.pumpPowerHp))} HP</div></div>
              <div class="coverage-item"><div class="label">Motor head</div><div class="value">${escapeHtml(valueOrDash(invoice.motorHeadMeters ?? policy.motorHeadMeters))} m</div></div>
            </div>
          </section>

          <section class="tax-details">
            <div class="tax-item"><div class="label">Supplier GSTIN</div><div class="value">${escapeHtml(valueOrDash(invoice.supplierGstin))}</div></div>
            <div class="tax-item"><div class="label">SAC code</div><div class="value">${escapeHtml(valueOrDash(invoice.sacCode))}</div></div>
            <div class="tax-item"><div class="label">Place of supply</div><div class="value">${escapeHtml(valueOrDash(invoice.placeOfSupplyState))} (${escapeHtml(valueOrDash(invoice.placeOfSupplyStateCode))})</div></div>
          </section>

          <table>
            <thead>
              <tr><th>Description</th><th>SAC</th><th>Qty</th><th>Rate (₹)</th><th>Taxable value (₹)</th></tr>
            </thead>
            <tbody>
              ${lineItems.map((item) => {
                const quantity = item.quantity ?? 1;
                const taxablePaise = item.taxableValue !== undefined
                  ? toPaise(item.taxableValue)
                  : Math.round(quantity * toPaise(item.rate));
                return `<tr>
                  <td>
                    <div class="description">${escapeHtml(item.description)}</div>
                    ${item.subText ? `<div class="sub-description">${escapeHtml(item.subText)}</div>` : ''}
                  </td>
                  <td>${escapeHtml(valueOrDash(item.sacCode || invoice.sacCode))}</td>
                  <td>${escapeHtml(`${quantity}${item.unit ? ` ${item.unit}` : ''}`)}</td>
                  <td class="amount">${formatMoney(Number(item.rate))}</td>
                  <td class="amount">${formatMoney(taxablePaise / 100)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>

          <section class="summary">
            <div class="amount-words">
              <div class="label">Amount in words</div>
              <div class="value">${escapeHtml(amountInWords(tax.totalPaise))}</div>
            </div>
            <div class="totals">
              <div class="total-row"><span>Taxable amount</span><strong>${formatMoney(tax.taxablePaise / 100)}</strong></div>
              ${tax.intraState ? `
                <div class="total-row"><span>CGST${gstHalfRate !== null ? ` @ ${gstHalfRate}%` : ''}</span><strong>${formatMoney(tax.cgstPaise / 100)}</strong></div>
                <div class="total-row"><span>SGST${gstHalfRate !== null ? ` @ ${gstHalfRate}%` : ''}</span><strong>${formatMoney(tax.sgstPaise / 100)}</strong></div>
              ` : `
                <div class="total-row"><span>IGST${gstFullRate !== null ? ` @ ${gstFullRate}%` : ''}</span><strong>${formatMoney(tax.igstPaise / 100)}</strong></div>
              `}
              ${tax.roundOffPaise !== 0 ? `<div class="total-row"><span>Round off</span><strong>${formatMoney(tax.roundOffPaise / 100)}</strong></div>` : ''}
              <div class="total-row grand-total"><span>${totalLabel}</span><span>${formatMoney(tax.totalPaise / 100)}</span></div>
            </div>
          </section>

          <section class="payment">
            <div class="payment-column">
              <h2 class="section-title">Payment details</h2>
              <div class="label">Payment reference</div>
              <div class="value">${escapeHtml(paymentReference)}</div>
            </div>
            <div class="payment-column">
              <div class="label">Method / gateway</div>
              <div class="value">${escapeHtml(valueOrDash(methodAndGateway))}</div>
              <div class="label" style="margin-top:8px">Gateway order reference</div>
              <div class="value">${escapeHtml(valueOrDash(invoice.gatewayOrderId))}</div>
              <div class="label" style="margin-top:8px">Transaction reference</div>
              <div class="value">${escapeHtml(valueOrDash(invoice.gatewayPaymentId))}</div>
              <div class="label" style="margin-top:8px">Paid on</div>
              <div class="value">${escapeHtml(formatDateTime(invoice.paidAt))}</div>
            </div>
          </section>

          ${invoice.irn || invoice.ackNo || invoice.verificationUrl ? `
            <section class="tax-details" style="margin-top:16px">
              ${invoice.irn ? `<div class="tax-item"><div class="label">IRN</div><div class="value">${escapeHtml(invoice.irn)}</div></div>` : ''}
              ${invoice.ackNo || invoice.ackDate ? `<div class="tax-item"><div class="label">Acknowledgement</div><div class="value">${escapeHtml([invoice.ackNo, invoice.ackDate ? formatDateTime(invoice.ackDate) : ''].filter(Boolean).join(' · '))}</div></div>` : ''}
              ${invoice.verificationUrl ? `<div class="tax-item"><div class="label">Verify online</div><div class="value">${escapeHtml(invoice.verificationUrl)}</div></div>` : ''}
            </section>
          ` : ''}
          ${invoice.terms?.length ? `
            <section class="terms">
              <h2 class="section-title">Terms &amp; conditions</h2>
              <ol class="terms-list">${invoice.terms.map((term) => `<li>${escapeHtml(term)}</li>`).join('')}</ol>
            </section>
          ` : ''}
          <div class="signatory">${escapeHtml(valueOrDash(invoice.authorizedSignatory || 'Computer-generated invoice'))}</div>
          <footer class="footer">
            <strong>Thank you for choosing JB Solar.</strong>
            ${invoice.supportContact ? `Support: ${escapeHtml(invoice.supportContact)}<br />` : ''}
            This invoice is generated from the verified payment and policy records.
          </footer>
        </main>
      </body>
    </html>
  `;

  const { uri, base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!base64) {
    throw new Error('The generated invoice PDF did not contain file data.');
  }
  return { file: new File(uri), base64 };
}

export async function shareInvoicePdf(pdf: InvoicePdf, invoiceNumber: string): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('PDF sharing is unavailable on this device.');
  }
  await Sharing.shareAsync(pdf.file.uri, {
    mimeType: 'application/pdf',
    UTI: '.pdf',
    dialogTitle: `Invoice ${invoiceNumber}`,
  });
}

export async function downloadInvoicePdf(pdf: InvoicePdf, invoiceNumber: string): Promise<boolean> {
  let destination: Directory;
  try {
    destination = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('file picker was cancelled by the user')
    ) {
      return false;
    }
    throw error;
  }

  const safeInvoiceNumber = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_') || 'invoice';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const filename = `invoice-${safeInvoiceNumber}-${uniqueSuffix}.pdf`;
  const destinationFile = destination.createFile(filename, 'application/pdf');
  await destinationFile.write(pdf.base64, { encoding: 'base64' });
  return true;
}
