"use client";

import React from "react";
import {
  Image as ImageIcon,
  Minimize2,
  Sliders,
  Sparkles,
  Layers,
  FileCheck,
  Check,
} from "lucide-react";
import { formatBytes } from "@/lib/formatters";

export type PdfMode = "convert" | "compress";

export interface PdfConvertOptions {
  scale: number; // 1, 2, 3 or custom
  format: "image/jpeg" | "image/png";
  quality: number; // 0.5 to 1.0
  pageSelectionMode: "all" | "custom" | "pick";
  customRange: string;
  selectedPageNumbers: number[];
}

export interface PdfCompressOptions {
  presetTarget: "500kb" | "1mb" | "2mb" | "custom" | "percent";
  customTargetKb: number;
  targetPercent: number; // e.g. 50%
  quality: number;
  scale: number;
}

interface PdfActionSelectorProps {
  mode: PdfMode;
  onModeChange: (mode: PdfMode) => void;
  totalPages: number;
  originalSizeBytes: number;
  convertOptions: PdfConvertOptions;
  onConvertOptionsChange: (opts: PdfConvertOptions) => void;
  compressOptions: PdfCompressOptions;
  onCompressOptionsChange: (opts: PdfCompressOptions) => void;
  onProcess: () => void;
  isProcessing: boolean;
}

