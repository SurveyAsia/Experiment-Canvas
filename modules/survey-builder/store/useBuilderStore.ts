// modules/survey-builder/store/useBuilderStore.ts
import { create } from 'zustand';
import { produce } from 'immer';
import {
  SurveySchema,
  SurveyPage,
  SurveyElement,
  QuestionType,
  NavigationMode,
  ChoiceQuestionElement,
  SurveyTrigger,
  SurveyCalculatedValue,
  SurveyThemeConfig,
  ConditionalCompletedHtml,
} from '@/types/survey';
import { normalizeSurveySchema } from '@/lib/survey/schemaNormalizer';

// Helper to generate unique IDs
export const generateId = (prefix: string = 'elem') =>
  `${prefix}_${Math.random().toString(36).substring(2, 9)}`;

// Factory to create default elements based on type
export function createDefaultElement(type: QuestionType, counter: number = 1): SurveyElement {
  const base = {
    id: generateId('el'),
    name: `question_${counter}`,
    title: `Pertanyaan Tanpa Judul ${counter}`,
    isRequired: false,
    placeholder: '',
    description: '',
  };

  switch (type) {
    case 'text':
      return { ...base, type: 'text', maxLength: 255 };
    case 'textarea':
      return { ...base, type: 'textarea', maxLength: 1000 };
    case 'number':
      return { ...base, type: 'number', min: 0, max: 100000000 };
    case 'multipletext':
      return {
        ...base,
        type: 'multipletext',
        title: 'Informasi Kontak Lengkap',
        description: 'Silakan isi rincian isian di bawah ini',
        colCount: 2,
        items: [
          { id: generateId('item'), name: 'nama_depan', title: 'Nama Depan', placeholder: 'Budi', inputType: 'text', isRequired: true },
          { id: generateId('item'), name: 'nama_belakang', title: 'Nama Belakang', placeholder: 'Santoso', inputType: 'text', isRequired: false },
          { id: generateId('item'), name: 'email', title: 'Alamat Email', placeholder: 'budi@example.com', inputType: 'email', isRequired: true },
          { id: generateId('item'), name: 'telepon', title: 'Nomor WhatsApp / HP', placeholder: '08123456789', inputType: 'tel', isRequired: false },
        ],
      };
    case 'slider':
      return {
        ...base,
        type: 'slider',
        title: 'Skala Persentase / Nilai',
        description: 'Geser penunjuk untuk memilih nilai yang sesuai',
        min: 0,
        max: 100,
        step: 5,
        prefix: '',
        suffix: '%',
        minLabel: '0%',
        maxLabel: '100%',
      };
    case 'radio':
    case 'checkbox':
    case 'dropdown':
    case 'tagbox':
      return {
        ...base,
        type,
        choices: [
          { id: generateId('opt'), label: 'Opsi 1', value: 'opsi_1' },
          { id: generateId('opt'), label: 'Opsi 2', value: 'opsi_2' },
          { id: generateId('opt'), label: 'Opsi 3', value: 'opsi_3' },
          { id: generateId('opt'), label: 'Opsi 4', value: 'opsi_4' },
        ],
      };
    case 'imagepicker':
      return {
        ...base,
        type: 'imagepicker',
        title: 'Pilih Desain / Gambar Favorit',
        description: 'Klik salah satu atau beberapa kartu gambar di bawah ini',
        multiSelect: false,
        colCount: 3,
        choices: [
          {
            id: generateId('img'),
            value: 'desain_1',
            text: 'Pilihan Konsep 1',
            imageLink: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=400&q=80',
          },
          {
            id: generateId('img'),
            value: 'desain_2',
            text: 'Pilihan Konsep 2',
            imageLink: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400&q=80',
          },
          {
            id: generateId('img'),
            value: 'desain_3',
            text: 'Pilihan Konsep 3',
            imageLink: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&q=80',
          },
        ],
      };
    case 'rating':
      return {
        ...base,
        type: 'rating',
        ratingConfig: {
          maxRate: 5,
          minRateDescription: 'Sangat Tidak Puas',
          maxRateDescription: 'Sangat Puas',
        },
      };
    case 'region_hierarchy':
      return {
        ...base,
        type: 'region_hierarchy',
        title: 'Alamat Domisili',
        regionConfig: {
          levels: ['province', 'regency', 'district', 'village'],
          labels: {
            province: 'Provinsi',
            regency: 'Kota / Kabupaten',
            district: 'Kecamatan',
            village: 'Kelurahan / Desa',
          },
          saveFormat: 'composite',
        },
      };
    case 'matrix':
      return {
        ...base,
        type: 'matrix',
        title: 'Tabel Evaluasi & Kepuasan',
        matrixType: 'single',
        isAllRowsRequired: true,
        columns: [
          { id: generateId('col'), text: 'Sangat Buruk', value: '1' },
          { id: generateId('col'), text: 'Cukup', value: '2' },
          { id: generateId('col'), text: 'Baik', value: '3' },
          { id: generateId('col'), text: 'Sangat Baik', value: '4' },
        ],
        rows: [
          { id: generateId('row'), text: 'Kecepatan Pelayanan', value: 'kecepatan' },
          { id: generateId('row'), text: 'Keramahan Petugas', value: 'keramahan' },
          { id: generateId('row'), text: 'Kenyamanan Fasilitas', value: 'fasilitas' },
        ],
      };
    case 'matrixdropdown':
      return {
        ...base,
        type: 'matrixdropdown',
        title: 'Tabel Penilaian Multi-Input',
        description: 'Tabel evaluasi dengan variasi dropdown dan teks di setiap sel',
        rows: [
          { id: generateId('row'), text: 'Materi Pelatihan', value: 'materi' },
          { id: generateId('row'), text: 'Kinerja Instruktur', value: 'instruktur' },
          { id: generateId('row'), text: 'Fasilitas & Platform', value: 'fasilitas' },
        ],
        columns: [
          {
            id: generateId('col'),
            name: 'kepuasan',
            title: 'Tingkat Kepuasan',
            cellType: 'dropdown',
            choices: [
              { id: generateId('opt'), label: 'Sangat Puas', value: 'sangat_puas' },
              { id: generateId('opt'), label: 'Cukup Puas', value: 'cukup' },
              { id: generateId('opt'), label: 'Kurang Puas', value: 'kurang' },
            ],
          },
          {
            id: generateId('col'),
            name: 'komentar',
            title: 'Saran & Catatan',
            cellType: 'text',
            placeholder: 'Tulis komentar singkat...',
          },
        ],
      };
    case 'matrixdynamic':
      return {
        ...base,
        type: 'matrixdynamic',
        title: 'Riwayat Pengalaman / Entri Dinamis',
        description: 'Responden dapat menambahkan atau menghapus baris tabel secara mandiri',
        addRowText: 'Tambah Baris Baru',
        minRowCount: 1,
        maxRowCount: 10,
        columns: [
          {
            id: generateId('col'),
            name: 'nama',
            title: 'Nama Lengkap / Instansi',
            cellType: 'text',
            placeholder: 'Nama...',
          },
          {
            id: generateId('col'),
            name: 'peran',
            title: 'Peran / Jabatan',
            cellType: 'text',
            placeholder: 'Jabatan...',
          },
          {
            id: generateId('col'),
            name: 'status',
            title: 'Status',
            cellType: 'dropdown',
            choices: [
              { id: generateId('opt'), label: 'Aktif', value: 'aktif' },
              { id: generateId('opt'), label: 'Selesai', value: 'selesai' },
            ],
          },
        ],
      };
    case 'file':
      return {
        ...base,
        type: 'file',
        title: 'Unggah Dokumen / Berkas',
        description: 'Format yang didukung: PDF, JPG, PNG (Maks. 10 MB)',
        maxFileSizeMB: 10,
        maxFiles: 1,
        allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
      };
    case 'ranking':
      return {
        ...base,
        type: 'ranking',
        title: 'Urutan Prioritas Faktor Penting',
        description: 'Seret atau gunakan panah untuk menyusun urutan dari yang paling penting (teratas) ke paling bawah',
        choices: [
          { id: generateId('opt'), label: 'Kualitas Produk & Layanan', value: 'kualitas' },
          { id: generateId('opt'), label: 'Harga yang Kompetitif', value: 'harga' },
          { id: generateId('opt'), label: 'Kecepatan Pengiriman / Respon', value: 'kecepatan' },
          { id: generateId('opt'), label: 'Kemudahan Penggunaan Aplikasi', value: 'kemudahan' },
        ],
        randomizeChoices: false,
      };
    case 'boolean':
      return {
        ...base,
        type: 'boolean',
        title: 'Apakah Anda menyetujui syarat & ketentuan survei?',
        labelTrue: 'Ya, Setuju',
        labelFalse: 'Tidak Setuju',
        renderAs: 'switch',
      };
    case 'signaturepad':
      return {
        ...base,
        type: 'signaturepad',
        title: 'Tanda Tangan Elektronik',
        description: 'Bubuhkan tanda tangan Anda pada area kanvas di bawah ini menggunakan jari atau mouse',
        penColor: '#0f172a',
        backgroundColor: '#ffffff',
        clearButtonText: 'Bersihkan Tanda Tangan',
        canvasHeight: 160,
      };
    case 'expression':
      return {
        ...base,
        type: 'expression',
        title: 'Hasil Kalkulasi Otomatis',
        description: 'Nilai di bawah ini dihitung otomatis berdasarkan jawaban Anda',
        expression: '{question_1}',
        displayStyle: 'text',
        currencyPrefix: 'Rp ',
        decimalPlaces: 0,
      };
    case 'html':
      return {
        ...base,
        type: 'html',
        title: 'Bagian Penjelasan / Teks Berformat',
        htmlContent: '<div style="padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px;"><h4 style="font-weight: 600; color: #166534; margin: 0 0 4px 0;">Informasi Penting Responden</h4><p style="margin: 0; font-size: 13px; color: #15803d;">Semua jawaban yang Anda berikan akan dijaga kerahasiaannya dan hanya digunakan untuk keperluan riset.</p></div>',
      };
    case 'image':
      return {
        ...base,
        type: 'image',
        title: 'Banner Ilustrasi / Gambar Pengantar',
        imageLink: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&q=80',
        altText: 'Ilustrasi Survei',
        imageFit: 'cover',
        imageWidth: '100%',
        imageHeight: '220px',
      };
    case 'panel':
      return {
        ...base,
        type: 'panel',
        title: 'Grup Pertanyaan / Bagian',
        description: 'Wadah untuk mengelompokkan beberapa pertanyaan sekaligus',
        allowCollapse: true,
        isCollapsed: false,
        elements: [
          createDefaultElement('text', counter * 10 + 1),
          createDefaultElement('dropdown', counter * 10 + 2),
        ],
      };
    case 'paneldynamic':
      return {
        ...base,
        type: 'paneldynamic',
        title: 'Riwayat Pengalaman / Pendidikan (Dinamis)',
        description: 'Responden dapat menduplikasi grup formulir ini sesuai kebutuhan',
        minPanelCount: 1,
        maxPanelCount: 5,
        panelAddText: 'Tambah Entri Riwayat',
        panelRemoveText: 'Hapus Entri Ini',
        templateElements: [
          createDefaultElement('text', counter * 100 + 1),
          createDefaultElement('text', counter * 100 + 2),
        ],
      };
  }
}

