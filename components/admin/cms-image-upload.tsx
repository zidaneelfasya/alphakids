'use client';

import React, { useRef, useState } from 'react';
import Image from 'next/image';
import {
  UploadCloud,
  Trash2,
  RefreshCw,
  Loader2,
  Image as ImageIcon,
  Link2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface CmsImageUploadProps {
  label: string;
  description?: string;
  value?: string;
  onChange: (url: string) => void;
  aspectRatio?: 'square' | 'portrait' | 'landscape' | 'wide' | 'auto';
  className?: string;
  bucket?: string;
}

export function CmsImageUpload({
  label,
  description,
  value,
  onChange,
  aspectRatio = 'auto',
  className = '',
  bucket = 'cms',
}: CmsImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);

  const handleFile = async (file: File) => {
    // Basic validation
    if (!file.type.startsWith('image/')) {
      toast.error('Berkas harus berupa gambar (PNG, JPG, WEBP, SVG, dsb).');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      toast.error('Ukuran berkas melebihi batas maksimal 4 MB.');
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', bucket);

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const rawText = await res.text();
      let data: { success?: boolean; url?: string; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.status === 413
            ? 'Ukuran berkas terlalu besar untuk diunggah (maksimal 4 MB).'
            : `Gagal memproses respons server (${res.status}).`
        );
      }

      if (!res.ok || !data.success || !data.url) {
        throw new Error(data.error || 'Gagal mengunggah berkas.');
      }

      onChange(data.url);
      toast.success('Foto berhasil diunggah! Klik "Simpan Perubahan" untuk menerapkan ke halaman depan.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah foto.';
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFile(file);
    }
  };

  // Adjust preview container height based on aspect ratio
  const getHeightClass = () => {
    switch (aspectRatio) {
      case 'square':
        return 'h-64 sm:h-72';
      case 'portrait':
        return 'h-72 sm:h-80';
      case 'landscape':
        return 'h-52 sm:h-60';
      case 'wide':
        return 'h-48 sm:h-56';
      default:
        return 'h-60 sm:h-68';
    }
  };

  return (
    <div className={`space-y-2.5 ${className}`}>
      {/* Label and Helper Text */}
      <div className="space-y-0.5">
        <Label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          {label}
        </Label>
        {description && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            {description}
          </p>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
        onChange={handleInputChange}
        className="hidden"
      />

      {/* When Image Exists: Large, Modern, Clean Showcase Card */}
      {value ? (
        <div className="relative group rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:shadow-md transition-all duration-300">
          {/* Large Image Showcase Area with transparent radial backdrop */}
          <div
            onClick={() => !isUploading && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && !isUploading) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            aria-label={`Unggah atau ganti ${label}`}
            className={`relative w-full ${getHeightClass()} flex items-center justify-center p-4 overflow-hidden bg-slate-50/70 dark:bg-slate-950/60 cursor-pointer`}
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(148, 163, 184, 0.22) 1.2px, transparent 1.2px)',
              backgroundSize: '14px 14px',
            }}
          >
            {/* Subtle multi-color ambient glow behind image cutout */}
            <div
              aria-hidden="true"
              className="absolute inset-8 bg-gradient-to-tr from-[#21b1db]/10 via-[#ef599a]/10 to-[#FFCC07]/10 rounded-full blur-2xl pointer-events-none"
            />

            {/* Display Image with Contain Fitting and Micro-Hover Motion */}
            <div className="relative w-full h-full flex items-center justify-center">
              <Image
                src={value}
                alt={label}
                fill
                className="object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                unoptimized
              />
            </div>

            {/* Hover hint overlay */}
            {!isUploading && (
              <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 text-slate-900 text-[11px] font-semibold shadow-sm">
                  <UploadCloud className="w-3.5 h-3.5 text-[#21b1db]" />
                  Klik untuk Ganti
                </span>
              </div>
            )}

            {/* Uploading Spinner Overlay */}
            {isUploading && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center text-white text-xs gap-2 z-20">
                <Loader2 className="w-7 h-7 animate-spin text-[#21b1db]" />
                <span className="text-xs font-medium tracking-wide">
                  Mengunggah berkas baru...
                </span>
              </div>
            )}
          </div>

          {/* Sleek Responsive Bottom Control Bar (never clipped in narrow cards) */}
          <div className="px-3 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="size-6 rounded-md bg-cyan-50 dark:bg-cyan-950/50 flex items-center justify-center text-[#21b1db] shrink-0 border border-cyan-100 dark:border-cyan-900/50">
                <ImageIcon className="size-3.5" />
              </div>
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
                Foto Aktif
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl text-[11px] font-semibold h-8 px-2.5 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#21b1db] hover:text-[#21b1db] hover:bg-cyan-50/50 dark:hover:bg-cyan-950/30 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 mr-1" />
                Ganti Gambar
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isUploading}
                onClick={() => onChange('')}
                className="rounded-xl text-xs font-semibold h-8 px-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-all cursor-pointer"
                title="Hapus foto ini"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="sr-only">Hapus</span>
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* When No Image: Elegant, Clean Drag & Drop Area */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
            isDragging
              ? 'border-[#21b1db] bg-[#21b1db]/10 scale-[1.01]'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900/70 hover:border-[#21b1db]/60 dark:hover:border-[#21b1db]/60'
          }`}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2.5 py-4">
              <Loader2 className="w-8 h-8 animate-spin text-[#21b1db]" />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mengunggah gambar ke Supabase Storage...
              </span>
            </div>
          ) : (
            <>
              <div className="size-12 rounded-2xl bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-100 dark:border-cyan-800 flex items-center justify-center text-[#21b1db] shadow-xs">
                <UploadCloud className="w-6 h-6 stroke-[2.2]" />
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Klik untuk unggah atau seret berkas ke sini
                </p>
                <p className="text-[11px] text-slate-400">
                  Mendukung PNG, JPG, WEBP, SVG (Maksimal 4 MB)
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-semibold h-8 px-4 border-slate-200 dark:border-slate-700 pointer-events-none mt-1"
              >
                Pilih Berkas
              </Button>
            </>
          )}
        </div>
      )}

      {/* URL Direct Input / Fallback Option */}
      <div className="pt-1">
        {!showUrlField ? (
          <button
            type="button"
            onClick={() => setShowUrlField(true)}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 hover:text-[#21b1db] dark:text-slate-400 dark:hover:text-[#21b1db] transition-colors cursor-pointer"
          >
            <Link2 className="size-3" />
            <span>Atau masukkan tautan / URL gambar langsung</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            <Link2 className="size-3.5 text-slate-400 shrink-0 ml-1" />
            <Input
              type="url"
              placeholder="https://... (URL gambar langsung)"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (urlInput.trim()) {
                    onChange(urlInput.trim());
                    setUrlInput('');
                    setShowUrlField(false);
                    toast.success('URL gambar berhasil diterapkan!');
                  }
                }
              }}
              className="text-xs h-7.5 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 flex-1"
            />
            <Button
              type="button"
              size="sm"
              disabled={!urlInput.trim()}
              onClick={() => {
                if (urlInput.trim()) {
                  onChange(urlInput.trim());
                  setUrlInput('');
                  setShowUrlField(false);
                  toast.success('URL gambar berhasil diterapkan!');
                }
              }}
              className="h-7.5 px-3 rounded-lg text-xs bg-[#21b1db] hover:bg-[#1ca0c7] text-white font-medium shrink-0"
            >
              <Check className="size-3 mr-1" />
              Terapkan
            </Button>
            <button
              type="button"
              onClick={() => setShowUrlField(false)}
              className="text-[11px] text-slate-400 hover:text-slate-600 px-1.5 cursor-pointer"
            >
              Batal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
