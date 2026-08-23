"use client";

import React from "react";
import { FileText, Image as ImageIcon, ShieldCheck, Sparkles, Cpu } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export type WorkstationTab = "pdf" | "image";

interface HeaderProps {
  activeTab: WorkstationTab;
  onTabChange: (tab: WorkstationTab) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  return (
    <header className="w-full border-b border-slate-200/80 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-950/80 sticky top-0 z-40 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-[2px] shadow-lg shadow-indigo-500/30">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Cpu className="w-5 h-5 text-indigo-400 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-gradient">
                DocuMorph Studio
              </h1>
              <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 dark:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40 shadow-sm">
                <Sparkles className="w-2.5 h-2.5" /> v2.0
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 hidden sm:block">
              High-Precision Client-Side PDF & Image Transformation Engine
            </p>
          </div>
        </div>

        {/* Center: Dual-Tab Switcher */}
        <div className="flex items-center p-1 rounded-2xl glass-panel shadow-inner">
          <button
            onClick={() => onTabChange("pdf")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ${
              activeTab === "pdf"
                ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/40 scale-[1.02] text-glow-white"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
            }`}
          >
            <FileText className={`w-4 h-4 ${activeTab === "pdf" ? "text-white" : "text-indigo-500 dark:text-indigo-400"}`} />
            <span>PDF Workstation</span>
          </button>

          <button
            onClick={() => onTabChange("image")}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ${
              activeTab === "image"
                ? "bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md shadow-pink-500/40 scale-[1.02] text-glow-white"
                : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
            }`}
          >
            <ImageIcon className={`w-4 h-4 ${activeTab === "image" ? "text-white" : "text-pink-500 dark:text-pink-400"}`} />
            <span>Image Workstation</span>
          </button>
        </div>

        {/* Right: Privacy Badge & Theme Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>100% In-Browser Privacy</span>
          </div>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
