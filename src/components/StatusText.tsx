import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
  Truck,
  Package,
  RefreshCw,
} from 'lucide-react';

interface StatusTextProps {
  label: string;
  compact?: boolean;
}

export function StatusText({ label, compact = false }: StatusTextProps) {
  const lower = label.toLowerCase();

  let toneClass = 'text-slate-600';
  let Icon = Clock;

  if (
    lower.includes('success') ||
    lower.includes('collected') ||
    lower.includes('delivered') ||
    lower.includes('received') ||
    lower.includes('approved') ||
    lower === 'active' ||
    lower === 'accepted'
  ) {
    toneClass = 'text-emerald-700';
    Icon = CheckCircle2;
  } else if (
    lower.includes('failed') ||
    lower.includes('rejected') ||
    lower.includes('blocked') ||
    lower.includes('expired') ||
    lower.includes('suspended')
  ) {
    toneClass = 'text-red-700';
    Icon = XCircle;
  } else if (
    lower.includes('low') ||
    lower.includes('near') ||
    lower.includes('clarification') ||
    lower.includes('pending') ||
    lower.includes('outstanding') ||
    lower.includes('pay on delivery')
  ) {
    toneClass = 'text-amber-700';
    Icon = lower.includes('low') || lower.includes('near') || lower.includes('clarification')
      ? AlertTriangle
      : Clock;
  } else if (lower.includes('dispatch') || lower.includes('out for delivery')) {
    toneClass = 'text-blue-700';
    Icon = Truck;
  } else if (lower.includes('packed') || lower.includes('preparing')) {
    toneClass = 'text-slate-700';
    Icon = Package;
  } else if (lower.includes('refund')) {
    toneClass = 'text-slate-700';
    Icon = RefreshCw;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
        compact ? 'text-[11px]' : 'text-xs'
      } ${toneClass}`}
    >
      <Icon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} strokeWidth={2} />
      <span>{label}</span>
    </span>
  );
}
