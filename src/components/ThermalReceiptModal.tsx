import React from 'react';
import { Printer, X } from 'lucide-react';
import { CustomerOrder } from '../types/pharmacy';
import { formatINR } from '../context/PlatformContext';

interface ThermalReceiptModalProps {
  order: CustomerOrder | null;
  onClose: () => void;
}

export function ThermalReceiptModal({ order, onClose }: ThermalReceiptModalProps) {
  if (!order) return null;

  const mrpTotal = order.items.reduce((s, it) => s + it.mrp * it.qty, 0);
  const savings = Math.max(0, Number((mrpTotal - order.subtotal + order.discount).toFixed(2)));
  const halfTax = Number((order.taxAmount / 2).toFixed(2));
  const rawTotal = order.subtotal - order.discount + order.taxAmount;
  const roundDiff = Number((order.totalAmount - rawTotal).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="shrink-0 px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-800">80mm Thermal Receipt</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-[11px] font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
              aria-label="Close thermal receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Receipt Paper */}
        <div
          id="printable-invoice"
          className="flex-1 overflow-y-auto frame-scroll p-5 font-mono text-[11px] text-slate-900 leading-relaxed bg-white"
        >
          <div className="text-center border-b border-dashed border-slate-400 pb-3">
            <p className="text-sm font-bold tracking-tight uppercase">{order.storeName}</p>
            <p className="text-[10px] text-slate-600">42, LB Road, Adyar, Chennai 600020</p>
            <p className="text-[10px] text-slate-600">GSTIN: 33AABCA4512F1Z5</p>
            <p className="text-[10px] text-slate-600">DL: TN/CHN/20B/08412</p>
            <p className="text-[10px] font-bold mt-1.5 tracking-widest uppercase">
              {order.refundStatus === 'Completed' ? '*** REFUND RECEIPT ***' : 'TAX INVOICE · COUNTER SALE'}
            </p>
          </div>

          <div className="py-2.5 border-b border-dashed border-slate-400 space-y-0.5 text-[10px]">
            <div className="flex justify-between">
              <span>Bill No:</span>
              <span className="font-semibold">{order.invoiceNo}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span className="tabular-nums">{order.createdAt}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span className="truncate max-w-[180px] text-right">{order.customerName}</span>
            </div>
            {order.customerPhone && order.customerPhone !== 'Counter Sale' && (
              <div className="flex justify-between">
                <span>Mobile:</span>
                <span>{order.customerPhone}</span>
              </div>
            )}
            {order.doctorName && (
              <div className="flex justify-between">
                <span>Doctor:</span>
                <span className="truncate max-w-[180px] text-right">{order.doctorName}</span>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="py-2.5 border-b border-dashed border-slate-400">
            <div className="grid grid-cols-12 text-[10px] font-bold border-b border-slate-300 pb-1 mb-1.5">
              <span className="col-span-6">ITEM / BATCH</span>
              <span className="col-span-2 text-right">QTY</span>
              <span className="col-span-4 text-right">AMT</span>
            </div>
            <div className="space-y-1.5">
              {order.items.map((it) => (
                <div key={`${it.medicineId}-${it.batchNumber}`} className="text-[10px]">
                  <div className="grid grid-cols-12">
                    <span className="col-span-6 font-semibold truncate pr-1">{it.name}</span>
                    <span className="col-span-2 text-right tabular-nums">{it.qty}</span>
                    <span className="col-span-4 text-right tabular-nums">
                      {formatINR(it.unitPrice * it.qty)}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-500">
                    B:{it.batchNumber} · HSN:{it.hsnCode} · GST:{it.gstPercent}% · MRP:{formatINR(it.mrp)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="py-2.5 border-b border-dashed border-slate-400 space-y-0.5 text-[10px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatINR(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between">
                <span>Discount</span>
                <span className="tabular-nums">-{formatINR(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>CGST</span>
              <span className="tabular-nums">{formatINR(halfTax)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>SGST</span>
              <span className="tabular-nums">{formatINR(halfTax)}</span>
            </div>
            {roundDiff !== 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Round Off</span>
                <span className="tabular-nums">
                  {roundDiff > 0 ? `+${roundDiff.toFixed(2)}` : roundDiff.toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-xs font-bold pt-1.5 border-t border-slate-300 mt-1">
              <span>NET PAYABLE</span>
              <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
            {savings > 0 && (
              <p className="text-[10px] text-center font-semibold text-emerald-700 pt-1">
                You saved {formatINR(savings)} on MRP!
              </p>
            )}
          </div>

          {/* Payment & Staff Attribution */}
          <div className="pt-2.5 space-y-0.5 text-[10px] text-slate-600">
            <div className="flex justify-between">
              <span>Payment:</span>
              <span className="text-slate-900 font-semibold">
                {order.deliveryAddress.includes('Split')
                  ? 'Split (Cash+UPI)'
                  : order.paymentChannel}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Status:</span>
              <span className="text-slate-900">{order.paymentStatus}</span>
            </div>
            <div className="flex justify-between">
              <span>Billed By:</span>
              <span className="text-slate-900 font-semibold truncate max-w-[190px] text-right">
                {order.billedBy || 'Store Staff'}
              </span>
            </div>
            <p className="text-[9px] text-center text-slate-500 pt-3 border-t border-dashed border-slate-300 mt-2">
              Medicines verified before handover. Get well soon!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
