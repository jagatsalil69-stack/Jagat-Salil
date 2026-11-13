export const MERCHANT_UPI_ID = 'newway.atelier@okicici';
export const MERCHANT_UPI_NAME = 'NEW WAY Atelier';

export interface UpiPaymentUriParams {
  vpa?: string;
  payeeName?: string;
  amount: number;
  transactionNote?: string;
  transactionRef?: string;
}

export interface ParsedUpiQrResult {
  valid: boolean;
  upiUri: string;
  vpa: string;
  payeeName: string;
  amount: number | null;
  note: string;
  error?: string;
}

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/;
const UPI_UTR_REGEX = /^[A-Za-z0-9]{6,24}$/;

export function isValidUpiId(vpa: string): boolean {
  return UPI_VPA_REGEX.test(vpa.trim());
}

export function isValidUtr(utr: string): boolean {
  return UPI_UTR_REGEX.test(utr.trim());
}

export function buildUpiPaymentUri({
  vpa = MERCHANT_UPI_ID,
  payeeName = MERCHANT_UPI_NAME,
  amount,
  transactionNote = 'New Way Apparel Order',
  transactionRef,
}: UpiPaymentUriParams): string {
  const safeAmount = Math.max(1, Number.isFinite(amount) ? amount : 1).toFixed(2);
  const params = new URLSearchParams({
    pa: vpa,
    pn: payeeName,
    am: safeAmount,
    cu: 'INR',
    tn: transactionNote,
  });
  if (transactionRef) {
    params.set('tr', transactionRef);
  }
  return `upi://pay?${params.toString()}`;
}

export function generateDemoUpiReference(): string {
  const suffix = Math.floor(100000000 + Math.random() * 900000000);
  return `GPAY${suffix}`;
}

export function parseUpiQrPayload(rawText: string): ParsedUpiQrResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      valid: false,
      upiUri: '',
      vpa: '',
      payeeName: '',
      amount: null,
      note: '',
      error: 'Empty QR payload.',
    };
  }

  // Direct UPI VPA text (e.g. "customer@okicici")
  if (isValidUpiId(trimmed)) {
    const uri = buildUpiPaymentUri({
      vpa: trimmed,
      payeeName: 'UPI Verified Account',
      amount: 1,
    });
    return {
      valid: true,
      upiUri: uri,
      vpa: trimmed,
      payeeName: 'UPI Verified Account',
      amount: null,
      note: 'Direct UPI VPA scan',
    };
  }

  if (trimmed.toLowerCase().startsWith('upi://pay')) {
    const queryIndex = trimmed.indexOf('?');
    const queryString = queryIndex >= 0 ? trimmed.slice(queryIndex + 1) : '';
    const params = new URLSearchParams(queryString);
    const vpa = (params.get('pa') ?? '').trim();
    const payeeName = (params.get('pn') ?? 'UPI Merchant').trim();
    const amStr = params.get('am');
    const parsedAmount = amStr !== null && amStr !== '' ? Number(amStr) : null;
    const note = (params.get('tn') ?? '').trim();

    if (!isValidUpiId(vpa)) {
      return {
        valid: false,
        upiUri: trimmed,
        vpa,
        payeeName,
        amount: null,
        note,
        error: 'Scanned UPI QR does not contain a valid VPA address.',
      };
    }

    return {
      valid: true,
      upiUri: trimmed,
      vpa,
      payeeName,
      amount: parsedAmount !== null && Number.isFinite(parsedAmount) ? parsedAmount : null,
      note,
    };
  }

  return {
    valid: false,
    upiUri: trimmed,
    vpa: '',
    payeeName: '',
    amount: null,
    note: '',
    error: 'QR code is not a valid Google Pay / UPI payment code (expected upi://pay?... or VPA).',
  };
}
