import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Loader2, AlertCircle } from 'lucide-react';
import { supabaseService } from '../utils/supabaseClient';

interface Props {
  paymentId?: string;
  receiptUrl?: string;
  title?: string;
  maxHeightClass?: string;
  onLoadedReceipt?: (paymentId: string, receiptUrl: string) => void;
}

// Caché en memoria de la sesión para evitar descargar el mismo comprobante varias veces
const receiptMemoryCache = new Map<string, string>();

const isPdfDataOrUrl = (url: string): boolean => {
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('data:application/pdf') ||
    lower.endsWith('.pdf') ||
    lower.includes('.pdf?')
  );
};

const dataUrlToBlob = (dataUrl: string): Blob | null => {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
    const bstr = atob(parts[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], { type: mime });
  } catch {
    return null;
  }
};

export const ReceiptMediaViewer: React.FC<Props> = ({
  paymentId,
  receiptUrl: initialReceiptUrl,
  title = 'Comprobante bancario',
  maxHeightClass = 'max-h-[380px]',
  onLoadedReceipt,
}) => {
  const cached = paymentId ? receiptMemoryCache.get(paymentId) : undefined;
  const [resolvedUrl, setResolvedUrl] = useState<string>(initialReceiptUrl || cached || '');
  const [loading, setLoading] = useState<boolean>(!initialReceiptUrl && !cached && Boolean(paymentId));
  const [error, setError] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const direct = initialReceiptUrl || (paymentId ? receiptMemoryCache.get(paymentId) : '') || '';
    if (direct) {
      setResolvedUrl(direct);
      setLoading(false);
      setError(null);
      return;
    }

    if (!paymentId) {
      setResolvedUrl('');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    supabaseService.fetchPaymentReceipt(paymentId).then((res) => {
      if (!active) return;
      if (res.receiptUrl) {
        receiptMemoryCache.set(paymentId, res.receiptUrl);
        setResolvedUrl(res.receiptUrl);
        if (onLoadedReceipt) {
          onLoadedReceipt(paymentId, res.receiptUrl);
        }
      } else {
        setError(res.error || 'No se encontró archivo adjunto para este comprobante.');
      }
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [paymentId, initialReceiptUrl]);

  const isPdf = Boolean(resolvedUrl && isPdfDataOrUrl(resolvedUrl));

  useEffect(() => {
    if (!isPdf || !resolvedUrl) {
      setPdfBlobUrl(null);
      return;
    }
    if (!resolvedUrl.startsWith('data:')) {
      setPdfBlobUrl(resolvedUrl);
      return;
    }
    const blob = dataUrlToBlob(resolvedUrl);
    if (!blob) {
      setPdfBlobUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(blob);
    setPdfBlobUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [isPdf, resolvedUrl]);

  const handleDownloadPdf = () => {
    if (!pdfBlobUrl && !resolvedUrl) return;
    const a = document.createElement('a');
    a.href = pdfBlobUrl || resolvedUrl;
    a.download = `${title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (loading) {
    return (
      <div className={`rounded-xl bg-neutral-100 border border-neutral-200 min-h-[220px] flex flex-col items-center justify-center gap-2 text-xs text-neutral-500 p-6`}>
        <Loader2 className="w-6 h-6 animate-spin text-[#363435]" />
        <span className="font-semibold">Cargando comprobante desde el servidor...</span>
      </div>
    );
  }

  if (error || !resolvedUrl) {
    return (
      <div className="rounded-xl bg-neutral-50 border border-neutral-200 min-h-[180px] flex flex-col items-center justify-center gap-2 text-xs text-neutral-500 p-6 text-center">
        <AlertCircle className="w-6 h-6 text-amber-500" />
        <span className="font-semibold text-neutral-700">
          {error || 'Este registro no tiene archivo de comprobante adjunto.'}
        </span>
      </div>
    );
  }

  if (isPdf) {
    return (
      <div className="rounded-xl overflow-hidden bg-neutral-50 border border-neutral-200 space-y-2 p-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
            <FileText className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Comprobante en formato PDF</span>
          </div>
          <div className="flex items-center gap-1.5">
            {pdfBlobUrl && (
              <a
                href={pdfBlobUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-800 text-[11px] font-bold inline-flex items-center gap-1 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-2.5 py-1.5 rounded-lg bg-[#363435] hover:bg-black text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Descargar</span>
            </button>
          </div>
        </div>
        {pdfBlobUrl && (
          <iframe
            src={pdfBlobUrl}
            title={title}
            className="w-full h-[320px] rounded-lg border border-neutral-200 bg-white"
          />
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-xl overflow-hidden bg-neutral-900 ${maxHeightClass} flex items-center justify-center border border-neutral-200`}>
      <img
        src={resolvedUrl}
        alt={title}
        className="max-h-[360px] w-full object-contain"
      />
    </div>
  );
};
