import React, { useState } from 'react';
import { Download, FileText, X, ZoomIn, ZoomOut } from 'lucide-react';

interface PrescriptionPreviewModalProps {
  fileName?: string;
  fileUrl?: string;
  orderId?: string;
  customerName?: string;
  rxStatus?: string;
  onClose: () => void;
}

export function PrescriptionPreviewModal({
  fileName,
  fileUrl,
  orderId,
  customerName,
  rxStatus,
  onClose,
}: PrescriptionPreviewModalProps) {
  const [zoom, setZoom] = useState(1);

  if (!fileName && !fileUrl) return null;

  const isPdf =
    Boolean(fileUrl?.startsWith('data:application/pdf')) ||
    Boolean(fileName?.toLowerCase().endsWith('.pdf'));
  const isImage =
    Boolean(fileUrl?.startsWith('data:image/')) ||
    Boolean(fileUrl && !isPdf);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-display font-bold text-slate-900 truncate">
              Prescription Preview {orderId ? `· ${orderId}` : ''}
            </p>
            <p className="text-[11px] text-slate-500 font-mono truncate">
              {fileName || 'Uploaded_Prescription'}
              {customerName ? ` · ${customerName}` : ''}
              {rxStatus ? ` · ${rxStatus}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isImage && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono tabular-nums text-slate-600 w-10 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </>
            )}
            {fileUrl && (
              <a
                href={fileUrl}
                download={fileName || 'prescription'}
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70"
                title="Download prescription"
                aria-label="Download prescription"
              >
                <Download className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              aria-label="Close prescription preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 min-h-[320px] overflow-auto frame-scroll bg-slate-100 p-4 flex items-center justify-center">
          {isImage && fileUrl ? (
            <img
              src={fileUrl}
              alt={fileName || 'Uploaded prescription'}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="max-w-full max-h-[68vh] rounded-lg shadow-sm bg-white transition-transform object-contain"
            />
          ) : isPdf && fileUrl ? (
            <iframe
              src={fileUrl}
              title={fileName || 'Prescription PDF'}
              className="w-full h-[65vh] rounded-lg bg-white border border-slate-200"
            />
          ) : (
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 text-left space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <p className="text-sm font-display font-bold text-slate-900">
                    Dr. Ramesh Clinic · Demo Sample Rx
                  </p>
                  <p className="text-[11px] text-slate-500">Reg. No: TNMC-48219 · Adyar, Chennai</p>
                </div>
                <FileText className="w-6 h-6 text-brand shrink-0" />
              </div>
              <div className="text-xs text-slate-700 space-y-1">
                <p>
                  <span className="text-slate-500">Patient:</span>{' '}
                  <span className="font-medium">{customerName || 'Verified Patient'}</span>
                </p>
                <p>
                  <span className="text-slate-500">File:</span>{' '}
                  <span className="font-mono">{fileName}</span>
                </p>
              </div>
              <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                This is a pre-seeded sample order. Upload any real image (JPG/PNG) or PDF from the Customer portal to preview the actual file here on both Customer and Medical Store sides.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
