"use client";

import React, { useState, useRef } from "react";
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle,
  Trash2,
  Sparkles,
  Layers,
  Plus,
  XCircle,
  FileWarning,
} from "lucide-react";
import { formatBytes, formatDimensions } from "@/lib/formatters";
import { useToast } from "@/components/Toast";
import { generateSampleImage } from "@/lib/sample-generator";
import { loadImageMetadata, ImageMetadata } from "@/lib/image-service";

interface ImageDropzoneProps {
  images: ImageMetadata[];
  activeImageIndex: number;
  onImagesAdded: (newImages: ImageMetadata[]) => void;
  onSelectImage: (index: number) => void;
  onRemoveImage: (index: number) => void;
  onClearAll: () => void;
  isMultiAllowed?: boolean;
}

export const ImageDropzone: React.FC<ImageDropzoneProps> = ({
  images,
  activeImageIndex,
  onImagesAdded,
  onSelectImage,
  onRemoveImage,
  onClearAll,
  isMultiAllowed = true,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { success, error, warning } = useToast();

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const validNewImages: ImageMetadata[] = [];

    for (const file of files) {
      // Strictly Reject GIF
      if (
        file.type === "image/gif" ||
        file.name.toLowerCase().endsWith(".gif")
      ) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        error(
          "GIF Format Not Supported",
          "Static image morphing does not support animated GIFs. Please upload JPG, PNG, or WEBP."
        );
        continue;
      }

      try {
        const meta = await loadImageMetadata(file);
        validNewImages.push(meta);
      } catch (err: any) {
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);
        error("Image Load Failed", err.message);
      }
    }

    if (validNewImages.length > 0) {
      onImagesAdded(validNewImages);
      success(
        "Image Added",
        `Loaded ${validNewImages.length} image${validNewImages.length > 1 ? "s" : ""} for processing.`
      );
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleLoadDemo = async () => {
    try {
      const demoFile = await generateSampleImage();
      await handleFiles([demoFile]);
    } catch (err: any) {
      error("Demo Generation Error", err.message);
    }
  };

  const currentActive = images[activeImageIndex] || images[0];

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        multiple={isMultiAllowed}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFiles(e.target.files);
          }
        }}
      />

      {images.length === 0 ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative group cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-8 sm:p-10 flex flex-col items-center justify-center text-center ${
            isDragOver
              ? "border-pink-500 bg-pink-500/15 scale-[1.01] pulse-glow"
              : "border-slate-300 dark:border-slate-700/80 hover:border-pink-400 dark:hover:border-pink-500/80 glass-panel"
          } ${isShaking ? "animate-shake border-rose-500" : ""}`}
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-pink-600/20 to-rose-600/20 dark:from-pink-500/20 dark:to-rose-500/30 border border-pink-500/30 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-md">
            <ImageIcon className="w-8 h-8 text-pink-600 dark:text-pink-400" />
          </div>

          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5 dark:text-glow-white">
            Drop your images here
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-200 max-w-sm mb-5 leading-relaxed">
            Accepts <strong className="text-slate-900 dark:text-white font-bold">JPG, JPEG, PNG, WEBP</strong>. GIF files are strictly rejected.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-pink-600 hover:bg-pink-500 text-white shadow-md shadow-pink-600/30 transition-all hover:scale-105 active:scale-95"
            >
              Browse Images
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleLoadDemo();
              }}
              className="px-4 py-2 text-xs font-bold rounded-xl border border-pink-500/50 hover:bg-pink-500/15 text-pink-600 dark:text-pink-300 bg-white/50 dark:bg-slate-900/60 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-pink-500 dark:text-pink-400" />
              <span>Try Demo Graphic</span>
            </button>
          </div>

          <div className="mt-4 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
            <span>Multiple files supported for batch & PDF conversion</span>
          </div>
        </div>
      ) : (
        /* Loaded Images Toolbar & Thumbnails */
        <div className="relative rounded-2xl glass-panel p-5 border border-slate-200 dark:border-slate-800 transition-all flex flex-col gap-4">
          {/* Active Image Overview Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentActive.dataUrl}
                  alt={currentActive.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate max-w-[220px] sm:max-w-xs">
                    {currentActive.name}
                  </h4>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-pink-500/10 dark:bg-pink-500/25 text-pink-600 dark:text-pink-300 border border-pink-500/30">
                    <CheckCircle className="w-3 h-3 text-emerald-400" /> Active
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 font-mono text-slate-800 dark:text-slate-200 font-semibold">
                    {formatBytes(currentActive.sizeBytes)}
                  </span>
                  <span>•</span>
                  <span className="font-mono text-pink-600 dark:text-pink-300 font-bold">
                    {formatDimensions(currentActive.width, currentActive.height)}
                  </span>
                  <span>•</span>
                  <span className="text-slate-600 dark:text-slate-300">Ratio: {currentActive.aspectRatio}</span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add More</span>
              </button>

              <button
                type="button"
                onClick={onClearAll}
                title="Remove all uploaded images"
                className="p-2 text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Multi-Image Queue Strip */}
          {images.length > 1 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center justify-between">
                <span>Batch Image Queue ({images.length} items)</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Click to switch active image</span>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    onClick={() => onSelectImage(idx)}
                    className={`group relative shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                      idx === activeImageIndex
                        ? "border-pink-500 scale-105 shadow-md shadow-pink-500/40 glow-border-pink"
                        : "border-slate-300 dark:border-slate-700 hover:border-pink-400 opacity-70 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveImage(idx);
                      }}
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-rose-600 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <XCircle className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
