import React, { useState } from 'react';
import {
  Building2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { OnlineChannel } from '../types/pharmacy';
import { formatINR } from '../context/PlatformContext';

interface PaymentGatewayModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  amount: number;
  onClose: () => void;
  onComplete: (channel: OnlineChannel, succeeded: boolean) => void;
}

const CHANNELS: { id: OnlineChannel; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'UPI', label: 'UPI', hint: 'GPay, PhonePe, Paytm, BHIM', icon: Smartphone },
  { id: 'Debit Card', label: 'Debit Card', hint: 'Visa, Mastercard, RuPay', icon: CreditCard },
  { id: 'Credit Card', label: 'Credit Card', hint: 'Instant gateway verification', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', hint: 'HDFC, ICICI, SBI, Axis', icon: Building2 },
  { id: 'Wallet', label: 'Payment Wallet', hint: 'Amazon Pay, Mobikwik', icon: Wallet },
];

export function PaymentGatewayModal({
  open,
  title,
  subtitle,
  amount,
  onClose,
  onComplete,
}: PaymentGatewayModalProps) {
  const [channel, setChannel] = useState<OnlineChannel>('UPI');
  const [upiId, setUpiId] = useState('karthik@okhdfcbank');
  const [bank, setBank] = useState('HDFC Bank Corporate / Retail');
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handlePay = (succeeded: boolean) => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      onComplete(channel, succeeded);
    }, 650);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-brand text-white px-5 py-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-white/80 font-medium">{subtitle}</p>
            <h3 className="text-base font-semibold mt-0.5">{title}</h3>
            <p className="text-2xl font-bold tabular-nums mt-1">{formatINR(amount)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
            aria-label="Close payment gateway"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">Select payment method</p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {CHANNELS.map((c) => {
                const Icon = c.icon;
                const active = channel === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChannel(c.id)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left transition-colors ${
                      active ? 'bg-brand-soft' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? 'text-brand' : 'text-slate-400'}`} />
                      <div>
                        <p className={`text-sm font-medium ${active ? 'text-brand-text' : 'text-slate-900'}`}>
                          {c.label}
                        </p>
                        <p className="text-[11px] text-slate-500">{c.hint}</p>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        active ? 'border-brand' : 'border-slate-300'
                      }`}
                    >
                      {active && <div className="w-2 h-2 rounded-full bg-brand" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {channel === 'UPI' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">UPI ID</label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-brand font-mono"
                placeholder="name@upi"
              />
            </div>
          )}

          {(channel === 'Debit Card' || channel === 'Credit Card') && (
            <div className="space-y-2.5">
              <div className="h-10 px-3 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between text-xs font-mono text-slate-600">
                <span>4532 •••• •••• 8819</span>
                <span>Tokenized (No raw card stored)</span>
              </div>
            </div>
          )}

          {channel === 'Net Banking' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Bank</label>
              <select
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full h-10 px-3 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-brand"
              >
                <option>HDFC Bank Corporate / Retail</option>
                <option>ICICI Bank</option>
                <option>State Bank of India</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-4 h-4 text-brand shrink-0" />
            <span>Server-side webhook verification & idempotent transaction ID enabled.</span>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={processing}
              onClick={() => handlePay(true)}
              className="w-full h-11 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              {processing ? 'Verifying Transaction...' : `Pay ${formatINR(amount)}`}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={() => handlePay(false)}
              className="w-full h-9 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors"
            >
              Simulate Failed Transaction (Demo Test)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