const defaultInitialSurvey: SurveySchema = {
  id: 'survey_init_001',
  title: 'Kuesioner Baru',
  description: 'Silakan isi formulir survei berikut ini dengan lengkap dan jujur.',
  navigationMode: 'scroll',
  pages: [
    {
      id: 'page_init_001',
      title: 'Halaman 1',
      description: 'Bagian utama kuesioner',
      elements: [
        {
          id: 'el_init_nama_lengkap',
          name: 'nama_lengkap',
          type: 'text',
          title: 'Nama Lengkap Responden',
          placeholder: 'Masukkan nama lengkap Anda...',
          isRequired: true,
        },
        {
          id: 'el_init_domisili',
          name: 'domisili',
          type: 'region_hierarchy',
          title: 'Wilayah Tempat Tinggal',
          description: 'Pilih provinsi hingga kelurahan domisili saat ini',
          isRequired: true,
          regionConfig: {
            levels: ['province', 'regency', 'district', 'village'],
            labels: {
              province: 'Provinsi',
              regency: 'Kota / Kabupaten',
              district: 'Kecamatan',
              village: 'Kelurahan / Desa',
            },
            saveFormat: 'composite',
          },
        },
        {
          id: 'el_init_status_pekerjaan',
          name: 'status_pekerjaan',
          type: 'radio',
          title: 'Apakah saat ini Anda sedang bekerja?',
          isRequired: true,
          choices: [
            { id: 'opt_init_bekerja', label: 'Ya, bekerja aktif', value: 'bekerja' },
            { id: 'opt_init_tidak_bekerja', label: 'Tidak / Belum bekerja', value: 'tidak_bekerja' },
          ],
        },
        {
          id: 'el_init_kepuasan_kerja',
          name: 'kepuasan_kerja',
          type: 'rating',
          title: 'Tingkat Kepuasan di Tempat Kerja',
          description: 'Evaluasi seberapa puas Anda dengan lingkungan kerja saat ini',
          isRequired: true,
          visibleIf: "{status_pekerjaan} = 'bekerja'",
          ratingConfig: {
            maxRate: 5,
            minRateDescription: 'Sangat Tidak Puas',
            maxRateDescription: 'Sangat Puas',
          },
        },
      ],
    },
  ],
  theme: {
    themeName: 'orange',
    primaryColor: '#e86f32',
    fontFamily: 'Inter',
    borderRadius: 'md',
    headerView: 'card',
  },
  showCompletedPage: true,
  completedHtml: '<div style="text-align: center; padding: 24px;">\n  <h3 style="font-size: 20px; font-weight: bold; margin-bottom: 8px;">Terima Kasih, {nama_lengkap}!</h3>\n  <p style="color: #64748b; font-size: 14px;">Tanggapan Anda telah berhasil kami catat.</p>\n</div>',
};