export const PdfActionSelector: React.FC<PdfActionSelectorProps> = ({
  mode,
  onModeChange,
  totalPages,
  originalSizeBytes,
  convertOptions,
  onConvertOptionsChange,
  compressOptions,
  onCompressOptionsChange,
  onProcess,
  isProcessing,
}) => {
  // Page toggle helper
  const togglePageSelection = (pageNum: number) => {
    const current = [...convertOptions.selectedPageNumbers];
    const exists = current.includes(pageNum);
    let updated: number[];
    if (exists) {
      if (current.length === 1) return; // keep at least 1
      updated = current.filter((p) => p !== pageNum);
    } else {
      updated = [...current, pageNum].sort((a, b) => a - b);
    }
    onConvertOptionsChange({ ...convertOptions, selectedPageNumbers: updated });
  };

  const selectAllPages = () => {
    const all = Array.from({ length: totalPages }, (_, i) => i + 1);
    onConvertOptionsChange({
      ...convertOptions,
      pageSelectionMode: "all",
      selectedPageNumbers: all,
    });
  };

  // Estimate target compressed size
  const getEstimatedTargetBytes = (): number => {
    if (compressOptions.presetTarget === "500kb") return 500 * 1024;
    if (compressOptions.presetTarget === "1mb") return 1024 * 1024;
    if (compressOptions.presetTarget === "2mb") return 2048 * 1024;
    if (compressOptions.presetTarget === "custom") return compressOptions.customTargetKb * 1024;
    if (compressOptions.presetTarget === "percent") {
      return Math.round((originalSizeBytes * (100 - compressOptions.targetPercent)) / 100);
    }
    return Math.round(originalSizeBytes * 0.5);
  };

  const estimatedBytes = getEstimatedTargetBytes();

  return (
    <div className="w-full rounded-2xl glass-panel p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col gap-6">
      {/* Mode Switcher Tabs */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-indigo-300 mb-2.5 block">
          Select Transformation Engine
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Option A: Convert to Images */}
          <button
            type="button"
            onClick={() => onModeChange("convert")}
            className={`p-4 rounded-xl border text-left transition-all duration-200 relative ${
              mode === "convert"
                ? "border-indigo-500 bg-indigo-500/20 shadow-md shadow-indigo-500/20 glow-border-indigo"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === "convert"
                    ? "bg-indigo-600 text-white shadow-[0_0_12px_rgba(99,102,241,0.5)]"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <ImageIcon className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Option A: Convert to Images
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  High-res JPG / PNG export with ZIP download
                </p>
              </div>
            </div>
            {mode === "convert" && (
              <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-indigo-400 animate-ping shadow-[0_0_8px_#818cf8]" />
            )}
          </button>

          {/* Option B: Target Compression */}
          <button
            type="button"
            onClick={() => onModeChange("compress")}
            className={`p-4 rounded-xl border text-left transition-all duration-200 relative ${
              mode === "compress"
                ? "border-violet-500 bg-violet-500/20 shadow-md shadow-violet-500/20 glow-border-indigo"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === "compress"
                    ? "bg-violet-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.5)]"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <Minimize2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Option B: Target Compression
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Compress to exact target KB / MB limits
                </p>
              </div>
            </div>
            {mode === "compress" && (
              <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-violet-400 animate-ping shadow-[0_0_8px_#a78bfa]" />
            )}
          </button>
        </div>
      </div>

      {/* Mode Controls */}
      {mode === "convert" ? (
        /* ============ CONVERT TO IMAGES OPTIONS ============ */
        <div className="flex flex-col gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          {/* Resolution Scale */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>Resolution Scale (DPI Multiplier)</span>
              </label>
              <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-300 px-2 py-0.5 rounded bg-indigo-500/10 dark:bg-indigo-500/25 border border-indigo-500/30">
                {convertOptions.scale}x ({Math.round(convertOptions.scale * 72)} DPI)
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-2">
              {[
                { scale: 1, label: "1x Standard", desc: "72 DPI (Web)" },
                { scale: 2, label: "2x High Res", desc: "144 DPI (Print/Clear)" },
                { scale: 3, label: "3x Ultra Sharp", desc: "216 DPI (Master)" },
              ].map((item) => (
                <button
                  key={item.scale}
                  type="button"
                  onClick={() =>
                    onConvertOptionsChange({ ...convertOptions, scale: item.scale })
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    convertOptions.scale === item.scale
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-600 dark:text-indigo-200 font-bold shadow-[0_0_10px_rgba(99,102,241,0.25)]"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="text-xs font-semibold">{item.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>

            <input
              type="range"
              min="0.5"
              max="3"
              step="0.25"
              value={convertOptions.scale}
              onChange={(e) =>
                onConvertOptionsChange({
                  ...convertOptions,
                  scale: parseFloat(e.target.value),
                })
              }
              className="w-full accent-indigo-500 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Output Format & Quality */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                Output Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onConvertOptionsChange({
                      ...convertOptions,
                      format: "image/jpeg",
                    })
                  }
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    convertOptions.format === "image/jpeg"
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-600 dark:text-indigo-200 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  JPG (Compact)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConvertOptionsChange({
                      ...convertOptions,
                      format: "image/png",
                    })
                  }
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    convertOptions.format === "image/png"
                      ? "border-indigo-500 bg-indigo-500/20 text-indigo-600 dark:text-indigo-200 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  PNG (Lossless)
                </button>
              </div>
            </div>

            {convertOptions.format === "image/jpeg" && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    JPG Quality
                  </label>
                  <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-300">
                    {Math.round(convertOptions.quality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="1.0"
                  step="0.05"
                  value={convertOptions.quality}
                  onChange={(e) =>
                    onConvertOptionsChange({
                      ...convertOptions,
                      quality: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-indigo-500 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer mt-2"
                />
              </div>
            )}
          </div>

          {/* Page Picker */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>Select Pages to Extract ({convertOptions.selectedPageNumbers.length} of {totalPages})</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllPages}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  Select All
                </button>
              </div>
            </div>

            {/* Interactive Page Pills */}
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                const isSelected = convertOptions.selectedPageNumbers.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePageSelection(p)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      isSelected
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/40 border border-indigo-400/30"
                        : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 border border-transparent"
                    }`}
                  >
                    Pg {p}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* ============ TARGET COMPRESSION OPTIONS ============ */
        <div className="flex flex-col gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          {/* Target Size Presets */}
          <div>
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Target Output Size Limit
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {[
                { id: "500kb", label: "< 500 KB", desc: "Email/Portal safe" },
                { id: "1mb", label: "< 1 MB", desc: "Balanced standard" },
                { id: "2mb", label: "< 2 MB", desc: "High quality print" },
                { id: "custom", label: "Custom KB", desc: "Manual exact limit" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onCompressOptionsChange({
                      ...compressOptions,
                      presetTarget: preset.id as any,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    compressOptions.presetTarget === preset.id
                      ? "border-violet-500 bg-violet-500/20 text-violet-600 dark:text-violet-200 font-bold shadow-[0_0_10px_rgba(139,92,246,0.25)]"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{preset.desc}</div>
                </button>
              ))}
            </div>

            {/* Custom KB Input */}
            {compressOptions.presetTarget === "custom" && (
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Target Maximum:
                </span>
                <input
                  type="number"
                  min="50"
                  max="50000"
                  step="50"
                  value={compressOptions.customTargetKb}
                  onChange={(e) =>
                    onCompressOptionsChange({
                      ...compressOptions,
                      customTargetKb: parseInt(e.target.value) || 500,
                    })
                  }
                  className="w-28 px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:border-violet-500"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  KB ({formatBytes(compressOptions.customTargetKb * 1024)})
                </span>
              </div>
            )}
          </div>

          {/* Compression Intensity */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                <span>Compression Intensity (Stream Downsampling)</span>
              </label>
              <span className="text-xs font-mono font-bold text-violet-600 dark:text-violet-300">
                {Math.round(compressOptions.quality * 100)}% quality / {compressOptions.scale}x scale
              </span>
            </div>
            <input
              type="range"
              min="0.3"
              max="1.0"
              step="0.05"
              value={compressOptions.quality}
              onChange={(e) =>
                onCompressOptionsChange({
                  ...compressOptions,
                  quality: parseFloat(e.target.value),
                })
              }
              className="w-full accent-violet-500 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          {/* Estimated Size Comparison Badge */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs">
            <span className="text-slate-700 dark:text-slate-300">
              Original: <strong className="text-slate-900 dark:text-white font-bold">{formatBytes(originalSizeBytes)}</strong>
            </span>
            <span className="font-bold text-violet-600 dark:text-violet-300 flex items-center gap-1.5">
              Target: ~{formatBytes(estimatedBytes)}
            </span>
          </div>
        </div>
      )}

      {/* Action Process Button */}
      <button
        type="button"
        onClick={onProcess}
        disabled={isProcessing}
        className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
          mode === "convert"
            ? "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-600/30 text-glow-white"
            : "bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 shadow-violet-600/30 text-glow-white"
        } ${isProcessing ? "opacity-75 cursor-not-allowed" : "hover:scale-[1.01] active:scale-[0.99]"}`}
      >
        <Sparkles className="w-4 h-4" />
        <span>
          {isProcessing
            ? "Processing Client-Side..."
            : mode === "convert"
            ? `Render & Convert ${convertOptions.selectedPageNumbers.length} Pages`
            : "Compress PDF to Target Limit"}
        </span>
      </button>
    </div>
  );
};
