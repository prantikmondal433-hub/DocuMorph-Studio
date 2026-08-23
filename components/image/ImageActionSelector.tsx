"use client";

import React, { useState } from "react";
import {
  Minimize2,
  FileText,
  Maximize2,
  Sliders,
  Sparkles,
  Lock,
  Unlock,
  Check,
  FileType,
} from "lucide-react";
import { formatBytes } from "@/lib/formatters";
import { ImageMetadata } from "@/lib/image-service";

export type ImageActionMode = "compress" | "pdf" | "upscale";

export interface ImageCompressOptions {
  preset: "50-100kb" | "100-200kb" | "200-500kb" | "custom" | "manual";
  minKb: number;
  maxKb: number;
  manualQuality: number; // 0.01 to 1.0
  targetFormat: "image/jpeg" | "image/webp" | "image/png";
}

export interface ImagePdfOptions {
  pageSize: "a4" | "letter" | "fit";
  orientation: "portrait" | "landscape" | "auto";
  marginMm: number; // 0, 10, 20
  targetMaxKb: number;
}

export interface ImageUpscaleOptionsState {
  scaleMultiplier: number; // 1.25, 1.5, 2, 3, 4
  customWidth: number;
  customHeight: number;
  maintainAspectRatio: boolean;
  smoothingQuality: "high" | "medium" | "low" | "pixelated";
  format: "image/jpeg" | "image/png" | "image/webp";
  quality: number;
}

interface ImageActionSelectorProps {
  mode: ImageActionMode;
  onModeChange: (mode: ImageActionMode) => void;
  activeImage: ImageMetadata;
  totalImagesCount: number;
  compressOptions: ImageCompressOptions;
  onCompressOptionsChange: (opts: ImageCompressOptions) => void;
  pdfOptions: ImagePdfOptions;
  onPdfOptionsChange: (opts: ImagePdfOptions) => void;
  upscaleOptions: ImageUpscaleOptionsState;
  onUpscaleOptionsChange: (opts: ImageUpscaleOptionsState) => void;
  onProcess: () => void;
  isProcessing: boolean;
}

