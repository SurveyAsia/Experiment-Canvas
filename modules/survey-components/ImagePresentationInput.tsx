// modules/survey-components/ImagePresentationInput.tsx
'use client';

import React, { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import { ImagePresentationElement } from '@/types/survey';

interface ImagePresentationInputProps {
  element: ImagePresentationElement;
}

export const ImagePresentationInput: React.FC<ImagePresentationInputProps> = ({ element }) => {
  const {
    imageLink,
    altText = 'Survey Image',
    imageFit = 'cover',
    imageWidth = '100%',
    imageHeight = '220px',
  } = element;

  const [hasError, setHasError] = useState(false);

  if (!imageLink || hasError) {
    return (
      <div className="w-full h-44 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/40 flex flex-col items-center justify-center gap-2 text-zinc-400">
        <ImageIcon className="w-6 h-6 text-zinc-400" />
        <span className="text-xs">
          {hasError ? 'Gagal memuat gambar dari URL' : 'URL gambar belum ditentukan'}
        </span>
      </div>
    );
  }

  return (
    <div
      className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 shadow-xs"
      style={{ width: imageWidth, maxHeight: imageHeight !== 'auto' ? imageHeight : undefined }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageLink}
        alt={altText}
        onError={() => setHasError(true)}
        className="w-full h-full object-center"
        style={{
          objectFit: imageFit,
          height: imageHeight !== 'auto' ? imageHeight : 'auto',
        }}
      />
    </div>
  );
};
