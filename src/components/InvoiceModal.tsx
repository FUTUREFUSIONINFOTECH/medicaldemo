import React from 'react';
import { Printer, X } from 'lucide-react';
import { CustomerOrder, DistributorPurchaseOrder } from '../types/pharmacy';
import { formatINR } from '../context/PlatformContext';

interface InvoiceModalProps {
  customerOrder?: CustomerOrder | null;
  purchaseOrder?: DistributorPurchaseOrder | null;
  onClose: () => void;
}

export function InvoiceModal({ customerOrder, purchaseOrder, onClose }: InvoiceModalProps) {
  if (!customerOrder && !purchaseOrder) return null;

  const isCustomer = Boolean(customerOrder);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Action Header */}
        <div className="shrink-0 px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <h3 className="text-sm font-semibold text-slate-900">
            {isCustomer ? `Tax Invoice · ${customerOrder!.invoiceNo}` : `Wholesale Purchase Invoice · ${purchaseOrder!.invoiceNo}`}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-brand hover:bg-brand-dark rounded-lg transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 transition-colors"
              aria-label="Close invoice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Body */}
        <div id="printable-invoice" className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-lg font-display font-bold text-slate-900">
                {isCustomer ? customerOrder!.storeName : purchaseOrder!.distributorName}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {isCustomer
                  ? '42, LB Road, Adyar, Chennai 600020'
                  : 'Plot 18, Pharma Logistics Park, Ambattur, Chennai 600058'}
              </p>
              <p className="text-xs text-slate-500 font-mono mt-1">
                {isCustomer
                  ? 'GSTIN: 33AABCA4512F1Z5 · DL: TN/CHN/20B-21B/2024/08412'
                  : 'GSTIN: 33AAECA9081K1Z1 · DL: TN/WH/20B-21B/2023/00451'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Invoice Number</p>
              <p className="font-mono font-semibold text-slate-900">
                {isCustomer ? customerOrder!.invoiceNo : purchaseOrder!.invoiceNo}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {isCustomer && customerOrder!.orderType === 'COUNTER' ? 'Counter Bill Ref: ' : 'Order Ref: '}
                <span className="font-mono text-slate-700">{isCustomer ? customerOrder!.id : purchaseOrder!.id}</span>
              </p>
              <p className="text-xs text-slate-500">
                Date: <span className="tabular-nums">{isCustomer ? customerOrder!.createdAt : purchaseOrder!.createdAt}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500 font-medium mb-1">
                {isCustomer && customerOrder!.orderType === 'COUNTER'
                  ? 'Billed To (Counter Sale · Walk-in)'
                  : 'Billed To'}
              </p>
              <p className="font-semibold text-slate-900 text-sm">
                {isCustomer ? customerOrder!.customerName : purchaseOrder!.storeName}
              </p>
              <p className="text-slate-600 mt-0.5">
                {isCustomer ? customerOrder!.deliveryAddress : purchaseOrder!.storeAddress}
              </p>
              {isCustomer && customerOrder!.doctorName && (
                <p className="text-slate-600 mt-0.5">
                  Doctor / Rx: <span className="font-medium text-slate-800">{customerOrder!.doctorName}</span>
                </p>
              )}
              {isCustomer && <p className="text-slate-500 mt-0.5 font-mono">{customerOrder!.customerPhone}</p>}
            </div>
            <div className="sm:text-right">
              <p className="text-slate-500 font-medium mb-1">Payment Details</p>
              <p className="font-semibold text-slate-900">
                {isCustomer
                  ? `${customerOrder!.paymentMethod === 'ONLINE' ? 'Online Payment' : 'Cash on Delivery'} (${customerOrder!.paymentChannel || 'Cash'})`
                  : `${purchaseOrder!.paymentMethod === 'ONLINE' ? 'Online Payment' : purchaseOrder!.paymentMethod === 'POD' ? 'Pay on Delivery' : 'Pending Selection'}${purchaseOrder!.paymentChannel ? ` (${purchaseOrder!.paymentChannel})` : ''}`}
              </p>
              <p className="text-slate-600 mt-0.5">
                Status: {isCustomer ? customerOrder!.paymentStatus : purchaseOrder!.paymentStatus}
              </p>
              {(isCustomer ? customerOrder!.transactionId : purchaseOrder!.transactionId) && (
                <p className="text-slate-500 font-mono mt-0.5">
                  Txn ID: {isCustomer ? customerOrder!.transactionId : purchaseOrder!.transactionId}
                </p>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="text-left font-medium px-3 py-2.5">Medicine</th>
                  <th className="text-left font-medium px-3 py-2.5">HSN / Batch</th>
                  <th className="text-right font-medium px-3 py-2.5">Qty</th>
                  <th className="text-right font-medium px-3 py-2.5">Rate</th>
                  <th className="text-right font-medium px-3 py-2.5">GST</th>
                  <th className="text-right font-medium px-3 py-2.5">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isCustomer
                  ? customerOrder!.items.map((it) => (
                      <tr key={`${it.medicineId}-${it.batchNumber}`}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">{it.name}</p>
                          <p className="text-[11px] text-slate-500">{it.packSize}</p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">
                          {it.hsnCode} · {it.batchNumber}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{it.qty}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(it.unitPrice)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{it.gstPercent}%</td>
                        <td className="px-3 py-2.5 text-right font-medium tabular-nums text-slate-900">
                          {formatINR(it.unitPrice * it.qty)}
                        </td>
                      </tr>
                    ))
                  : purchaseOrder!.items.map((it) => (
                      <tr key={`${it.medicineId}-${it.batchNumber}`}>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-900">{it.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {it.packSize} · Exp {it.expiryDate}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">
                          {it.hsnCode} · {it.batchNumber}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">
                          {it.qty} {it.freeQty > 0 ? `(+${it.freeQty} free)` : ''}
                        </td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(it.unitPrice)}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{it.gstPercent}%</td>
                        <td className="px-3 py-2.5 text-right font-medium tabular-nums text-slate-900">
                          {formatINR(it.unitPrice * it.qty)}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-mono">
                  {formatINR(isCustomer ? customerOrder!.subtotal : purchaseOrder!.subtotal)}
                </span>
              </div>
              {isCustomer && customerOrder!.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount Applied</span>
                  <span className="tabular-nums font-mono">-{formatINR(customerOrder!.discount)}</span>
                </div>
              )}
              {isCustomer && (
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Charges</span>
                  <span className="tabular-nums font-mono">
                    {customerOrder!.deliveryFee === 0 ? 'Free' : formatINR(customerOrder!.deliveryFee)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Applicable GST (CGST + SGST)</span>
                <span className="tabular-nums font-mono">
                  {formatINR(isCustomer ? customerOrder!.taxAmount : purchaseOrder!.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="tabular-nums font-mono">
                  {formatINR(isCustomer ? customerOrder!.totalAmount : purchaseOrder!.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Staff Attribution & Accountability Footer */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-600">
            {isCustomer ? (
              <>
                <div>
                  <span className="text-slate-400">Billed / Accepted By:</span>{' '}
                  <span className="font-medium text-slate-900">
                    {customerOrder!.billedBy || 'Pending Store Acceptance'}
                  </span>
                </div>
                {customerOrder!.rxRequired && (
                  <div>
                    <span className="text-slate-400">Rx Verified By:</span>{' '}
                    <span className="font-medium text-slate-900">
                      {customerOrder!.rxVerifiedBy || 'Pending Pharmacist Review'}
                    </span>
                  </div>
                )}
                {customerOrder!.packedBy && (
                  <div>
                    <span className="text-slate-400">Packed By:</span>{' '}
                    <span className="font-medium text-slate-900">{customerOrder!.packedBy}</span>
                  </div>
                )}
                {customerOrder!.codCollectedBy && (
                  <div>
                    <span className="text-slate-400">COD Collected By:</span>{' '}
                    <span className="font-medium text-slate-900">{customerOrder!.codCollectedBy}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <span className="text-slate-400">PO Created By (Store):</span>{' '}
                  <span className="font-medium text-slate-900">
                    {purchaseOrder!.createdByStaff || purchaseOrder!.storeName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Handled By (Distributor):</span>{' '}
                  <span className="font-medium text-slate-900">
                    {purchaseOrder!.handledByStaff || 'Pending Acceptance'}
                  </span>
                </div>
                {purchaseOrder!.dispatchedByStaff && (
                  <div>
                    <span className="text-slate-400">Dispatched By:</span>{' '}
                    <span className="font-medium text-slate-900">{purchaseOrder!.dispatchedByStaff}</span>
                  </div>
                )}
                {purchaseOrder!.podCollectedByStaff && (
                  <div>
                    <span className="text-slate-400">POD Collected By:</span>{' '}
                    <span className="font-medium text-slate-900">{purchaseOrder!.podCollectedByStaff}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
