// modules/survey-builder/components/toolbox/ToolboxPanel.tsx
'use client';

import React from 'react';
import {
  Type,
  AlignLeft,
  Hash,
  CircleDot,
  CheckSquare,
  ChevronDownSquare,
  Star,
  MapPin,
  Table2,
  UploadCloud,
  ListOrdered,
  ToggleLeft,
  SlidersHorizontal,
  LayoutGrid,
  Tags,
  Images,
  TableProperties,
  Rows3,
  PenTool,
  Calculator,
  Code2,
  Image as ImageIcon,
  FolderArchive,
  Layers,
  Plus,
} from 'lucide-react';
import { QuestionType } from '@/types/survey';
import {
  useBuilderStore,
  createDefaultElement,
} from '@/modules/survey-builder/store/useBuilderStore';

type CategoryType = 'text' | 'choice' | 'matrix' | 'container' | 'special';

interface ToolboxItemDefinition {
  type: QuestionType;
  label: string;
  description: string;
  icon: React.ReactNode;
  category: CategoryType;
}

const TOOLBOX_ITEMS: ToolboxItemDefinition[] = [
  // 1. Input Teks & Angka
  {
    type: 'text',
    label: 'Single-Line Input (Text)',
    description: 'Kotak isian satu baris untuk teks, email, atau tanggal',
    icon: <Type className="w-4 h-4 text-blue-500" />,
    category: 'text',
  },
  {
    type: 'textarea',
    label: 'Long Text (Comment)',
    description: 'Area teks multi-baris (textarea) untuk jawaban terbuka',
    icon: <AlignLeft className="w-4 h-4 text-blue-500" />,
    category: 'text',
  },
  {
    type: 'number',
    label: 'Angka (Number)',
    description: 'Input nilai numerik dengan rentang min/max',
    icon: <Hash className="w-4 h-4 text-blue-500" />,
    category: 'text',
  },
  {
    type: 'multipletext',
    label: 'Multiple Textboxes',
    description: 'Menggabungkan beberapa isian dalam satu blok pertanyaan',
    icon: <LayoutGrid className="w-4 h-4 text-blue-600" />,
    category: 'text',
  },
  {
    type: 'slider',
    label: 'Penggeser (Slider)',
    description: 'Penggeser nilai numerik tunggal atau rentang nilai',
    icon: <SlidersHorizontal className="w-4 h-4 text-blue-600" />,
    category: 'text',
  },

  // 2. Pilihan & Skala
  {
    type: 'radio',
    label: 'Radio Button Group',
    description: 'Pilihan ganda dengan satu jawaban yang dapat dipilih',
    icon: <CircleDot className="w-4 h-4 text-emerald-500" />,
    category: 'choice',
  },
  {
    type: 'checkbox',
    label: 'Checkboxes',
    description: 'Kotak centang untuk memilih lebih dari satu jawaban',
    icon: <CheckSquare className="w-4 h-4 text-emerald-500" />,
    category: 'choice',
  },
  {
    type: 'dropdown',
    label: 'Dropdown',
    description: 'Daftar pilihan drop-down hemat ruang untuk 1 jawaban',
    icon: <ChevronDownSquare className="w-4 h-4 text-emerald-500" />,
    category: 'choice',
  },
  {
    type: 'tagbox',
    label: 'Multi-Select Dropdown (Tagbox)',
    description: 'Daftar drop-down untuk memilih beberapa opsi sekaligus',
    icon: <Tags className="w-4 h-4 text-emerald-500" />,
    category: 'choice',
  },
  {
    type: 'boolean',
    label: 'Yes/No (Boolean)',
    description: 'Tombol sakelar toggle atau pilihan biner Ya/Tidak',
    icon: <ToggleLeft className="w-4 h-4 text-emerald-600" />,
    category: 'choice',
  },
  {
    type: 'rating',
    label: 'Rating Scale',
    description: 'Skala penilaian dalam rentang angka atau simbol bintang',
    icon: <Star className="w-4 h-4 text-amber-500" />,
    category: 'choice',
  },
  {
    type: 'imagepicker',
    label: 'Image Picker',
    description: 'Memilih satu atau beberapa gambar sebagai jawaban',
    icon: <Images className="w-4 h-4 text-emerald-500" />,
    category: 'choice',
  },
  {
    type: 'ranking',
    label: 'Ranking',
    description: 'Mengurutkan daftar item sesuai preferensi responden',
    icon: <ListOrdered className="w-4 h-4 text-orange-500" />,
    category: 'choice',
  },

  // 3. Matriks / Tabel
  {
    type: 'matrix',
    label: 'Single-Select Matrix',
    description: 'Tabel baris x kolom dengan tombol radio (1 per baris)',
    icon: <Table2 className="w-4 h-4 text-purple-500" />,
    category: 'matrix',
  },
  {
    type: 'matrixdropdown',
    label: 'Multi-Select Matrix',
    description: 'Tabel berisi dropdown, teks, angka, atau checkbox di sel',
    icon: <TableProperties className="w-4 h-4 text-purple-600" />,
    category: 'matrix',
  },
  {
    type: 'matrixdynamic',
    label: 'Dynamic Matrix',
    description: 'Tabel di mana responden dapat menambah/hapus baris',
    icon: <Rows3 className="w-4 h-4 text-purple-600" />,
    category: 'matrix',
  },

  // 4. Kontainer / Pengelompokan
  {
    type: 'panel',
    label: 'Panel (Grup Wadah)',
    description: 'Wadah mengelompokkan beberapa pertanyaan sekaligus',
    icon: <FolderArchive className="w-4 h-4 text-[#e86f32]" />,
    category: 'container',
  },
  {
    type: 'paneldynamic',
    label: 'Dynamic Panel',
    description: 'Panel templat formulir yang dapat digandakan responden',
    icon: <Layers className="w-4 h-4 text-[#e86f32]" />,
    category: 'container',
  },

  // 5. Input Khusus & Elemen Presentasi
  {
    type: 'file',
    label: 'File Upload',
    description: 'Area unggah berkas dokumen atau gambar dari perangkat',
    icon: <UploadCloud className="w-4 h-4 text-cyan-500" />,
    category: 'special',
  },
  {
    type: 'signaturepad',
    label: 'Signature (Tanda Tangan)',
    description: 'Kanvas responden membubuhkan tanda tangan touch/mouse',
    icon: <PenTool className="w-4 h-4 text-sky-500" />,
    category: 'special',
  },
  {
    type: 'expression',
    label: 'Expression (Kalkulasi)',
    description: 'Kolom read-only hasil perhitungan rumus otomatis',
    icon: <Calculator className="w-4 h-4 text-emerald-600" />,
    category: 'special',
  },
  {
    type: 'html',
    label: 'HTML (Teks Berformat)',
    description: 'Menyisipkan teks berformat, tautan, atau pengantar HTML',
    icon: <Code2 className="w-4 h-4 text-amber-600" />,
    category: 'special',
  },
  {
    type: 'image',
    label: 'Image (Gambar Statis)',
    description: 'Menyisipkan gambar atau banner pengantar visual',
    icon: <ImageIcon className="w-4 h-4 text-pink-500" />,
    category: 'special',
  },
  {
    type: 'region_hierarchy',
    label: 'Hierarki Wilayah Indonesia',
    description: 'Provinsi -> Kab/Kota -> Kecamatan -> Desa/Kel (EMSIFA)',
    icon: <MapPin className="w-4 h-4 text-rose-500" />,
    category: 'special',
  },
];