export type StudioTab = 'designer' | 'logic' | 'theme';

interface DragItemData {
  source: 'toolbox' | 'canvas';
  questionType?: QuestionType;
  elementId?: string;
  sourcePageId?: string;
}

interface BuilderState {
  survey: SurveySchema;
  selectedElementId: string | null;
  activeDragItem: DragItemData | null;
  activePageId: string; // for multi-page wizard tab view in builder
  activeStudioTab: StudioTab;
  isInspectorOpen: boolean;
  isToolboxOpen: boolean;
  isToolboxExpanded: boolean;
  historyPast: SurveySchema[];
  historyFuture: SurveySchema[];
  historyFeedback: string | null;

  // Selection actions
  selectElement: (id: string | null) => void;
  toggleInspector: (open?: boolean) => void;
  toggleToolbox: (open?: boolean) => void;
  setIsToolboxExpanded: (expanded: boolean) => void;
  setActivePage: (pageId: string) => void;
  setActiveStudioTab: (tab: StudioTab) => void;
  setActiveDragItem: (item: DragItemData | null) => void;
  setHistoryFeedback: (msg: string | null) => void;

  // Element actions
  addElement: (pageId: string, element: SurveyElement, targetIndex?: number) => void;
  updateElement: (id: string, partial: Partial<SurveyElement>) => void;
  changeElementType: (id: string, newType: QuestionType) => void;
  removeElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  reorderElements: (pageId: string, activeId: string, overId: string) => void;

