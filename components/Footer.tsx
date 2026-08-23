"use client";

import React from "react";
import { ShieldCheck, Zap, Lock, Cpu, Sparkles } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="w-full mt-16 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-950/70 backdrop-blur-xl py-10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-between gap-6 text-center sm:text-left sm:flex-row">
        {/* Left: Privacy Statement */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
            <ShieldCheck className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
          </div>
          <div>
            <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              100% Client-Side Processing Architecture
            </h5>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
              Documents and photos never leave your device. Zero server uploads, zero latency.
            </p>
          </div>
        </div>

        {/* Right: Technology Stack Badges */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 text-[10px] font-mono text-slate-600 dark:text-slate-300">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
            pdfjs-dist
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
            pdf-lib
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
            jspdf
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
            jszip
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
            canvas-2d
          </span>
        </div>
      </div>
    </footer>
  );
};
