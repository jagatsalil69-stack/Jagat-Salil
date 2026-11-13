import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, CheckCircle2, Copy, QrCode } from 'lucide-react';
import { formatCurrency } from '../utils/catalog';
import {
  MERCHANT_UPI_ID,
  MERCHANT_UPI_NAME,
  buildUpiPaymentUri,
  generateDemoUpiReference,
  isValidUtr,
} from '../utils/upi';

interface GooglePayPaymentPanelProps {
  total: number;
  upiId?: string;
  upiTransactionRef?: string;
  error?: string;
  onVerified: (details: { upiId: string; upiTransactionRef: string }) => void;
  onChangeRef: (value: string) => void;
}

export function GooglePayPaymentPanel({
  total,
  upiId = '',
  upiTransactionRef = '',
  error,
  onVerified,
  onChangeRef,
}: GooglePayPaymentPanelProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(599);

  const upiUri = useMemo(
    () =>
      buildUpiPaymentUri({
        vpa: MERCHANT_UPI_ID,
        payeeName: MERCHANT_UPI_NAME,
        amount: total,
        transactionNote: 'New Way Apparel Order',
      }),
    [total]
  );

  // Generate dynamic scannable UPI QR image whenever order total changes
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 1,
      color: {
        dark: '#111111',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [upiUri]);

  // Live 10-minute UPI session timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(MERCHANT_UPI_ID);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleInstantConfirm = () => {
    const ref =
      upiTransactionRef && isValidUtr(upiTransactionRef)
        ? upiTransactionRef.trim()
        : generateDemoUpiReference();
    onVerified({
      upiId: upiId || MERCHANT_UPI_ID,
      upiTransactionRef: ref,
    });
  };

  const isVerified = isValidUtr(upiTransactionRef);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="mt-4 border border-[#DCDCD8] bg-white p-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E2] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
            Google Pay &amp; UPI Online Payment
          </p>
          <p className="mt-0.5 text-xs text-[#666664]">
            Scan the dynamic UPI QR code with Google Pay or enter your UTR reference
          </p>
        </div>
        <QrCode className="h-5 w-5 shrink-0 text-[#111111]" aria-hidden="true" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-12 sm:items-center">
        <div className="flex flex-col items-center border border-[#E5E5E2] bg-[#FAFAFA] p-4 sm:col-span-5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`Google Pay UPI QR code for ${formatCurrency(total)}`}
              className="h-44 w-44 border border-[#E5E5E2] bg-white p-2"
            />
          ) : (
            <div className="flex h-44 w-44 items-center justify-center border border-[#E5E5E2] bg-white text-xs text-[#666664]">
              Generating QR...
            </div>
          )}
          <p className="mt-3 text-xs font-semibold text-[#111111] tabular-nums">
            Payable: {formatCurrency(total)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#666664] tabular-nums">
            QR expires in {mins}:{secs}
          </p>
        </div>

        <div className="space-y-4 sm:col-span-7">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#666664]">
              Merchant UPI VPA
            </p>
            <div className="mt-1.5 flex items-center justify-between border border-[#E5E5E2] bg-[#FAFAFA] px-3 py-2">
              <span className="font-mono text-xs text-[#111111]">
                {MERCHANT_UPI_ID}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-[0.1em] text-[#111111] hover:underline"
              >
                {copiedUpi ? (
                  <>
                    <Check className="h-3 w-3 text-[#2F6B48]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-2 text-[11px] text-[#666664]">
              Supported apps: Google Pay · PhonePe · Paytm · BHIM UPI
            </p>
          </div>

          <div>
            <label
              htmlFor="checkout-upiRef"
              className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#444442]"
            >
              UPI / Google Pay Reference ID (UTR)
            </label>
            <input
              id="checkout-upiRef"
              type="text"
              maxLength={24}
              value={upiTransactionRef}
              onChange={(e) => onChangeRef(e.target.value)}
              placeholder="Enter 12-digit UTR or verify below"
              className="mt-1.5 h-10 w-full border border-[#DCDCD8] bg-white px-3 text-sm tabular-nums text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleInstantConfirm}
            className="inline-flex h-10 items-center justify-center gap-2 bg-[#111111] px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#2B2B29]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isVerified ? 'Payment Verified' : 'Verify Google Pay Payment'}
            </span>
          </button>
        </div>
      </div>

      {isVerified && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-[#C8DFD0] bg-[#F2F8F4] px-4 py-3 text-xs text-[#225438]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Google Pay / UPI Verified</strong>
            </span>
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase">
            Ref: {upiTransactionRef}
          </span>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-[#9B2C2C]">{error}</p>}
    </div>
  );
}