  // Page actions
  addPage: () => void;
  updatePage: (pageId: string, partial: Partial<SurveyPage>) => void;
  removePage: (pageId: string) => void;

  // Survey meta actions
  setNavigationMode: (mode: NavigationMode) => void;
  updateSurveyMeta: (title: string, description?: string) => void;
  loadSurvey: (schema: SurveySchema) => void;

  // Triggers actions
  addTrigger: (trigger: SurveyTrigger) => void;
  updateTrigger: (id: string, partial: Partial<SurveyTrigger>) => void;
  removeTrigger: (id: string) => void;

  // Calculated values actions (SurveyJS Standard)
  addCalculatedValue: (calc: SurveyCalculatedValue) => void;
  updateCalculatedValue: (id: string, partial: Partial<SurveyCalculatedValue>) => void;
  removeCalculatedValue: (id: string) => void;

  // Theme & Thank You Page actions
  updateTheme: (partial: Partial<SurveyThemeConfig>) => void;
  updateCompletedSettings: (settings: {
    completedHtml?: string;
    showCompletedPage?: boolean;
    navigateToUrl?: string;
    completedHtmlOnCondition?: ConditionalCompletedHtml[];
  }) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const MAX_HISTORY = 40;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let snapshotBeforeDebounce: SurveySchema | null = null;

const commitPendingSnapshot = (
  get: () => BuilderState,
  set: (state: Partial<BuilderState>) => void
) => {
  if (snapshotBeforeDebounce) {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    const { historyPast } = get();
    set({
      historyPast: [snapshotBeforeDebounce, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
    snapshotBeforeDebounce = null;
  }
};

export const useBuilderStore = create<BuilderState>((set, get) => ({
  survey: defaultInitialSurvey,
  selectedElementId: defaultInitialSurvey.pages[0]?.elements[0]?.id || null,
  activeDragItem: null,
  activePageId: defaultInitialSurvey.pages[0]?.id || '',
  activeStudioTab: 'designer',
  isInspectorOpen: true,
  isToolboxOpen: true,
  isToolboxExpanded: false,
  historyPast: [],
  historyFuture: [],
  historyFeedback: null,

  selectElement: (id) =>
    set({
      selectedElementId: id,
      ...(id !== null ? { isInspectorOpen: true } : {}),
    }),

  toggleInspector: (open) =>
    set((state) => ({
      isInspectorOpen: typeof open === 'boolean' ? open : !state.isInspectorOpen,
    })),

  toggleToolbox: (open) =>
    set((state) => ({
      isToolboxOpen: typeof open === 'boolean' ? open : !state.isToolboxOpen,
    })),

  setIsToolboxExpanded: (expanded) => set({ isToolboxExpanded: expanded }),

  setActivePage: (pageId) => set({ activePageId: pageId }),

  setActiveStudioTab: (tab) => set({ activeStudioTab: tab }),

  setActiveDragItem: (item) => set({ activeDragItem: item }),

  setHistoryFeedback: (msg) => set({ historyFeedback: msg }),

  addElement: (pageId, element, targetIndex) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      const page = draft.pages.find((p) => p.id === pageId);
      if (!page) return;
      if (typeof targetIndex === 'number' && targetIndex >= 0) {
        page.elements.splice(targetIndex, 0, element);
      } else {
        page.elements.push(element);
      }
    });

    set({
      survey: nextSurvey,
      selectedElementId: element.id,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updateElement: (id, partial) => {
    const { survey } = get();
    if (!snapshotBeforeDebounce) {
      snapshotBeforeDebounce = survey;
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      commitPendingSnapshot(get, set);
    }, 600);

    const nextSurvey = produce(survey, (draft) => {
      for (const page of draft.pages) {
        const index = page.elements.findIndex((el) => el.id === id);
        if (index !== -1) {
          page.elements[index] = { ...page.elements[index], ...partial } as SurveyElement;
          break;
        }
      }
    });

    set({
      survey: nextSurvey,
      historyFuture: [],
    });
  },

  changeElementType: (id, newType) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      for (const page of draft.pages) {
        const index = page.elements.findIndex((el) => el.id === id);
        if (index !== -1) {
          const current = page.elements[index];
          const defaultNew = createDefaultElement(newType);
          const preserved: Partial<SurveyElement> = {
            id: current.id,
            name: current.name,
            title: current.title,
            description: current.description,
            isRequired: current.isRequired,
            visibleIf: current.visibleIf,
          };
          if ('choices' in current && 'choices' in defaultNew) {
            (preserved as ChoiceQuestionElement).choices = (current as ChoiceQuestionElement).choices;
          }
          page.elements[index] = { ...defaultNew, ...preserved } as SurveyElement;
          break;
        }
      }
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  removeElement: (id) => {
    commitPendingSnapshot(get, set);
    const { survey, selectedElementId, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      for (const page of draft.pages) {
        const index = page.elements.findIndex((el) => el.id === id);
        if (index !== -1) {
          page.elements.splice(index, 1);
          break;
        }
      }
    });

    set({
      survey: nextSurvey,
      selectedElementId: selectedElementId === id ? null : selectedElementId,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  duplicateElement: (id) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    let newElementId: string | null = null;

    const nextSurvey = produce(survey, (draft) => {
      for (const page of draft.pages) {
        const index = page.elements.findIndex((el) => el.id === id);
        if (index !== -1) {
          const original = page.elements[index];
          const clone: SurveyElement = JSON.parse(JSON.stringify(original));
          clone.id = generateId('el');
          clone.name = `${original.name}_copy`;
          clone.title = `${original.title} (Salinan)`;
          page.elements.splice(index + 1, 0, clone);
          newElementId = clone.id;
          break;
        }
      }
    });

    set({
      survey: nextSurvey,
      selectedElementId: newElementId || get().selectedElementId,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  reorderElements: (pageId, activeId, overId) => {
    if (activeId === overId) return;
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();

    const nextSurvey = produce(survey, (draft) => {
      const page = draft.pages.find((p) => p.id === pageId);
      if (!page) return;
      const oldIndex = page.elements.findIndex((el) => el.id === activeId);
      const newIndex = page.elements.findIndex((el) => el.id === overId);

      if (oldIndex !== -1 && newIndex !== -1) {
        const [moved] = page.elements.splice(oldIndex, 1);
        page.elements.splice(newIndex, 0, moved);
      }
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  addPage: () => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const newPage: SurveyPage = {
      id: generateId('page'),
      title: `Halaman ${survey.pages.length + 1}`,
      description: '',
      elements: [],
    };

    const nextSurvey = produce(survey, (draft) => {
      draft.pages.push(newPage);
    });

    set({
      survey: nextSurvey,
      activePageId: newPage.id,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updatePage: (pageId, partial) => {
    const { survey } = get();
    if (!snapshotBeforeDebounce) {
      snapshotBeforeDebounce = survey;
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      commitPendingSnapshot(get, set);
    }, 600);

    const nextSurvey = produce(survey, (draft) => {
      const page = draft.pages.find((p) => p.id === pageId);
      if (page) {
        Object.assign(page, partial);
      }
    });

    set({
      survey: nextSurvey,
      historyFuture: [],
    });
  },

  removePage: (pageId) => {
    commitPendingSnapshot(get, set);
    const { survey, activePageId, historyPast } = get();
    if (survey.pages.length <= 1) return; // Keep at least one page

    const nextSurvey = produce(survey, (draft) => {
      draft.pages = draft.pages.filter((p) => p.id !== pageId);
    });

    const remainingPages = nextSurvey.pages;
    const nextActivePage =
      activePageId === pageId ? remainingPages[0].id : activePageId;

    set({
      survey: nextSurvey,
      activePageId: nextActivePage,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  setNavigationMode: (mode) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      draft.navigationMode = mode;
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updateSurveyMeta: (title, description) => {
    const { survey } = get();
    if (!snapshotBeforeDebounce) {
      snapshotBeforeDebounce = survey;
    }
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      commitPendingSnapshot(get, set);
    }, 600);

    const nextSurvey = produce(survey, (draft) => {
      draft.title = title;
      if (description !== undefined) {
        draft.description = description;
      }
    });

    set({
      survey: nextSurvey,
      historyFuture: [],
    });
  },

  loadSurvey: (schema) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    snapshotBeforeDebounce = null;
    const normalized = normalizeSurveySchema(schema);
    set({
      survey: normalized,
      selectedElementId: normalized.pages[0]?.elements[0]?.id || null,
      activePageId: normalized.pages[0]?.id || '',
      historyPast: [],
      historyFuture: [],
    });
  },

  addTrigger: (trigger) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.triggers) draft.triggers = [];
      draft.triggers.push(trigger);
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updateTrigger: (id, partial) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.triggers) return;
      const idx = draft.triggers.findIndex((t) => t.id === id);
      if (idx !== -1) {
        draft.triggers[idx] = { ...draft.triggers[idx], ...partial } as SurveyTrigger;
      }
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  removeTrigger: (id) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.triggers) return;
      draft.triggers = draft.triggers.filter((t) => t.id !== id);
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  addCalculatedValue: (calc) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.calculatedValues) draft.calculatedValues = [];
      draft.calculatedValues.push(calc);
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updateCalculatedValue: (id, partial) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.calculatedValues) return;
      const idx = draft.calculatedValues.findIndex((c) => c.id === id);
      if (idx !== -1) {
        draft.calculatedValues[idx] = { ...draft.calculatedValues[idx], ...partial };
      }
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  removeCalculatedValue: (id) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (!draft.calculatedValues) return;
      draft.calculatedValues = draft.calculatedValues.filter((c) => c.id !== id);
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
    });
  },

  updateTheme: (partial) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      draft.theme = { ...(draft.theme || {}), ...partial };
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
      historyFeedback: 'Tema kuesioner diperbarui',
    });
  },

  updateCompletedSettings: (settings) => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast } = get();
    const nextSurvey = produce(survey, (draft) => {
      if (settings.completedHtml !== undefined) draft.completedHtml = settings.completedHtml;
      if (settings.showCompletedPage !== undefined) draft.showCompletedPage = settings.showCompletedPage;
      if (settings.navigateToUrl !== undefined) draft.navigateToUrl = settings.navigateToUrl;
      if (settings.completedHtmlOnCondition !== undefined) draft.completedHtmlOnCondition = settings.completedHtmlOnCondition;
    });

    set({
      survey: nextSurvey,
      historyPast: [survey, ...historyPast.slice(0, MAX_HISTORY - 1)],
      historyFuture: [],
      historyFeedback: 'Pengaturan halaman selesai diperbarui',
    });
  },

