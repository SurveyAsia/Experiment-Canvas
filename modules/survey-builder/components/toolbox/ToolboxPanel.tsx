// modules/survey-builder/components/toolbox/ToolboxPanel.tsx
'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
  ChevronRight,
  ChevronDown,
  X,
  Search,
  ArrowUp,
  ArrowDown,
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
    label: 'Teks Singkat',
    description: 'Kotak isian teks satu baris',
    icon: <Type className="w-4 h-4 text-[#e86f32]" />,
    category: 'text',
  },
  {
    type: 'textarea',
    label: 'Paragraf',
    description: 'Area teks multi-baris',
    icon: <AlignLeft className="w-4 h-4 text-[#e86f32]" />,
    category: 'text',
  },
  {
    type: 'number',
    label: 'Angka',
    description: 'Input nilai angka numerik',
    icon: <Hash className="w-4 h-4 text-[#e86f32]" />,
    category: 'text',
  },
  {
    type: 'multipletext',
    label: 'Teks Ganda',
    description: 'Beberapa isian dalam satu blok',
    icon: <LayoutGrid className="w-4 h-4 text-[#e86f32]" />,
    category: 'text',
  },
  {
    type: 'slider',
    label: 'Slider',
    description: 'Penggeser nilai angka',
    icon: <SlidersHorizontal className="w-4 h-4 text-[#e86f32]" />,
    category: 'text',
  },

  // 2. Pilihan & Skala
  {
    type: 'radio',
    label: 'Pilihan Tunggal',
    description: 'Pilihan satu jawaban',
    icon: <CircleDot className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'checkbox',
    label: 'Kotak Centang',
    description: 'Memilih banyak jawaban',
    icon: <CheckSquare className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'dropdown',
    label: 'Dropdown',
    description: 'Daftar pilihan drop-down',
    icon: <ChevronDownSquare className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'tagbox',
    label: 'Tagbox',
    description: 'Dropdown banyak pilihan',
    icon: <Tags className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'boolean',
    label: 'Ya / Tidak',
    description: 'Sakelar pilihan biner',
    icon: <ToggleLeft className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'rating',
    label: 'Rating',
    description: 'Skala bintang atau angka',
    icon: <Star className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'imagepicker',
    label: 'Pemilih Gambar',
    description: 'Pilihan bergambar',
    icon: <Images className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },
  {
    type: 'ranking',
    label: 'Peringkat',
    description: 'Mengurutkan prioritas pilihan',
    icon: <ListOrdered className="w-4 h-4 text-[#e86f32]" />,
    category: 'choice',
  },

  // 3. Matriks / Tabel
  {
    type: 'matrix',
    label: 'Matriks Tunggal',
    description: 'Tabel radio 1 per baris',
    icon: <Table2 className="w-4 h-4 text-[#e86f32]" />,
    category: 'matrix',
  },
  {
    type: 'matrixdropdown',
    label: 'Matriks Ganda',
    description: 'Tabel input multi-pilihan',
    icon: <TableProperties className="w-4 h-4 text-[#e86f32]" />,
    category: 'matrix',
  },
  {
    type: 'matrixdynamic',
    label: 'Matriks Dinamis',
    description: 'Tabel tambah baris dinamis',
    icon: <Rows3 className="w-4 h-4 text-[#e86f32]" />,
    category: 'matrix',
  },

  // 4. Kontainer / Pengelompokan
  {
    type: 'panel',
    label: 'Panel Grup',
    description: 'Wadah grup pertanyaan',
    icon: <FolderArchive className="w-4 h-4 text-[#e86f32]" />,
    category: 'container',
  },
  {
    type: 'paneldynamic',
    label: 'Panel Dinamis',
    description: 'Grup formulir dapat digandakan',
    icon: <Layers className="w-4 h-4 text-[#e86f32]" />,
    category: 'container',
  },

  // 5. Input Khusus & Elemen Presentasi
  {
    type: 'file',
    label: 'Unggah Berkas',
    description: 'Unggah dokumen atau file',
    icon: <UploadCloud className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
  {
    type: 'signaturepad',
    label: 'Tanda Tangan',
    description: 'Tanda tangan digital',
    icon: <PenTool className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
  {
    type: 'expression',
    label: 'Hasil Rumus',
    description: 'Perhitungan otomatis',
    icon: <Calculator className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
  {
    type: 'html',
    label: 'Teks HTML',
    description: 'Teks deskripsi / informasi',
    icon: <Code2 className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
  {
    type: 'image',
    label: 'Gambar Statis',
    description: 'Gambar atau banner',
    icon: <ImageIcon className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
  {
    type: 'region_hierarchy',
    label: 'Pilih Wilayah',
    description: 'Provinsi sampai Kelurahan (EMSIFA)',
    icon: <MapPin className="w-4 h-4 text-[#e86f32]" />,
    category: 'special',
  },
];

const CATEGORY_SECTIONS: { id: CategoryType; label: string }[] = [
  { id: 'text', label: 'Input Teks & Angka' },
  { id: 'choice', label: 'Pilihan & Skala' },
  { id: 'matrix', label: 'Matriks / Tabel' },
  { id: 'container', label: 'Kontainer' },
  { id: 'special', label: 'Khusus & Presentasi' },
];

export const ToolboxPanel: React.FC = () => {
  const {
    survey,
    activePageId,
    selectedElementId,
    addElement,
    selectElement,
    setActivePage,
    reorderElements,
    toggleToolbox,
    isToolboxExpanded: isExpanded,
    setIsToolboxExpanded: setIsExpanded,
  } = useBuilderStore();

  const [activeTab, setActiveTab] = useState<'toolbox' | 'treeview'>('toolbox');
  const [searchQuery, setSearchQuery] = useState('');
  const [componentSearch, setComponentSearch] = useState('');
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const handleOpenSearchFromRail = () => {
    setIsExpanded(true);
    setActiveTab('toolbox');
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  // macOS-style auto-hiding scrollbar: completely invisible until active scrolling
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleScroll = React.useCallback(() => {
    setIsScrolling(true);
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 800);
  }, []);

  React.useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);
  const [expandedPages, setExpandedPages] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    survey.pages.forEach((p) => {
      initial[p.id] = true;
    });
    return initial;
  });

  const togglePageExpand = (pageId: string) => {
    setExpandedPages((prev) => ({
      ...prev,
      [pageId]: !prev[pageId],
    }));
  };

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

  const handleSelectElement = (pageId: string, elementId: string) => {
    if (activePageId !== pageId) {
      setActivePage(pageId);
    }
    selectElement(elementId);

    setTimeout(() => {
      const el = document.getElementById(`survey-element-${elementId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
  };

  const totalQuestions = useMemo(() => {
    return survey.pages.reduce((acc, p) => acc + p.elements.length, 0);
  }, [survey.pages]);

  const filteredComponents = useMemo(() => {
    if (!componentSearch.trim()) return null;
    const q = componentSearch.toLowerCase();
    return TOOLBOX_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [componentSearch]);

  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return survey.pages;
    const q = searchQuery.toLowerCase();
    return survey.pages.map((p) => ({
      ...p,
      elements: p.elements.filter(
        (el) =>
          el.title?.toLowerCase().includes(q) ||
          el.name?.toLowerCase().includes(q) ||
          el.type?.toLowerCase().includes(q)
      ),
    }));
  }, [survey.pages, searchQuery]);

  // =========================================================================
  // 1. PURE ICON-ONLY RAIL (SURVEYJS CREATOR STANDARD — DEFAULT)
  // =========================================================================
  if (!isExpanded) {
    return (
      <aside className="w-[60px] bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full select-none shrink-0 z-10 transition-all duration-150">
        <div className="py-2.5 px-2 border-b border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 shrink-0">
          {/* Top Actions: Mode Toggles */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('toolbox');
              setIsExpanded(true);
            }}
            title="Katalog Komponen (Klik untuk membuka daftar lengkap & pencarian)"
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 bg-transparent text-[#e86f32]"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('treeview');
              setIsExpanded(true);
            }}
            title={`Outline Hierarki Pertanyaan (${totalQuestions} Pertanyaan - Klik untuk membuka)`}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors relative cursor-pointer shrink-0 bg-transparent text-[#e86f32]"
          >
            <Layers className="w-4 h-4" />
            {totalQuestions > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#e86f32]" />
            )}
          </button>

          {/* Quick Search Box Trigger */}
          <button
            type="button"
            onClick={handleOpenSearchFromRail}
            title="Cari Komponen (Klik untuk membuka panel pencarian)"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#e86f32] bg-transparent transition-colors cursor-pointer shrink-0"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Icon Rail */}
        <div
          onScroll={handleScroll}
          className={`flex-1 overflow-y-auto subtle-scrollbar ${
            isScrolling ? 'is-scrolling' : ''
          } py-2.5 px-2 flex flex-col items-center gap-2.5`}
        >
          {CATEGORY_SECTIONS.map((cat, catIdx) => {
            const items = TOOLBOX_ITEMS.filter((i) => i.category === cat.id);
            if (items.length === 0) return null;

            return (
              <div key={cat.id} className="w-9 flex flex-col items-center gap-2 shrink-0">
                {catIdx > 0 && (
                  <div className="w-9 flex justify-center my-0.5">
                    <div
                      className="w-5 h-[1.5px] bg-zinc-200 dark:bg-zinc-800 rounded-full shrink-0"
                      title={cat.label}
                    />
                  </div>
                )}
                {items.map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleAddElement(item.type)}
                    title={`${item.label} (${cat.label})\n${item.description}\n(Klik untuk menambahkan ke kanvas)`}
                    className="w-9 h-9 rounded-lg flex items-center justify-center border border-zinc-200/60 dark:border-zinc-800 bg-orange-50/40 dark:bg-orange-950/30 text-[#e86f32] hover:border-[#e86f32]/50 hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 hover:scale-105 active:scale-95 transition-all cursor-pointer group shrink-0 shadow-2xs [&_svg]:w-4 [&_svg]:h-4"
                  >
                    <div className="transition-transform group-hover:scale-110 flex items-center justify-center" style={{ color: '#e86f32' }}>
                      {item.icon}
                    </div>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </aside>
    );
  }

  // =========================================================================
  // 2. EXPANDED MODE (WITH LABELS & SEARCH, MAINTAINING CONSISTENT 36PX BOXES)
  // =========================================================================
  return (
    <aside className="absolute md:relative inset-y-0 left-0 z-20 w-72 max-w-[85vw] md:w-64 bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col h-full select-none shrink-0 shadow-2xl md:shadow-none transition-all duration-150">
      {/* Top Header with Tab Switcher & Collapse to Icon Rail */}
      <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 bg-zinc-50/60 dark:bg-zinc-850/40 gap-1.5">
        <div className="flex items-center flex-1 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('toolbox')}
            className={`flex-1 h-8 px-2 text-xs rounded-lg border transition-all flex items-center justify-center cursor-pointer ${
              activeTab === 'toolbox'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 hover:border-zinc-300 font-medium'
            }`}
          >
            <span>Komponen</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('treeview')}
            className={`flex-1 h-8 px-2 text-xs rounded-lg border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'treeview'
                ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold shadow-2xs'
                : 'border-zinc-200/80 dark:border-zinc-800 bg-transparent text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 hover:border-zinc-300 font-medium'
            }`}
          >
            <span>Outline</span>
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-[#fcf4f2] text-[#e86f32] border border-[#f7d3c2] dark:bg-[#e86f32]/10 dark:text-[#f2854b] dark:border-[#e86f32]/30">
              {totalQuestions}
            </span>
          </button>
        </div>

        {/* Close Button - Clean 'X' */}
        <button
          type="button"
          onClick={() => {
            setIsExpanded(false);
            setComponentSearch('');
          }}
          title="Tutup panel"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 border border-zinc-200/80 dark:border-zinc-800 shadow-2xs"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {activeTab === 'toolbox' ? (
        <>
          {/* Search bar */}
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative flex items-center h-10 rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs hover:border-zinc-300 dark:hover:border-zinc-700 focus-within:border-[#e86f32] dark:focus-within:border-[#e86f32] focus-within:ring-2 focus-within:ring-[#e86f32]/10 transition-all px-3">
              <Search className="w-3.5 h-3.5 text-[#e86f32] shrink-0 mr-2" />
              <input
                ref={searchInputRef}
                type="text"
                value={componentSearch}
                onChange={(e) => setComponentSearch(e.target.value)}
                placeholder="Cari komponen..."
                className="w-full bg-transparent text-xs text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none"
              />
              {componentSearch && (
                <button
                  type="button"
                  onClick={() => setComponentSearch('')}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 text-xs px-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* List with 1-by-1 Consistent 36px Boxes & Subtle Scrollbar */}
          <div
            onScroll={handleScroll}
            className={`flex-1 overflow-y-auto subtle-scrollbar ${
              isScrolling ? 'is-scrolling' : ''
            } p-3 space-y-3`}
          >
            {filteredComponents ? (
              <div>
                <div className="px-1 mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    Hasil Pencarian
                  </span>
                </div>
                {filteredComponents.length === 0 ? (
                  <p className="text-xs text-zinc-400 text-center py-4 italic">
                    Komponen tidak ditemukan
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {filteredComponents.map((item) => (
                      <ConsistentToolboxRow key={item.type} item={item} onAdd={handleAddElement} />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              CATEGORY_SECTIONS.map((cat) => {
                const items = TOOLBOX_ITEMS.filter((i) => i.category === cat.id);
                if (items.length === 0) return null;

                return (
                  <div key={cat.id}>
                    <div className="px-1 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                        {cat.label}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((item) => (
                        <ConsistentToolboxRow key={item.type} item={item} onAdd={handleAddElement} />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Detailed Outline Tree */
        <div className="flex-1 flex flex-col min-h-0">
          {/* Search bar in outline */}
          <div className="p-3 border-b border-zinc-200 dark:border-zinc-800">
            <div className="relative flex items-center h-10 rounded-lg border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs hover:border-zinc-300 dark:hover:border-zinc-700 focus-within:border-[#e86f32] dark:focus-within:border-[#e86f32] focus-within:ring-2 focus-within:ring-[#e86f32]/10 transition-all px-3">
              <Search className="w-3.5 h-3.5 text-[#e86f32] shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari pertanyaan..."
                className="w-full bg-transparent text-xs text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 text-xs px-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div
            onScroll={handleScroll}
            className={`flex-1 overflow-y-auto subtle-scrollbar ${
              isScrolling ? 'is-scrolling' : ''
            } p-2.5 space-y-1`}
          >
            {/* Pages & Hierarchy */}
            {filteredPages.map((page, pageIdx) => {
              const isPageActive = page.id === activePageId;
              const isExpanded = expandedPages[page.id] ?? true;

              return (
                <div
                  key={page.id}
                  className="rounded-xl border border-zinc-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden shadow-2xs"
                >
                  {/* Page Item Header */}
                  <div
                    onClick={() => setActivePage(page.id)}
                    className={`flex items-center justify-between px-2.5 py-2 cursor-pointer transition-colors ${
                      isPageActive
                        ? 'bg-[#fcf4f2] dark:bg-[#e86f32]/10 text-[#e86f32]'
                        : 'hover:bg-zinc-100/70 dark:hover:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePageExpand(page.id);
                        }}
                        className="p-0.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="text-xs font-semibold truncate">
                        Halaman {pageIdx + 1}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-[#fcf4f2] text-[#e86f32] border border-[#f7d3c2] dark:bg-[#e86f32]/10 dark:text-[#f2854b] dark:border-[#e86f32]/30 shrink-0">
                      {page.elements.length}
                    </span>
                  </div>

                  {/* Elements List */}
                  {isExpanded && (
                    <div className="py-2 px-2 space-y-1 border-t border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/30 dark:bg-zinc-900/30">
                      {page.elements.length === 0 ? (
                        <p className="text-[11px] text-zinc-400 text-center py-2 italic">
                          Halaman masih kosong
                        </p>
                      ) : (
                        page.elements.map((el, elIdx) => {
                          const isElementSelected = selectedElementId === el.id;
                          return (
                            <div
                              key={el.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectElement(page.id, el.id);
                              }}
                              className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg cursor-pointer transition-all text-xs ${
                                isElementSelected
                                  ? 'bg-[#e86f32] text-white shadow-xs font-medium'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300'
                              }`}
                            >
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <span
                                  className={`font-mono text-xs font-bold shrink-0 mt-0.5 ${
                                    isElementSelected ? 'text-white' : 'text-[#e86f32]'
                                  }`}
                                >
                                  {elIdx + 1}.
                                </span>
                                <span className="flex-1 leading-snug break-words whitespace-normal">
                                  {el.title || el.name}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {el.isRequired && (
                                  <span
                                    className={
                                      isElementSelected
                                        ? 'text-white font-bold text-xs'
                                        : 'text-red-500 font-bold text-xs'
                                    }
                                    title="Wajib Diisi"
                                  >
                                    *
                                  </span>
                                )}

                                <div className="hidden group-hover:flex items-center gap-0.5">
                                  {elIdx > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        reorderElements(page.id, el.id, page.elements[elIdx - 1].id);
                                      }}
                                      className={`p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                                        isElementSelected ? 'text-white' : 'text-zinc-400'
                                      }`}
                                      title="Pindah ke Atas"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {elIdx < page.elements.length - 1 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        reorderElements(page.id, el.id, page.elements[elIdx + 1].id);
                                      }}
                                      className={`p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 ${
                                        isElementSelected ? 'text-white' : 'text-zinc-400'
                                      }`}
                                      title="Pindah ke Bawah"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};

interface ConsistentToolboxRowProps {
  item: ToolboxItemDefinition;
  onAdd: (type: QuestionType) => void;
}

/**
 * Consistent 1-by-1 row with 36px (w-9 h-9) square icon box, exactly matching closed rail icons.
 */
const ConsistentToolboxRow: React.FC<ConsistentToolboxRowProps> = ({ item, onAdd }) => {
  return (
    <button
      type="button"
      onClick={() => onAdd(item.type)}
      title={item.label}
      className="w-full text-left p-1.5 rounded-lg border border-zinc-200/80 dark:border-zinc-800 hover:border-[#e86f32] dark:hover:border-[#e86f32] bg-white dark:bg-zinc-900/90 hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 transition-all flex items-center justify-between gap-2.5 group shadow-2xs hover:shadow-xs cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {/* Exact same 36px icon box as closed rail */}
        <div className="w-9 h-9 rounded-lg border border-zinc-200/60 dark:border-zinc-800 bg-orange-50/40 dark:bg-orange-950/30 text-[#e86f32] group-hover:bg-white dark:group-hover:bg-zinc-800 flex items-center justify-center shrink-0 shadow-2xs transition-colors [&_svg]:w-4 [&_svg]:h-4">
          {item.icon}
        </div>
        <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 group-hover:text-[#e86f32] truncate">
          {item.label}
        </span>
      </div>
      <Plus className="w-3.5 h-3.5 text-[#e86f32] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mr-1" />
    </button>
  );
};
