"use client";

import { useState, useRef, useEffect } from "react";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";

interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  helperText?: string;
  aspect?: "square" | "banner";
  deferUpload?: boolean;
  onFileSelect?: (file: File | null) => void;
}

const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const MAX_BYTES = 4 * 1024 * 1024;

export function ImageUploader({
  label,
  value,
  onChange,
  helperText,
  aspect = "square",
  deferUpload = false,
  onFileSelect,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [objectPreview, setObjectPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (objectPreview) URL.revokeObjectURL(objectPreview);
    };
  }, [objectPreview]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    if (!ALLOWED_MIME.has(file.type)) {
      setError("Unsupported format. Allowed: PNG, JPG, WEBP.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("File too large. Maximum size is 4 MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (deferUpload) {
      if (objectPreview) URL.revokeObjectURL(objectPreview);
      const previewUrl = URL.createObjectURL(file);
      setObjectPreview(previewUrl);
      onFileSelect?.(file);
      onChange("");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      onChange(data.url);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleClear() {
    if (objectPreview) {
      URL.revokeObjectURL(objectPreview);
      setObjectPreview(null);
    }
    onFileSelect?.(null);
    onChange("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const displaySrc = objectPreview || value;

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">{label}</label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {displaySrc ? (
          <div
            className={`relative shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 ${
              aspect === "banner" ? "h-24 w-44" : "h-20 w-20"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displaySrc}
              alt={label}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={handleClear}
              title="Remove image"
              aria-label={`Remove ${label}`}
              className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-1 text-white hover:bg-slate-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400 ${
              aspect === "banner" ? "h-24 w-44" : "h-20 w-20"
            }`}
          >
            <ImageIcon className="h-6 w-6" />
          </div>
        )}

        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? "Uploading..." : "Upload Image"}
            </button>
          </div>
          <input
            type="url"
            value={value}
            onChange={(e) => {
              if (objectPreview) {
                URL.revokeObjectURL(objectPreview);
                setObjectPreview(null);
                onFileSelect?.(null);
              }
              onChange(e.target.value);
            }}
            placeholder="Or paste an image URL (https://...)"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
