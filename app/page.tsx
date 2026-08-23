"use client";

import React, { useState } from "react";
import { Header, WorkstationTab } from "@/components/Header";
import { PdfWorkstation } from "@/components/pdf/PdfWorkstation";
import { ImageWorkstation } from "@/components/image/ImageWorkstation";
import { Footer } from "@/components/Footer";
import {
  FileText,
  Image as ImageIcon,
  Minimize2,
  Maximize2,
  ShieldCheck,
  Zap,
  Sparkles,
  Layers,
} from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState<WorkstationTab>("pdf");

  return (
    <div className="flex-1 flex flex-col justify-between">
      {/* Top Sticky Header & Workstation Switcher */}
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* Dynamic Hero Sub-header */}
        <div className="mb-8 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-indigo-500/40 text-xs font-semibold text-slate-800 dark:text-indigo-200 mb-3 shadow-md shadow-indigo-500/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
            <span>Zero Server Latency • Powered by WebAssembly & Canvas Engine</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white dark:text-glow-white">
            {activeTab === "pdf" ? (
              <>
                Convert, Compress & Morph{" "}
                <span className="text-gradient">PDF Documents</span>
              </>
            ) : (
              <>
                Compress, Upscale & Compile{" "}
                <span className="text-gradient">Image Assets</span>
              </>
            )}
          </h2>

          <p className="mt-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {activeTab === "pdf"
              ? "Extract high-resolution JPG pages with ZIP packaging, or compress PDFs to strict target KB sizes without server uploads."
              : "Calibrate target image ranges (50KB–100KB), compile images into A4 PDFs, and upscale pixel dimensions with bicubic interpolation."}
          </p>
        </div>

        {/* Active Workstation Render */}
        <div className="w-full">
          {activeTab === "pdf" ? (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <PdfWorkstation />
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ImageWorkstation />
            </div>
          )}
        </div>

        {/* Feature Highlights Grid */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl glass-card border border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40 transition-all flex items-start gap-3.5 group">
            <div className="p-2.5 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 shrink-0 border border-indigo-500/30 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                High-DPI PDF Rendering
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Extract razor-sharp 1x/2x/3x (216 DPI) JPG pages and batch download as ZIP.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl glass-card border border-slate-200 dark:border-slate-800/80 hover:border-pink-500/40 transition-all flex items-start gap-3.5 group">
            <div className="p-2.5 rounded-xl bg-pink-500/10 dark:bg-pink-500/20 text-pink-600 dark:text-pink-300 shrink-0 border border-pink-500/30 group-hover:scale-105 transition-transform">
              <Minimize2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Target Range Compression
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Binary-search optimization strictly hits target constraints like 50KB–100KB.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl glass-card border border-slate-200 dark:border-slate-800/80 hover:border-cyan-500/40 transition-all flex items-start gap-3.5 group">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 shrink-0 border border-cyan-500/30 group-hover:scale-105 transition-transform">
              <Maximize2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                Bicubic Image Upscaler
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Expand dimensions up to 400% with aspect ratio lock and interactive split-slider.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl glass-card border border-slate-200 dark:border-slate-800/80 hover:border-emerald-500/40 transition-all flex items-start gap-3.5 group">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 shrink-0 border border-emerald-500/30 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                100% Client Privacy
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                Zero uploads to any cloud or backend server. Complete in-browser safety.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
