// modules/survey-components/SignaturePadInput.tsx
'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Eraser, CheckCircle2 } from 'lucide-react';
import { SignatureQuestionElement } from '@/types/survey';

interface SignaturePadInputProps {
  element: SignatureQuestionElement;
  value?: string; // base64 data URL
  onChange: (value: string | undefined) => void;
  disabled?: boolean;
}

export const SignaturePadInput: React.FC<SignaturePadInputProps> = ({
  element,
  value,
  onChange,
  disabled = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(Boolean(value));

  const penColor = element.penColor || '#0f172a';
  const canvasHeight = element.canvasHeight || 160;
  const clearButtonText = element.clearButtonText || 'Bersihkan Tanda Tangan';

  // Setup canvas with high-DPI scaling
  const setupCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 500;

    canvas.width = width * dpr;
    canvas.height = canvasHeight * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${canvasHeight}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = penColor;

    // If pre-existing signature value exists, draw it
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, width, canvasHeight);
        ctx.drawImage(img, 0, 0, width, canvasHeight);
        setHasDrawn(true);
      };
      img.src = value;
    }
  }, [canvasHeight, penColor, value]);

  useEffect(() => {
    setupCanvas();
    window.addEventListener('resize', setupCanvas);
    return () => window.removeEventListener('resize', setupCanvas);
  }, [setupCanvas]);

  // Coordinate helper
  const getCoordinates = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (disabled) return;
    const coords = getCoordinates(e);
    if (!coords) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing || disabled) return;
    const coords = getCoordinates(e);
    if (!coords) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Export signature data URL
    const dataUrl = canvas.toDataURL('image/png');
    onChange(dataUrl);
  };

  const handleClear = () => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, canvasHeight);
    setHasDrawn(false);
    onChange(undefined);
  };

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        className="w-full relative rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs touch-none select-none"
        style={{ height: `${canvasHeight}px` }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className={`w-full h-full block ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair'}`}
        />

        {/* Decorative baseline placeholder */}
        {!hasDrawn && (
          <div className="absolute inset-x-8 bottom-8 border-b border-zinc-200 dark:border-zinc-800 pointer-events-none flex items-center justify-between text-[11px] text-zinc-400 dark:text-zinc-500">
            <span>✕ Bubuhkan tanda tangan di sini</span>
            <span className="hidden sm:inline">Sentuh / Tarik dengan mouse</span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          {hasDrawn ? (
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
              <CheckCircle2 className="w-3.5 h-3.5" /> Tanda tangan terekam
            </span>
          ) : (
            <span className="text-[11px] text-zinc-400">Belum ada tanda tangan</span>
          )}
        </div>

        {hasDrawn && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 transition-colors font-medium px-2 py-1 rounded-md hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>{clearButtonText}</span>
          </button>
        )}
      </div>
    </div>
  );
};
