// modules/survey-components/FileUploadInput.tsx
'use client';

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  FileCheck2,
  Trash2,
  AlertCircle,
  FileImage,
} from 'lucide-react';
import { FileQuestionElement } from '@/types/survey';

export interface UploadedFileItem {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
  lastModified?: number;
}

interface FileUploadInputProps {
  element: FileQuestionElement;
  value: UploadedFileItem[] | undefined;
  onChange: (value: UploadedFileItem[] | undefined) => void;
  disabled?: boolean;
  primaryColor?: string;
}

export const FileUploadInput: React.FC<FileUploadInputProps> = ({
  element,
  value = [],
  onChange,
  disabled = false,
  primaryColor = '#e86f32',
}) => {
  const { maxFileSizeMB, maxFiles, allowedExtensions } = element;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const files = value || [];
  const isMaxReached = files.length >= maxFiles;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const processFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    setErrorMessage(null);

    const newFiles: UploadedFileItem[] = [];
    const maxSizeBytes = maxFileSizeMB * 1024 * 1024;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];

      // Check max files limit
      if (files.length + newFiles.length >= maxFiles) {
        setErrorMessage(`Maksimal hanya dapat mengunggah ${maxFiles} berkas.`);
        break;
      }

      // Check file size
      if (file.size > maxSizeBytes) {
        setErrorMessage(
          `Berkas "${file.name}" (${formatFileSize(file.size)}) melebihi batas ${maxFileSizeMB} MB.`
        );
        continue;
      }

      // Check extension if allowedExtensions is specified
      if (allowedExtensions && allowedExtensions.length > 0) {
        const fileExt = `.${file.name.split('.').pop()?.toLowerCase()}`;
        const isAllowed = allowedExtensions.some(
          (ext) => ext.toLowerCase() === fileExt
        );
        if (!isAllowed) {
          setErrorMessage(
            `Format berkas "${file.name}" tidak didukung. Format yang diizinkan: ${allowedExtensions.join(', ')}`
          );
          continue;
        }
      }

      // Prepare preview URL for images
      let previewUrl: string | undefined = undefined;
      if (file.type.startsWith('image/')) {
        previewUrl = URL.createObjectURL(file);
      }

      newFiles.push({
        id: `file_${Math.random().toString(36).substring(2, 9)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        previewUrl,
        lastModified: file.lastModified,
      });
    }

    if (newFiles.length > 0) {
      const updated = [...files, ...newFiles];
      onChange(updated);
    }

    // Reset input element value so re-uploading the same file works
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveFile = (id: string) => {
    if (disabled) return;
    const updated = files.filter((f) => f.id !== id);
    onChange(updated.length > 0 ? updated : undefined);
    setErrorMessage(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isMaxReached) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!disabled && !isMaxReached) {
      processFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="space-y-3">
      {/* Hidden native input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple={maxFiles > 1}
        accept={allowedExtensions.join(',')}
        disabled={disabled || isMaxReached}
        onChange={(e) => processFiles(e.target.files)}
        className="hidden"
      />

      {/* Dropzone container */}
      {!isMaxReached && (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          style={{
            borderColor: isDragOver ? primaryColor : undefined,
            backgroundColor: isDragOver ? `${primaryColor}10` : undefined,
          }}
          className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all select-none ${
            !isDragOver
              ? 'border-zinc-300 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/30 hover:bg-zinc-100/50'
              : ''
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-2">
            <div
              style={{
                backgroundColor: `${primaryColor}18`,
                color: primaryColor,
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center shadow-xs"
            >
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <span
                style={{ color: primaryColor }}
                className="text-xs font-semibold hover:underline"
              >
                Pilih Berkas dari Komputer
              </span>
              <span className="text-xs text-zinc-500"> atau seret ke area ini</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Format: {allowedExtensions.join(', ')} • Maks. {maxFileSizeMB} MB per berkas ({files.length}/{maxFiles} berkas)
            </p>
          </div>
        </div>
      )}

      {/* Error alert */}
      {errorMessage && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg border border-red-200 dark:border-red-950/60 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => {
            const isImage = file.type.startsWith('image/');
            return (
              <div
                key={file.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 shrink-0 overflow-hidden">
                    {isImage && file.previewUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={file.previewUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : isImage ? (
                      <FileImage className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <FileText className="w-4 h-4 text-blue-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate max-w-xs sm:max-w-md">
                      {file.name}
                    </div>
                    <div className="text-[10px] text-zinc-400 flex items-center gap-2">
                      <span>{formatFileSize(file.size)}</span>
                      <span className="flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-medium">
                        <FileCheck2 className="w-3 h-3" /> Terunggah
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleRemoveFile(file.id)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  title="Hapus berkas"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