export const ImageActionSelector: React.FC<ImageActionSelectorProps> = ({
  mode,
  onModeChange,
  activeImage,
  totalImagesCount,
  compressOptions,
  onCompressOptionsChange,
  pdfOptions,
  onPdfOptionsChange,
  upscaleOptions,
  onUpscaleOptionsChange,
  onProcess,
  isProcessing,
}) => {
  // Handlers for upscale width/height sync
  const handleWidthChange = (val: number) => {
    if (upscaleOptions.maintainAspectRatio && activeImage.width > 0) {
      const ratio = activeImage.height / activeImage.width;
      onUpscaleOptionsChange({
        ...upscaleOptions,
        customWidth: val,
        customHeight: Math.round(val * ratio),
        scaleMultiplier: parseFloat((val / activeImage.width).toFixed(2)),
      });
    } else {
      onUpscaleOptionsChange({
        ...upscaleOptions,
        customWidth: val,
      });
    }
  };

  const handleHeightChange = (val: number) => {
    if (upscaleOptions.maintainAspectRatio && activeImage.height > 0) {
      const ratio = activeImage.width / activeImage.height;
      onUpscaleOptionsChange({
        ...upscaleOptions,
        customHeight: val,
        customWidth: Math.round(val * ratio),
        scaleMultiplier: parseFloat((val / activeImage.height).toFixed(2)),
      });
    } else {
      onUpscaleOptionsChange({
        ...upscaleOptions,
        customHeight: val,
      });
    }
  };

  const handleMultiplierChange = (multiplier: number) => {
    onUpscaleOptionsChange({
      ...upscaleOptions,
      scaleMultiplier: multiplier,
      customWidth: Math.round(activeImage.width * multiplier),
      customHeight: Math.round(activeImage.height * multiplier),
    });
  };

  return (
    <div className="w-full rounded-2xl glass-panel p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col gap-6">
      {/* Mode Switcher Tabs */}
      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-pink-300 mb-2.5 block">
          Select Image Action Mode
        </label>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Mode 1: Compress */}
          <button
            type="button"
            onClick={() => onModeChange("compress")}
            className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-200 relative flex flex-col justify-between gap-2.5 min-w-0 ${
              mode === "compress"
                ? "border-pink-500 bg-pink-500/20 shadow-md shadow-pink-500/20 glow-border-pink"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === "compress"
                    ? "bg-pink-600 text-white shadow-[0_0_10px_rgba(236,72,153,0.5)]"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <Minimize2 className="w-4 h-4" />
              </div>
              {mode === "compress" && (
                <span className="w-2 h-2 rounded-full bg-pink-400 animate-ping shadow-[0_0_8px_#f472b6]" />
              )}
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Target Compress
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                Range 50KB–100KB+
              </p>
            </div>
          </button>

          {/* Mode 2: Convert to PDF */}
          <button
            type="button"
            onClick={() => onModeChange("pdf")}
            className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-200 relative flex flex-col justify-between gap-2.5 min-w-0 ${
              mode === "pdf"
                ? "border-purple-500 bg-purple-500/20 shadow-md shadow-purple-500/20 glow-border-indigo"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === "pdf"
                    ? "bg-purple-600 text-white shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <FileText className="w-4 h-4" />
              </div>
              {mode === "pdf" && (
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping shadow-[0_0_8px_#c084fc]" />
              )}
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Convert to PDF
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                A4, Letter & Fit
              </p>
            </div>
          </button>

          {/* Mode 3: Upscale / Resize */}
          <button
            type="button"
            onClick={() => onModeChange("upscale")}
            className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-200 relative flex flex-col justify-between gap-2.5 min-w-0 ${
              mode === "upscale"
                ? "border-cyan-500 bg-cyan-500/20 shadow-md shadow-cyan-500/20 glow-border-cyan"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between w-full">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === "upscale"
                    ? "bg-cyan-600 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                    : "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                }`}
              >
                <Maximize2 className="w-4 h-4" />
              </div>
              {mode === "upscale" && (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shadow-[0_0_8px_#22d3ee]" />
              )}
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Upscale / Resize
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                Scale & Bicubic
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Mode 1: Target Range Compression Controls */}
      {mode === "compress" && (
        <div className="flex flex-col gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Compression Preset or Target Range
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {[
                { id: "50-100kb", label: "50 – 100 KB", desc: "Small web banner" },
                { id: "100-200kb", label: "100 – 200 KB", desc: "Fast social image" },
                { id: "200-500kb", label: "200 – 500 KB", desc: "Crisp hero graphic" },
                { id: "manual", label: "Quality Slider", desc: "Precision 1%–100%" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onCompressOptionsChange({
                      ...compressOptions,
                      preset: preset.id as any,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    compressOptions.preset === preset.id
                      ? "border-pink-500 bg-pink-500/20 text-pink-600 dark:text-pink-200 font-bold shadow-[0_0_10px_rgba(236,72,153,0.25)]"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{preset.desc}</div>
                </button>
              ))}
            </div>

            {/* If Manual Quality Selected */}
            {compressOptions.preset === "manual" ? (
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Compression Quality Factor
                  </span>
                  <span className="text-xs font-mono font-bold text-pink-600 dark:text-pink-300">
                    {Math.round(compressOptions.manualQuality * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.01"
                  value={compressOptions.manualQuality}
                  onChange={(e) =>
                    onCompressOptionsChange({
                      ...compressOptions,
                      manualQuality: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-pink-500 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-pink-500/15 border border-pink-500/30 text-xs">
                <span className="text-slate-700 dark:text-slate-300">
                  Current Size: <strong className="text-slate-900 dark:text-white font-bold">{formatBytes(activeImage.sizeBytes)}</strong>
                </span>
                <span className="font-bold text-pink-600 dark:text-pink-300">
                  Iterative Binary Convergence: Active
                </span>
              </div>
            )}
          </div>

          {/* Target Format */}
          <div>
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Target Output Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "image/jpeg", label: "JPG (Standard)" },
                { id: "image/webp", label: "WEBP (Modern)" },
                { id: "image/png", label: "PNG (Indexed)" },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() =>
                    onCompressOptionsChange({
                      ...compressOptions,
                      targetFormat: fmt.id as any,
                    })
                  }
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                    compressOptions.targetFormat === fmt.id
                      ? "border-pink-500 bg-pink-500/20 text-pink-600 dark:text-pink-200 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mode 2: Convert to PDF Controls */}
      {mode === "pdf" && (
        <div className="flex flex-col gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Page Layout Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "a4", label: "A4 Standard", desc: "210 × 297 mm" },
                { id: "letter", label: "US Letter", desc: "8.5 × 11 in" },
                { id: "fit", label: "Fit to Image", desc: "Exact dimensions" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onPdfOptionsChange({
                      ...pdfOptions,
                      pageSize: opt.id as any,
                    })
                  }
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    pdfOptions.pageSize === opt.id
                      ? "border-purple-500 bg-purple-500/20 text-purple-600 dark:text-purple-200 font-bold shadow-[0_0_10px_rgba(168,85,247,0.25)]"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {pdfOptions.pageSize !== "fit" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                  Page Orientation
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "portrait", label: "Portrait" },
                    { id: "landscape", label: "Landscape" },
                    { id: "auto", label: "Auto" },
                  ].map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() =>
                        onPdfOptionsChange({
                          ...pdfOptions,
                          orientation: o.id as any,
                        })
                      }
                      className={`py-2 px-2 text-xs font-semibold rounded-xl border transition-all ${
                        pdfOptions.orientation === o.id
                          ? "border-purple-500 bg-purple-500/20 text-purple-600 dark:text-purple-200 shadow-sm"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                  Page Margin
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 0, label: "None (0mm)" },
                    { val: 10, label: "Small (10mm)" },
                    { val: 20, label: "Normal (20mm)" },
                  ].map((m) => (
                    <button
                      key={m.val}
                      type="button"
                      onClick={() =>
                        onPdfOptionsChange({
                          ...pdfOptions,
                          marginMm: m.val,
                        })
                      }
                      className={`py-2 px-2 text-xs font-semibold rounded-xl border transition-all ${
                        pdfOptions.marginMm === m.val
                          ? "border-purple-500 bg-purple-500/20 text-purple-600 dark:text-purple-200 shadow-sm"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-purple-500/15 border border-purple-500/30 text-xs text-purple-700 dark:text-purple-300 flex items-center justify-between">
            <span>
              Compiling {totalImagesCount} image{totalImagesCount > 1 ? "s" : ""} into unified PDF
            </span>
            <span className="font-bold">Fast Vector Wrapper</span>
          </div>
        </div>
      )}

      {/* Mode 3: Upscale / Dimension Expansion Controls */}
      {mode === "upscale" && (
        <div className="flex flex-col gap-5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
          {/* Percentage Multipliers */}
          <div>
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
              Expand Dimensions by Percentage
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
              {[
                { mult: 1.25, label: "125%" },
                { mult: 1.5, label: "150%" },
                { mult: 2.0, label: "200% (2x)" },
                { mult: 3.0, label: "300% (3x)" },
                { mult: 4.0, label: "400% (4x)" },
              ].map((item) => (
                <button
                  key={item.mult}
                  type="button"
                  onClick={() => handleMultiplierChange(item.mult)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    upscaleOptions.scaleMultiplier === item.mult
                      ? "border-cyan-500 bg-cyan-500/20 text-cyan-600 dark:text-cyan-200 font-bold shadow-[0_0_10px_rgba(6,182,212,0.25)]"
                      : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                  }`}
                >
                  <div className="text-xs font-semibold">{item.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Exact Pixel Dimension Inputs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Custom Pixel Dimensions
              </label>
              <button
                type="button"
                onClick={() =>
                  onUpscaleOptionsChange({
                    ...upscaleOptions,
                    maintainAspectRatio: !upscaleOptions.maintainAspectRatio,
                  })
                }
                className="flex items-center gap-1 text-xs font-bold text-cyan-600 dark:text-cyan-300 hover:underline"
              >
                {upscaleOptions.maintainAspectRatio ? (
                  <>
                    <Lock className="w-3 h-3 text-emerald-400" />
                    <span>Aspect Ratio Locked</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3 h-3 text-amber-400" />
                    <span>Free Dimensions</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-bold">W:</span>
                <input
                  type="number"
                  value={upscaleOptions.customWidth || activeImage.width}
                  onChange={(e) => handleWidthChange(parseInt(e.target.value) || 100)}
                  className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                />
                <span className="text-[10px] text-slate-500">px</span>
              </div>

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-bold">H:</span>
                <input
                  type="number"
                  value={upscaleOptions.customHeight || activeImage.height}
                  onChange={(e) => handleHeightChange(parseInt(e.target.value) || 100)}
                  className="w-full bg-transparent text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                />
                <span className="text-[10px] text-slate-500">px</span>
              </div>
            </div>
          </div>

          {/* Interpolation Quality & Format */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                Interpolation Quality
              </label>
              <select
                value={upscaleOptions.smoothingQuality}
                onChange={(e) =>
                  onUpscaleOptionsChange({
                    ...upscaleOptions,
                    smoothingQuality: e.target.value as any,
                  })
                }
                className="w-full py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              >
                <option value="high">High Quality (Smooth Bicubic)</option>
                <option value="medium">Sharp (Bilinear)</option>
                <option value="pixelated">Pixel Art (Nearest Neighbor)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-2">
                Export Format
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: "image/jpeg", label: "JPG" },
                  { id: "image/png", label: "PNG" },
                  { id: "image/webp", label: "WEBP" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      onUpscaleOptionsChange({
                        ...upscaleOptions,
                        format: f.id as any,
                      })
                    }
                    className={`py-2 text-xs font-semibold rounded-xl border transition-all ${
                      upscaleOptions.format === f.id
                        ? "border-cyan-500 bg-cyan-500/20 text-cyan-600 dark:text-cyan-200 shadow-sm"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-900/50"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Process Button */}
      <button
        type="button"
        onClick={onProcess}
        disabled={isProcessing}
        className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
          mode === "compress"
            ? "bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 shadow-pink-600/30 text-glow-white"
            : mode === "pdf"
            ? "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-600/30 text-glow-white"
            : "bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 shadow-cyan-600/30 text-glow-white"
        } ${isProcessing ? "opacity-75 cursor-not-allowed" : "hover:scale-[1.01] active:scale-[0.99]"}`}
      >
        <Sparkles className="w-4 h-4" />
        <span>
          {isProcessing
            ? "Morphing Image..."
            : mode === "compress"
            ? "Compress to Target Range"
            : mode === "pdf"
            ? `Compile ${totalImagesCount} Image${totalImagesCount > 1 ? "s" : ""} to PDF`
            : `Upscale & Render (${upscaleOptions.customWidth || Math.round(activeImage.width * upscaleOptions.scaleMultiplier)}×${upscaleOptions.customHeight || Math.round(activeImage.height * upscaleOptions.scaleMultiplier)} px)`}
        </span>
      </button>
    </div>
  );
};
