import React from 'react';
import {
  Battery,
  Lock,
  Maximize2,
  Minimize2,
  RotateCw,
  Signal,
  Wifi,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface MobileFrameProps {
  children: React.ReactNode;
  appLabel: string;
}

export function MobileFrame({ children, appLabel }: MobileFrameProps) {
  return (
    <div className="flex flex-col items-center justify-center py-2 select-none">
      <div className="relative flex items-center">
        {/* Left hardware buttons */}
        <div className="hidden sm:flex flex-col gap-2.5 -mr-[2px] z-0">
          <div className="w-[3px] h-7 rounded-l bg-slate-700" />
          <div className="w-[3px] h-12 rounded-l bg-slate-700" />
          <div className="w-[3px] h-12 rounded-l bg-slate-700" />
        </div>

        {/* Phone Outer Chassis */}
      
<div
  className="relative z-10
    w-[320px]
    max-w-[88vw]
    h-[700px]
    max-h-[calc(100vh-100px)]
    min-h-[560px]
    rounded-[42px]
    bg-[#14171D]
    p-[9px]
    shadow-[0_28px_70px_-18px_rgba(15,23,42,0.42),0_0_0_1px_rgba(255,255,255,0.12)_inset]"
  aria-label={`${appLabel} mobile application frame`}
>


          {/* Inner metallic rim */}
          <div className="relative w-full h-full rounded-[40px] bg-white overflow-hidden flex flex-col ring-1 ring-black/15 select-text">
            {/* iOS / Android Status Bar */}
            <div className="shrink-0 h-11 px-6 flex items-center justify-between bg-white text-slate-900 z-30 border-b border-slate-100/80">
              <span className="text-[12px] font-semibold tabular-nums tracking-tight">9:41</span>
              {/* Dynamic Island */}
              <div className="w-[96px] h-[24px] rounded-full bg-[#111317] flex items-center justify-end pr-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-[#1F2937] ring-1 ring-slate-700/80" />
              </div>
              <div className="flex items-center gap-1.5 text-slate-900">
                <Signal className="w-3.5 h-3.5" strokeWidth={2.2} />
                <Wifi className="w-3.5 h-3.5" strokeWidth={2.2} />
                <Battery className="w-4 h-4" strokeWidth={2.2} />
              </div>
            </div>

            {/* App Viewport */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#F7F8FA]">
              {children}
            </div>

            {/* Home Indicator */}
            <div className="shrink-0 h-5 bg-white flex items-center justify-center border-t border-slate-100/60">
              <div className="w-32 h-[4px] rounded-full bg-slate-900/20" />
            </div>
          </div>
        </div>

        {/* Right power button */}
        <div className="hidden sm:flex flex-col -ml-[2px] z-0">
          <div className="w-[3px] h-16 rounded-r bg-slate-700" />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        {appLabel} <span aria-hidden="true">·</span> Mobile App Frame (iOS & Android)
      </p>
    </div>
  );
}

interface MonitorFrameProps {
  children: React.ReactNode;
  url: string;
  portalLabel: string;
  expanded: boolean;
  onToggleExpand: () => void;
}

export function MonitorFrame({
  children,
  url,
  portalLabel,
  expanded,
  onToggleExpand,
}: MonitorFrameProps) {
  if (expanded) {
    return (
      <div className="w-full h-[calc(100vh-84px)] bg-white border-2 border-[#0E1014] rounded-xl overflow-hidden flex flex-col shadow-lg">
        <div className="shrink-0 h-10 px-3 bg-[#14171D] border-b border-black flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <ChevronLeft className="w-4 h-4" />
            <ChevronRight className="w-4 h-4" />
            <RotateCw className="w-3.5 h-3.5 ml-1" />
          </div>
          <div className="flex-1 max-w-xl h-7 px-3 rounded-md bg-[#0B0D11] border border-white/10 flex items-center gap-2 text-xs text-slate-200 font-mono truncate">
            <Lock className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{url}</span>
          </div>
          <button
            type="button"
            onClick={onToggleExpand}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Show Monitor
          </button>
        </div>
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1340px] mx-auto flex flex-col items-center py-1">
      {/* Monitor Display Housing — Matte Black */}
      <div
        className="w-full rounded-[22px] bg-[#0B0D11] p-[12px] pb-[14px] shadow-[0_32px_70px_-22px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.08)_inset]"
        aria-label={`${portalLabel} desktop website monitor frame`}
      >
        {/* Top bezel webcam */}
        <div className="flex items-center justify-center pb-2">
          <div className="w-2 h-2 rounded-full bg-[#1C2029] ring-1 ring-white/10" />
        </div>

        {/* Screen glass */}
        <div className="w-full h-[calc(100vh-222px)] min-h-[560px] max-h-[780px] rounded-[10px] bg-white overflow-hidden flex flex-col ring-1 ring-black/40">
          {/* Browser Chrome */}
          <div className="shrink-0 h-10 px-3.5 bg-[#14171D] border-b border-black/80 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
                <span className="w-2.5 h-2.5 rounded-full bg-white/20" />
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-slate-400">
                <ChevronLeft className="w-3.5 h-3.5" />
                <ChevronRight className="w-3.5 h-3.5" />
                <RotateCw className="w-3 h-3 ml-0.5" />
              </div>
            </div>

            <div className="flex-1 max-w-lg h-[26px] px-3 rounded-md bg-[#0B0D11] border border-white/10 flex items-center gap-2 text-[11px] text-slate-200 font-mono truncate">
              <Lock className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{url}</span>
            </div>

            <button
              type="button"
              onClick={onToggleExpand}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors whitespace-nowrap shrink-0"
              title="Expand viewport"
            >
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">Expand</span>
            </button>
          </div>

          {/* Website Content Viewport */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
            {children}
          </div>
        </div>
      </div>

      {/* Matte Black Monitor Stand */}
      <div className="w-full max-w-[1340px] flex flex-col items-center pointer-events-none select-none" aria-hidden="true">
        <div className="w-36 h-11 bg-gradient-to-b from-[#090B0E] via-[#1A1E26] to-[#0D0F14] shadow-inner [clip-path:polygon(12%_0%,88%_0%,100%_100%,0%_100%)]" />
        <div className="w-72 h-3 rounded-full bg-gradient-to-b from-[#1F242D] via-[#12151B] to-[#07080B] shadow-[0_8px_18px_rgba(0,0,0,0.42)] ring-1 ring-white/5" />
      </div>

      <p className="mt-2.5 text-xs text-slate-500">
        {portalLabel} <span aria-hidden="true">·</span> Desktop Monitor Frame (Web Portal)
      </p>
    </div>
  );
}