const CATEGORY_SECTIONS: { id: CategoryType; label: string }[] = [
  { id: 'text', label: '1. Input Teks & Angka' },
  { id: 'choice', label: '2. Pilihan & Skala' },
  { id: 'matrix', label: '3. Matriks / Tabel' },
  { id: 'container', label: '4. Kontainer / Pengelompokan' },
  { id: 'special', label: '5. Input Khusus & Presentasi' },
];

export const ToolboxPanel: React.FC = () => {
  const { survey, activePageId, addElement } = useBuilderStore();

  const handleAddElement = (type: QuestionType) => {
    const currentPageId = activePageId || survey.pages[0]?.id;
    if (!currentPageId) return;

    let totalQuestions = 0;
    survey.pages.forEach((p) => {
      totalQuestions += p.elements.length;
    });

    const newElement = createDefaultElement(type, totalQuestions + 1);
    addElement(currentPageId, newElement);
  };

  return (
    <aside className="w-76 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full select-none">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center justify-between">
          <span>Komponen Survei</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-medium">
            {TOOLBOX_ITEMS.length} Komponen
          </span>
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
          Klik komponen untuk menambahkannya ke kanvas survei
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {CATEGORY_SECTIONS.map((cat) => {
          const items = TOOLBOX_ITEMS.filter((i) => i.category === cat.id);
          if (items.length === 0) return null;

          return (
            <div key={cat.id}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 px-1">
                {cat.label} ({items.length})
              </span>
              <div className="mt-1.5 space-y-1">
                {items.map((item) => (
                  <ToolboxCard key={item.type} item={item} onAdd={handleAddElement} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};

interface ToolboxCardProps {
  item: ToolboxItemDefinition;
  onAdd: (type: QuestionType) => void;
}

const ToolboxCard: React.FC<ToolboxCardProps> = ({ item, onAdd }) => {
  return (
    <button
      onClick={() => onAdd(item.type)}
      className="w-full text-left p-2 rounded-lg border border-zinc-200/70 dark:border-zinc-800 hover:border-[#e86f32] bg-white dark:bg-zinc-900/80 hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-all flex items-start gap-2.5 group shadow-xs cursor-pointer"
    >
      <div className="p-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 group-hover:bg-white dark:group-hover:bg-zinc-700 transition-colors shadow-xs mt-0.5 shrink-0">
        {item.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 group-hover:text-[#e86f32] truncate">
            {item.label}
          </span>
          <Plus className="w-3.5 h-3.5 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
        <p className="text-[10px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
          {item.description}
        </p>
      </div>
    </button>
  );
};