  undo: () => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast, historyFuture } = get();
    if (historyPast.length === 0) return;

    const previous = historyPast[0];
    const newPast = historyPast.slice(1);

    const allElements = previous.pages.flatMap((p) => p.elements);
    const prevSelectedId = get().selectedElementId;
    const stillExists = allElements.some((el) => el.id === prevSelectedId);
    const targetElementId = stillExists ? prevSelectedId : allElements[0]?.id || null;

    set({
      survey: previous,
      selectedElementId: targetElementId,
      historyPast: newPast,
      historyFuture: [survey, ...historyFuture],
      historyFeedback: 'Tindakan dibatalkan (Undo)',
    });
  },

  redo: () => {
    commitPendingSnapshot(get, set);
    const { survey, historyPast, historyFuture } = get();
    if (historyFuture.length === 0) return;

    const next = historyFuture[0];
    const newFuture = historyFuture.slice(1);

    const allElements = next.pages.flatMap((p) => p.elements);
    const prevSelectedId = get().selectedElementId;
    const stillExists = allElements.some((el) => el.id === prevSelectedId);
    const targetElementId = stillExists ? prevSelectedId : allElements[0]?.id || null;

    set({
      survey: next,
      selectedElementId: targetElementId,
      historyPast: [survey, ...historyPast],
      historyFuture: newFuture,
      historyFeedback: 'Tindakan diulangi (Redo)',
    });
  },

  canUndo: () => get().historyPast.length > 0 || snapshotBeforeDebounce !== null,
  canRedo: () => get().historyFuture.length > 0,
}));
