# Survey Creator Master Technical Specification (Enterprise Blueprint)

## 1. System Overview & State Architecture

- **Core Paradigm:** `SchemaDrivenReactiveArchitecture` di mana seluruh tampilan (`Canvas`, `PropertyGrid`, `LogicBuilder`, `PreviewMode`, `JsonEditor`, `TranslationTab`) memproyeksikan dan memutasi satu *Single Source of Truth* berupa `SurveySchema`.
- **AST Data Model:** `SurveySchema` disimpan sebagai *normalized reactive tree* (`Store` berbasis `Zustand`/`ReduxToolkit` + `Immer`, `MobX`, atau `Signals`) yang memisahkan `internalId` (immutable UUID untuk *framework rendering key* dan pelacakan DOM) dari `name` (mutable JSON key yang diekspos ke pengguna dan payload hasil).
- **Clean Serialization:** Proses serialisasi `AST` ke `SurveySchema` JSON membuang seluruh properti yang masih bernilai *default* agar payload tetap ringkas dan bersih.

### 1.1 Bidirectional Synchronization & `SelectionStateBus`

- **`SelectionStateBus` State:** Menyimpan `selectedElementId: string | null`, `selectedElementType: 'survey' | 'page' | 'panel' | 'question' | 'column'`, serta `activeTab: CreatorTab`.
- **Canvas-to-Inspector Sync:**
  1. Pengguna mengklik elemen pada `Canvas`.
  2. `SelectionStateBus` memperbarui `selectedElementId` dan `selectedElementType`.
  3. `PropertyGrid` me-render definisi properti kontekstual sesuai tipe elemen dan melakukan *auto-scroll* ke bagian atas panel.
- **Inspector-to-Canvas Sync:**
  1. Pengguna memilih elemen melalui `ObjectSelectorDropdown` di `PropertyGrid` atau node pada `TreeViewNavigator`.
  2. `SelectionStateBus` diperbarui.
  3. `Canvas` mengeksekusi `scrollIntoView({ behavior: 'smooth', block: 'center' })` dan mengaktifkan `SelectedState` pada elemen target.
- **Toolbox-to-Canvas Sync:** Aksi *drag-and-drop* atau *single-click* dari `ToolboxPanel` menyisipkan node baru ke `AST`, langsung memindahkan `selectedElementId` ke node baru, dan membuka konteksnya di `PropertyGrid`.

### 1.2 `UndoRedoHistory` Engine

- **Command Pattern (`TransactionPatch`):** Setiap mutasi `SurveySchema` (drag-and-drop, penambahan/penghapusan elemen, perubahan properti, edit JSON) dibungkus dalam transaksi `JSONPatch` (RFC 6902: `op`, `path`, `value`, `oldValue`) dan didorong ke `HistoryStack`.
- **Input Typing Debouncing:** Mutasi pengetikan teks (*inline editing* atau input teks di `PropertyGrid`) menerapkan `debounce` sebesar `400ms–600ms` sehingga pengetikan satu frasa/kalimat terekam sebagai satu transaksi `Undo`, bukan per karakter.
- **Stack Metadata:** Menyimpan `undoCount`, `redoCount`, dan `lastTransactionLabel` untuk ditampilkan pada `TopActionBar` serta *toast notification*.

### 1.3 `ReferenceIntegrity` & `AutoRefactoring`

- **Automatic Dependency Refactoring:**
  1. Ketika properti `name` sebuah pertanyaan diubah (misal dari `question1` menjadi `usia_responden`), `ReferenceIntegrityEngine` memindai seluruh `AST`.
  2. Seluruh referensi ekspresi `{question1}` diperbarui secara atomik di dalam `visibleIf`, `enableIf`, `requiredIf`, `defaultValueExpression`, `resetValueIf`, `setValueIf`, `expression`, `choicesFromQuestion`, `triggers`, `completedHtmlOnCondition`, dan `TextPiping` pada `title`/`description`/`html`.
  3. Seluruh perubahan refactoring dibungkus bersama perubahan `name` dalam satu transaksi `UndoRedoHistory`.
- **`DependencyDeletionWarning`:**
  1. Sebelum mengeksekusi penghapusan node (`Question`, `Page`, `Panel`), sistem menjalankan `findDependents(targetName)`.
  2. Jika ditemukan dependensi aktif, tampilkan dialog peringatan spesifik yang mencantumkan lokasi referensi (contoh: *"Pertanyaan ini digunakan oleh kondisi logika pada Q5 dan Q8"*), alih-alih membiarkan ekspresi rusak secara diam-diam.

---

## 2. Workspace Layout & Navigation Zones

- **Layout Paradigm:** `DockedWorkspaceLayout` terdiri dari empat zona utama dengan dukungan *collapsible sidebars* dan *resizable panels* untuk menjaga ruang kerja `Canvas` tetap optimal di berbagai resolusi.

### 2.1 `TopActionBar` (Global Header)

- **`TabSwitcher` (Left/Center):** Navigasi instan tanpa *page reload* antar modul: `Designer`, `Preview`, `Logic`, `JsonEditor`, `Themes`, `Translations`, dan `PdfPreview`.
- **`GlobalActionControls` (Right):**
  - `UndoButton` & `RedoButton`: Menampilkan indikator jumlah riwayat aksi yang tersedia.
  - `AutoSaveStatusIndicator`: Menampilkan state sinkronisasi server (`Saving...`, `Saved`, `UnsavedChanges`, `SyncError`).
  - `ToolboxSearchTrigger`: Pintasan pencarian cepat komponen.
  - `PageNavigatorDropdown`: Daftar seluruh halaman untuk melompat cepat pada survei berukuran besar.
  - `SchemaStatusBadge` & `PublishControls`: Indikator `Draft` / `Published` dan pemicu `VersionHistory`.

### 2.2 `ToolboxPanel` (Left Sidebar — Tab 1)

- **Component Grouping:** Menampilkan katalog komponen dalam mode `CategorizedList` (*Choice*, *Text & Input*, *Rating & Scales*, *Matrix/Grids*, *Containers*, *Special & Media*, *Custom/Composite*) atau `FlatList` dengan `FilterableSearchInput`.
- **Responsive Modes:**
  - `ExpandedMode`: Menampilkan ikon + label teks komponen (viewport `>= 1280px`).
  - `CompactMode`: Otomatis beralih hanya menampilkan ikon + *hover tooltip* saat viewport `< 1280px` atau saat `PropertyGrid` diperlebar oleh pengguna.
- **Dual Insertion Interactions:**
  - `DragAndDrop`: Menyeret item dari `ToolboxPanel` langsung ke titik koordinat spesifik di `Canvas`.
  - `SingleClickAppend`: Klik tunggal langsung menambahkan komponen ke urutan paling bawah pada `activePage`.

### 2.3 `TreeViewNavigator` / `DocumentOutline` (Left Sidebar — Tab 2)

- **Placement:** Toggle tab pada sidebar kiri bersebelahan dengan `ToolboxPanel`.
- **Hierarchical View:** Menampilkan struktur pohon ringkas seluruh survei (`SurveyRoot` → `Page` → `Panel` / `DynamicPanel` → `Question`) lengkap dengan ikon tipe elemen dan status tersembunyi/logika.
- **Cross-Page Tree Reordering:** Mendukung *drag-and-drop* node langsung di dalam pohon untuk memindahkan pertanyaan atau panel lintas halaman secara instan pada survei berkapasitas `50–200+` pertanyaan tanpa harus melakukan *scrolling* panjang di `Canvas`.
- **Quick Focus:** Klik node pada `TreeViewNavigator` memicu `SelectionStateBus` dan men-scroll `Canvas` ke elemen tersebut.

### 2.4 `DesignSurface` (`Canvas` — Center Area)

- **WYSIWYG Rendering:** Menggunakan *rendering engine* yang identik dengan `SurveyRunner` produksi, dibungkus oleh lapisan interaktif `AdornerLayer`.
- **Viewport Framing:** Memiliki *scrollable container* dengan *dynamic viewport padding*, indikator batas `PageCard` yang kontras, dan dukungan `CanvasVirtualization`.

### 2.5 `PropertyGrid` (Right Sidebar — Inspector)

- **Contextual Binding:** Secara otomatis merender skema properti yang relevan dengan `selectedElementType` (`SurveyRoot`, `Page`, `Panel`, `Question`, atau `MatrixColumn`).
- **Resizable Width:** Dilengkapi `ResizeHandle` pada tepi kiri agar pengguna dapat memperlebar panel saat mengedit tabel `Choices`, `Validators`, atau `Expression` panjang.
- **Collapse Toggle:** Dapat dilipat penuh agar `Canvas` mendapat ruang maksimal; otomatis terbuka kembali saat pengguna mengklik `SettingsIcon` (ikon roda gigi) pada `QuestionCard`.

---

## 3. Canvas (Design Surface) Core Mechanics

### 3.1 `SurveyHeaderDesigner` & `WelcomePageDesigner`

- **`SurveyHeaderDesigner`:** Area khusus paling atas di `Canvas` untuk mengedit:
  - `logo`: Upload gambar langsung (*drag-and-drop* atau *file picker*), pengaturan `logoPosition` (`left`, `right`, `top`, `bottom`, `none`), serta skala ukuran (`logoWidth`, `logoHeight`, `logoFit`).
  - `SurveyTitle` & `SurveyDescription`: *Inline editing* langsung di atas header kanvas.
- **`WelcomePageDesigner` (`firstPageIsStarted`):**
  - Mode khusus yang menjadikan halaman pertama (`pages[0]`) sebagai layar sambutan (*Welcome Screen*).
  - Secara otomatis menyembunyikan penomoran soal dan `ProgressBar` pada halaman pembuka serta menampilkan tombol `StartSurveyButton` (`startSurveyText` dapat diedit secara *inline*).

### 3.2 `PageManagement` (`PageCRUD`)

- **`GhostPagePattern`:**
  - Di bagian paling bawah `Canvas`, selalu tampil satu kartu halaman bayangan (*Add New Page / Drop a question here*).
  - Node *Ghost Page* tidak masuk ke `SurveySchema` sampai pengguna mengisi judul halaman, menekan `+ Add Question`, atau menjatuhkan komponen ke dalamnya.
  - Begitu *Ghost Page* termaterialisasi menjadi halaman nyata, satu *Ghost Page* baru otomatis muncul di bawahnya.
- **`PageHeaderAdorners`:**
  - `InlineTitleAndDescription`: Klik langsung untuk mengedit `page.title` dan `page.description`.
  - `DuplicatePage`: Melakukan *deep clone* seluruh isi halaman dengan *auto-rename* seluruh `name` agar tetap unik secara global.
  - `DeletePage`: Menghapus halaman; jika halaman berisi elemen, tampilkan konfirmasi atau `UndoToast` pemulihan cepat.
  - `CollapseExpandPage`: Meringkas seluruh isi halaman menjadi satu baris header untuk mempermudah pengurutan halaman pada survei panjang.
  - `PageDragHandle`: Menggeser urutan halaman secara vertikal di `Canvas`.
- **Page View Modes:**
  - `AllPagesMode`: Seluruh halaman di-render vertikal menyambung.
  - `SinglePageMode`: Hanya me-render satu halaman aktif (`activePageId`) untuk fokus desain dan performa tinggi pada survei raksasa.

### 3.3 `DragAndDropEngine` Rules

- **Implementation Standard:** Menggunakan *custom pointer-based DnD engine* (contoh: `@dnd-kit` atau *custom pointer event manager*), bukan HTML5 Drag API bawaan, demi akurasi *hit-testing*, kontrol animasi, dan *auto-scroll*.
- **`VerticalReordering`:**
  - Deteksi koordinat `Y` kursor relatif terhadap `QuestionCard` target: zona atas (`0%–35%`), zona bawah (`65%–100%`).
  - Render `HorizontalBlueInsertionLine` dengan bulatan penanda di ujungnya tepat di celah antar kartu tanpa menggeser tinggi kartu secara agresif (*zero layout thrashing*).
- **`SideBySideLayout` (Multi-Column Inline):**
  - Deteksi zona tepi kiri (`0%–15%` lebar kartu) dan tepi kanan (`85%–100%` lebar kartu) pada target.
  - Indikator drop berubah menjadi `VerticalInsertionBar` setinggi kartu target.
  - Pada event `onDrop`, sistem mengubah properti elemen sisi kanan menjadi `startWithNewLine: false` dan membagi proporsi kolom via CSS Grid/Flexbox (batas maksimal yang direkomendasikan: `3–4` elemen per baris).
- **`NestedContainerDrop` (`Panel` & `DynamicPanel`):**
  - Ketika kursor masuk ke zona tengah kontainer (`20%–80%`), sorot area dalam kontainer dengan *dashed border* dan latar aksen lembut.
  - **Auto-Expand on Hover:** Jika `Panel` dalam keadaan `collapsed`, menahan kursor di atas header `Panel` selama `> 500ms` secara otomatis membuka (`expand`) kontainer tersebut.
  - **Recursion Guardrail:** Tolak operasi drop jika `sourceNode` adalah *ancestor* atau identik dengan `targetContainer` (mencegah *infinite circular nesting*).
- **`CrossPageMove` & `EdgeAutoScroll`:**
  - Kursor dalam zona `10%` tepi atas atau bawah viewport `Canvas` memicu `smoothAutoScroll` dengan akselerasi progresif.
  - Drop langsung di atas `PageHeader` halaman lain menyisipkan elemen ke indeks `0` halaman tujuan.
- **`VisualFeedback`:**
  - Kursor diikuti `FloatingGhostPill` ringkas (ikon tipe komponen + potongan judul).
  - Posisi asal elemen di `Canvas` berubah menjadi `DimmedPlaceholder` (`opacity: 0.3`).

### 3.4 `QuestionCard` `Adorners` & `VisualLogicBadges`

- **Progressive Disclosure States:**
  - `IdleState`: Tampilan bersih identik dengan `SurveyRunner`, tanpa border kontrol atau tombol aksi.
  - `HoverState`: Memunculkan border tipis transparan, `TopCenterDragHandle` (ikon 6 titik), dan *subtle elevation shadow*.
  - `SelectedState`: Border aksen utama (`2px solid`) dan `FloatingActionBar` pada posisi tetap (bawah-kanan atau atas-kanan kartu) dengan *zero layout shift*.
- **`QuestionCard` `QuickActionBar`:**
  1. `QuestionTypeConverter` (Dropdown): Mengubah tipe pertanyaan di tempat (misal `radiogroup` → `checkbox` → `dropdown`) dengan mekanisme **`PropertyPreservation`** (mempertahankan properti kompatibel seperti `name`, `title`, `description`, `isRequired`, `choices`, `visibleIf`, `enableIf`, serta membersihkan properti eksklusif tipe lama secara aman).
  2. `DuplicateAction`: Kloning node tepat di bawah elemen asal, menghasilkan `name` unik baru (misal `q_kepuasan` → `q_kepuasan_1`), dan memindahkan seleksi ke kartu hasil duplikasi.
  3. `RequiredToggle`: Saklar cepat untuk `isRequired: boolean`; secara *real-time* menampilkan/menyembunyikan simbol asterisk merah (`*`) pada judul.
  4. `DeleteAction`: Menjalankan pengecekan `ReferenceIntegrity`, menghapus elemen, mencatat ke `UndoRedoHistory`, dan memindahkan seleksi ke elemen sebelumnya atau halaman induk.
  5. `SettingsIcon` (Gear): Memastikan `PropertyGrid` terbuka dan fokus pada elemen tersebut.
- **`VisualLogicBadges`:**
  - Menampilkan *micro-badges* informatif di pojok kartu pertanyaan: ikon *cabang/bolt* (memiliki `visibleIf` / `enableIf` / `requiredIf`), ikon *kalkulator* (terlibat dalam `expression` / `calculatedValues`), dan ikon *gembok* (`readOnly: true`).
  - Klik pada badge langsung menavigasi ke `VisualLogicBuilder` dalam mode terfilter khusus untuk pertanyaan terkait.

### 3.5 `InCanvasInlineEditing` & `DynamicTextPiping`

- **Title & Description Editing:** Klik langsung teks pada kartu untuk mengedit; nomor pertanyaan otomatis (misal `1.`, `2.`) di-render terpisah agar tidak ikut teredit.
- **`RichTextFormattingPopover`:** Saat teks diblok di dalam judul, deskripsi, atau `HTMLBlock`, munculkan *floating mini-toolbar* (*Bold*, *Italic*, *Link*, *Insert Dynamic Variable*).
- **`DynamicTextPiping` (`{` Trigger):**
  1. Saat pengguna mengetik karakter `{` di input teks *inline* mana pun (judul, deskripsi, opsi, `HTMLBlock`, `completedHtml`), tampilkan `AutocompletePopover` berisi daftar `name` & `title` pertanyaan sebelumnya, `calculatedValues`, dan variabel sistem.
  2. Memilih item menyisipkannya sebagai *interactive pill/chip* (`{questionName}`) berwarna lembut agar pengguna non-teknis tidak merusak sintaks kurung kurawal.
- **`InlineChoiceEditing` & Keyboard Flow:**
  - Klik langsung teks opsi untuk mengedit.
  - `Enter`: Membuat opsi baru tepat di bawah opsi aktif dan memindahkan fokus kursor ke opsi baru tersebut.
  - `Backspace` (pada opsi kosong): Menghapus opsi tersebut dan mengembalikan fokus ke opsi di atasnya.
  - `ArrowUp` / `ArrowDown` / `Tab`: Navigasi cepat antar baris opsi.
  - **In-Place Option Reordering & Deletion:** Saat `QuestionCard` dalam `SelectedState`, setiap opsi menampilkan `MiniDragHandle` (kiri) dan tombol hapus `-` (kanan). Event drag opsi wajib memanggil `event.stopPropagation()` (*Event Isolation*) agar tidak memicu drag `QuestionCard` induk.
- **`SpecialChoices` (`GhostToggles`):**
  - Tampilkan tombol `+ Add Item` secara inline di bawah daftar opsi.
  - Di bawahnya, tampilkan toggle opsi spesial dalam kondisi *dimmed* (`opacity: 0.45`) saat nonaktif; satu klik langsung mengaktifkannya ke `SurveySchema`:
    - `Other (Describe)` (`showOtherItem: true`): Label dapat diedit *inline*, langsung memunculkan preview kotak komentar.
    - `None of the above` (`showNoneItem: true`): Pada runtime `checkbox`, memilih opsi ini otomatis men-uncheck seluruh opsi lain.
    - `Select All` (`showSelectAllItem: true`): Khusus tipe `checkbox`.
    - `Refuse to answer` (`showRefuseItem: true`) & `Don't know` (`showDontKnowItem: true`): Opsi standar riset pasar dan akademik.
- **`ImagePicker` Inline Upload:** Kartu berpola garis putus-putus (`+ Choose Image`) di akhir grid yang mendukung *desktop file drop*, menampilkan *upload progress bar*, serta aksi *Replace* dan *Delete* saat hover thumbnail.

### 3.6 `BulkEdit` (`FastEntryModal`) & `MatrixManipulation`

- **`FastEntryModal` (`BulkEdit`):**
  - Modal berbasis `textarea` untuk *copy-paste* ratusan baris opsi sekaligus dari Excel/Spreadsheet/Notepad.
  - Mendukung sintaks delimiter pipe `value|Display Text` (contoh: `ID|Indonesia`); jika tanpa pipe, `value` dan `text` disamakan otomatis.
  - Saat disimpan, sistem menerapkan algoritma *diffing* berdasarkan `value` agar opsi yang sudah ada tidak kehilangan properti tambahan (`visibleIf`, `enableIf`, `imageLink`).
- **`MatrixManipulation` (In-Canvas):**
  - Menampilkan tombol `+ Add Row` pada tepi bawah tabel dan `+ Add Column` pada tepi kanan header tabel.
  - Klik langsung sel header baris/kolom untuk *inline rename*; tombol hapus (`×`) muncul saat hover.
  - Khusus `MatrixDropdown` dan `MatrixDynamic`, setiap header kolom memiliki `CellTypeSwitcherIcon` untuk mengganti tipe sel kolom (`dropdown`, `checkbox`, `text`, `rating`, `boolean`, dll.) secara langsung di kanvas.

---

## 4. Toolbox Component Catalog & Custom Reusables

### 4.1 Base Component Catalog

| Category | Component Name (`type`) | JSON Output Type | Specific Functionality & Canvas Behavior |
| :--- | :--- | :--- | :--- |
| **Choice** | **Radio Button Group** (`radiogroup`) | `string \| number` | Pilihan tunggal. Mendukung multi-kolom (`colCount`), `SpecialChoices`, dan *inline clear button* pada preview/runtime. |
| **Choice** | **Checkboxes** (`checkbox`) | `Array<string \| number>` | Pilihan jamak. Mendukung `showSelectAllItem`, `showNoneItem`, serta validasi batas pilihan (`minSelectedChoices`, `maxSelectedChoices`). |
| **Choice** | **Dropdown** (`dropdown`) | `string \| number` | Pilihan tunggal menu tarik-turun. Di `Canvas`, klik membuka daftar opsi inline untuk diedit; mendukung *searchable* & *lazy loading* via API. |
| **Choice** | **Multi-Select Dropdown / Tag Box** (`tagbox`) | `Array<string \| number>` | Dropdown pencarian dengan tampilan *chips/tags*. Ideal untuk daftar pilihan `> 20` item. |
| **Choice** | **Ranking** (`ranking`) | `Array<string>` | Responden mengurutkan item via drag-and-drop. Di `Canvas`, designer mengedit urutan awal; mendukung *carry-forward* dari jawaban `checkbox` sebelumnya. |
| **Choice** | **Image Picker** (`imagepicker`) | `string \| Array<string>` | Pilihan visual berbasis gambar atau video (`multiSelect: boolean`). Mendukung upload inline pada kartu dan toggle `showLabel`. |
| **Choice** | **Yes/No (Boolean)** (`boolean`) | `boolean` (atau custom value) | Saklar toggle dua kondisi (*pill switch* atau *radio style*). Label `labelTrue` / `labelFalse` dapat diedit langsung secara inline di `Canvas`. |
| **Text & Input** | **Single-Line Input** (`text`) | `string \| number` | Input satu baris dengan varian `inputType`: `text`, `email`, `number`, `date`, `datetime-local`, `time`, `month`, `week`, `tel`, `url`, `password`, `color`, `range`. Mendukung `InputMasking`. |
| **Text & Input** | **Long Text / Comment** (`comment`) | `string` | Textarea multi-baris dengan kontrol cepat untuk `autoGrow` dan penghitung batas karakter (`maxLength`). |
| **Text & Input** | **Multiple Textboxes** (`multipletext`) | `Object` (`{ [itemKey]: val }`) | Grup input teks singkat dalam satu `QuestionCard` (contoh: Nama Depan, Nama Belakang, Kota). Mendukung tambah/hapus sub-item secara inline. |
| **Rating & Scales** | **Rating Scale** (`rating`) | `number \| string` | Skala penilaian dengan `rateType`: `labels` (buttons), `stars`, atau `smileys`. Teks `minRateDescription` / `maxRateDescription` dapat diedit langsung di ujung skala. |
| **Rating & Scales** | **NPS (Net Promoter Score)** (`rating` preset) | `number` (`0–10`) | Preset skala `0–10` dengan label ekstrem siap pakai dan dukungan kalkulasi kategori Detractor/Passive/Promoter. |
| **Rating & Scales** | **Slider** (`slider`) | `number \| [number, number]` | Slider interaktif nilai tunggal maupun rentang (`RangeSlider` 2 thumb) dengan properti `min`, `max`, `step`, dan label segmen. |
| **Matrix / Grids** | **Single-Select Matrix** (`matrix`) | `Object` (`{ [rowKey]: colVal }`) | Tabel skala Likert: satu pilihan radio per baris. Mendukung tambah/hapus baris & kolom inline. |
| **Matrix / Grids** | **Multi-Select Matrix / Dropdown** (`matrixdropdown`) | `Object` (`{ [rowKey]: { [colKey]: val } }`) | Baris statis di mana setiap kolom memiliki tipe sel berbeda (`dropdown`, `checkbox`, `text`, `rating`, `boolean`, `expression`). |
| **Matrix / Grids** | **Dynamic Matrix** (`matrixdynamic`) | `Array<Object>` | Sama seperti `matrixdropdown`, namun responden dapat menambah/menghapus baris secara dinamis saat pengisian (contoh: daftar anggota keluarga). |
| **Containers** | **Panel (Static)** (`panel`) | *Flattened* (tidak membungkus key JSON) | Wadah pengelompokan visual untuk tata letak multi-kolom, judul sub-bagian, dan penerapan `visibleIf`/`enableIf` massal. |
| **Containers** | **Dynamic Panel (Repeater)** (`paneldynamic`) | `Array<Object>` | Wadah yang dapat diduplikasi berkali-kali oleh responden (contoh: Riwayat Pendidikan). Mendukung `renderMode`: `list`, `progressTop`, `progressBottom`, atau `tab`. |
| **Special & Media** | **File Upload** (`file`) | `Array<FileMetadata \| Base64>` | Unggah file/gambar dengan `acceptedTypes`, batas `maxSize`, `allowMultiple`, dan dukungan akses kamera langsung pada perangkat mobile. |
| **Special & Media** | **Signature Pad** (`signaturepad`) | `string` (Data URL / SVG) | Kanvas tanda tangan digital (mouse & touch) dengan pengaturan `penColor`, `backgroundColor`, dan rasio dimensi. |
| **Special & Media** | **HTML Block** (`html`) | *None* (Read-only) | Menyisipkan instruksi kaya format, tabel statis, atau *embed iframe* dengan dukungan Rich Text/HTML Editor dan interpolasi `TextPiping` `{q1}`. |
| **Special & Media** | **Image (Display)** (`image`) | *None* (Read-only) | Menampilkan gambar statis, diagram, atau video pendukung soal tanpa meminta input jawaban. |
| **Special & Media** | **Expression (Calculated)** (`expression`) | `number \| string \| boolean` | Field *read-only* yang mengevaluasi formula secara *real-time* (contoh: `sum({matrix.harga}) * 1.11` atau total skor kuis). |

### 4.2 `InputMasking` Specification

- **Target Component:** Diaktifkan melalui properti `maskType` pada `Single-Line Input` (`text`) dan sel teks pada `Matrix` / `MultipleTextboxes`.
- **`PatternMask`:** Memaksa pola karakter tetap saat pengetikan *real-time* (contoh: NIK `999999-999999-9999`, Nomor Telepon `+62 999-9999-9999`, atau Plat Nomor).
- **`CurrencyMask` & `NumericMask`:** Mengonfigurasi pemisah ribuan otomatis, simbol mata uang (`prefix`/`suffix`, contoh `Rp `, `$`), jumlah presisi desimal (`precision`), dan rentang `min`/`max`.
- **`saveMaskedValue` Toggle:** Menentukan apakah data hasil survei menyimpan string terformat (misal `"Rp 1.500.000"`) atau angka mentah ter-unmask (`1500000`) ke JSON hasil.

### 4.3 `CompositeQuestions` & `QuestionLibrary` (Custom Reusables)

- **`CompositeQuestions`:**
  - Mekanisme menggabungkan beberapa komponen dasar beserta logika internalnya menjadi satu item kustom pada `ToolboxPanel`.
  - Contoh implementasi: Komponen **"Alamat Indonesia"** yang membungkus *Cascading Dropdown* (`Provinsi` → `Kota/Kabupaten` → `Kecamatan`) + `Kode Pos` tervalidasi sebagai satu objek tunggal di `Canvas`.
- **`QuestionLibrary` / `QuestionBank`:**
  - Panel/modal pencarian untuk menarik pertanyaan standar organisasi yang sudah tervalidasi secara metodologi ke dalam `Canvas`.
  - **Insertion Modes:**
    - `CopyMode`: Menyalin definisi JSON pertanyaan secara independen agar bebas dimodifikasi lokal.
    - `LinkedMode`: Mempertahankan referensi ke ID template pusat agar pembaruan standar di pustaka dapat disinkronkan.

---

## 5. Property Grid (Inspector) Specifications

### 5.1 Inspector Header Utilities

- **`ObjectSelectorDropdown`:** Menampilkan pohon hierarki seluruh elemen (`Survey` → `Page 1` → `Panel 1` → `Question 1`) untuk berpindah target inspektor secara instan.
- **`PropertySearchBar`:** Penyaringan *real-time* berdasarkan label maupun nama properti JSON; secara otomatis membuka (*auto-expand*) seluruh accordion kategori yang cocok (contoh: pencarian `"random"` langsung menampilkan `choicesOrder`).
- **`SmartVisibility` Rules:** Menyembunyikan properti kondisional secara otomatis agar antarmuka tetap ringkas (contoh: `otherErrorText` dan `otherPlaceholder` hanya di-render jika `showOtherItem === true`).

### 5.2 Property Categories, Controls & JSON Impact

#### 1. `General`
- **`name`** (`TextInput` + uniqueness validator): Key JSON pada output hasil; memicu `AutoRefactoring` saat diubah.
- **`title` & `description`** (`MultilineText` / `RichText` + `TextPiping`): Label utama dan catatan penjelas elemen.
- **`isVisible`, `isReadOnly`, `isRequired`** (`ToggleSwitch`): Mengatur visibilitas awal, status baca-saja, dan kewajiban pengisian.
- **`placeholder`** (`TextInput`): Teks petunjuk kosong pada `text`, `comment`, `dropdown`, `tagbox`.
- **`defaultValue`** (`InteractiveMiniPreviewModal`): Merender kontrol pertanyaan asli untuk memilih nilai awal agar bebas kesalahan ketik (*typo*).

#### 2. `Layout`
- **`startWithNewLine`** (`ToggleSwitch`): `true` memulai baris baru; `false` menempatkan elemen di sebelah kanan elemen sebelumnya.
- **`titleLocation`** (`ButtonGroup` / `Select`): `default` (inherit), `top`, `bottom`, `left`, `hidden`.
- **`descriptionLocation`** (`Select`): `underTitle` atau `underInput`.
- **`indent`** (`NumberInput` `0–3`): Level indentasi visual dari tepi kiri.
- **`width`, `minWidth`, `maxWidth`** (`CssUnitInput`): Dimensi persentase atau piksel pada tata letak grid.
- **`colCount`** (`Select` `0–5`, khusus Choice): `0` = *auto-flow horizontal*, `1–5` = jumlah kolom grid opsi.

#### 3. `Choices` / `Rows & Columns`
- **`ManualChoiceListEditor`** (`EditableDataTable`): Tabel dua kolom (`value` untuk database, `text` untuk label UI) dilengkapi tombol *expand row* guna mengatur `visibleIf` dan `enableIf` per opsi individu, plus pemicu `FastEntryModal`.
- **`choicesOrder`** (`Select`): `none`, `asc`, `desc`, `random` (mencegah *order bias* riset).
- **`choicesByUrl`** (`ApiBindingGroup`): Konfigurasi `url`, `path` (lokasi array JSON), `valueName`, dan `titleName`. Mendukung interpolasi variabel URL untuk *cascading dropdown* (contoh: `https://api.app.com/cities?province={q_provinsi}`).
- **`choicesFromQuestion`** (`CarryForwardGroup`): Menarik opsi secara dinamis dari pertanyaan lain dengan `choicesFromQuestionMode`: `all`, `selected`, atau `unselected`.

#### 4. `Logic & Conditions`
- **Expression Fields** (`ExpressionInput` + `MagicWandButton`): Mencakup `visibleIf`, `enableIf`, `requiredIf`, `defaultValueExpression`, `resetValueIf`, dan `setValueIf`.
- **`MagicWandConditionBuilder`:** Klik tombol *magic wand* membuka modal visual builder agar pengguna non-teknis dapat menyusun logika tanpa menghafal sintaks ekspresi (seperti `{q1} = 'Ya' and {q2} > 5`).

#### 5. `Validation`
- **`isRequired` & `requiredErrorText`** (`ToggleSwitch` + `TextInput`): Status wajib beserta pesan error kustom.
- **`validators`** (`RepeatableRuleList`): Mendukung penumpukan banyak aturan validasi sekaligus:
  - `numeric`: `minValue`, `maxValue`.
  - `text`: `minLength`, `maxLength`, `allowDigits`.
  - `regex`: Pola ekspresi reguler (`regex`) + `text` pesan error kustom.
  - `email`: Validasi standar format alamat surel.
  - `expression`: Validasi lintas pertanyaan (contoh: `{tanggal_selesai} >= {tanggal_mulai}`) + pesan error kustom.

#### 6. `Data, Triggers & Scoring`
- **`valueName`** (`TextInput`): Memetakan beberapa pertanyaan berbeda ke satu key data hasil yang sama (*data mirroring/merging*).
- **`clearIfInvisible`** (`Select`): Strategi pembersihan data saat pertanyaan disembunyikan oleh logika (`onComplete`, `onHidden`, `onHiddenContainer`, `none`).
- **Quiz & Assessment Controls:** `correctAnswer` (dengan *mini-preview picker*) dan bobot `score`/`points` per jawaban.
- **Survey-Level Settings (saat `SurveyRoot` dipilih):**
  - *Navigation:* `showProgressBar`, `goNextPageAutomatic`, `showQuestionNumbers`, `showPrevButton`.
  - *Timer/Quiz Mode:* `maxTimeToFinish`, `maxTimeToFinishPage`, `showTimerPanel`.
  - *Completion:* `completedHtml` & `completedHtmlOnCondition` (halaman terima kasih dinamis berbasis skor/jawaban).
  - *`calculatedValues`*: Array variabel kalkulasi global tersembunyi (`name`, `expression`, `includeIntoResult`).

#### 7. `HiddenVariables` & `UrlQueryParameterMapping` (Survey-Level)
- **URL Parameter Binding:** Tabel pemetaan di level survei untuk menangkap parameter query URL (contoh: `?utm_source=email&user_id=8821`) ke dalam variabel tersembunyi `SurveySchema`.
- **Runtime Utilization:** Variabel tersembunyi langsung tersedia pada `LogicBuilder`, `DynamicTextPiping` (`{utm_source}`), dan opsi `includeIntoResult: true` agar ikut tersimpan pada payload jawaban responden.

---

## 6. Supporting Modules & Ecosystem Sync

Seluruh modul pendukung berbagi *in-memory `AST` model* yang sama sehingga perpindahan antar tab berlangsung seketika tanpa *full page reload*.

### 6.1 `PreviewMode` (`TestSurveyMode`)

- **True-to-Life Rendering:** Memuat komponen `SurveyRunner` produksi yang identik dengan aplikasi responden menggunakan snapshot `SurveySchema` terkini dari `Designer`.
- **`DeviceViewportEmulator`:** Toolbar simulasi layar `Desktop`, `Tablet`, dan `Mobile` lengkap dengan tombol rotasi `Portrait` / `Landscape` untuk menguji responsivitas multi-kolom dan tabel `Matrix`.
- **QA & Testing Controls:**
  - `ShowInvisibleElementsToggle`: Menampilkan elemen yang tersembunyi secara kondisional dalam tampilan semi-transparan disertai badge alasan kondisi (`visibleIf`) agar perancang dapat memverifikasi *skip logic*.
  - `SelectPageDropdown` + `IgnoreValidationToggle`: Melompat langsung ke halaman tertentu tanpa harus mengisi field wajib di halaman sebelumnya.
  - `TestAgainButton`: Mereset seluruh state jawaban, `calculatedValues`, dan timer ke kondisi awal.
- **`LiveSurveyResultsDrawer`:** Panel bawah/akhir yang menampilkan payload jawaban secara *real-time* dalam dua tab: `FormattedJSON` dan `TabularView` (`QuestionName`, `DisplayTitle`, `Value`, `DisplayValue`).

### 6.2 `JsonSchemaEditor` (Two-Way Binding)

- **Editor Engine:** Menggunakan `MonacoEditor` atau `CodeMirror` dengan dukungan JSON Schema `IntelliSense` (*autocomplete* properti, dokumentasi *hover*, *code folding*, dan tombol `Format/Prettify`).
- **Canvas-to-JSON Flow:** Saat tab `JsonEditor` dibuka, `AST` diserialisasi menjadi *clean JSON* (tanpa properti bernilai *default*).
- **JSON-to-Canvas Flow:**
  1. Setiap ketikan memicu validasi sintaks dan validasi skema secara *debounced* (`300ms`).
  2. Jika valid: State `AST` diperbarui saat berpindah ke tab lain (atau *real-time* jika `SplitView` aktif) dan dicatat sebagai satu transaksi utuh pada `UndoRedoHistory`.
  3. Jika invalid: Tampilkan garis merah (`ErrorGutter`) beserta nomor baris dan detail pesan error; cegah perpindahan tab yang dapat merusak state melalui dialog peringatan (`FixErrors` atau `DiscardChanges`).

### 6.3 `VisualLogicBuilder`

- **`RuleAbstractionLayer`:** Memindai seluruh `SurveySchema` untuk mengekstrak seluruh properti `visibleIf`, `enableIf`, `requiredIf`, `triggers`, dan `completedHtmlOnCondition` menjadi daftar `RuleCards` terpusat.
- **Rule Structure (`IF — THEN`):**
  - **`ConditionBlock` (`IF`):** `[QuestionSelector]` + `[AdaptiveOperator: equals, notequals, contains, anyof, greater, less, empty, notempty]` + `[AdaptiveValueInput]`. Tipe `AdaptiveValueInput` otomatis menyesuaikan tipe pertanyaan (misal berubah menjadi `Dropdown` opsi untuk `radiogroup`, atau `DatePicker` untuk `inputType: 'date'`). Mendukung pengelompokan bersarang `AND` / `OR`.
  - **`ActionBlock` (`THEN`):** Satu kondisi dapat mengeksekusi banyak aksi sekaligus: `ShowHideElement`, `EnableDisableElement`, `MakeRequired`, `SkipToQuestion`, `CompleteSurvey`, `SetQuestionValue`, `CopyQuestionValue`, dan `RunCustomExpression`.
- **Bi-Directional `ExpressionParser`:** Perubahan pada `VisualLogicBuilder` langsung menulis ulang string ekspresi pada node target di `AST`. Jika pengguna menulis ekspresi kompleks secara manual di `PropertyGrid` yang belum didukung UI visual, `VisualLogicBuilder` tetap menampilkannya dengan badge `CustomExpression` agar tidak rusak atau tertimpa.

### 6.4 `ThemeEditor` & `A11yInspector`

- **`DesignTokenArchitecture`:** Memodifikasi kumpulan `CssCustomProperties` (contoh: `--builder-primary-color`, `--builder-bg-surface`, `--builder-corner-radius`, `--builder-font-size-base`) yang disuntikkan ke *wrapper* preview secara instan tanpa kompilasi ulang stylesheet.
- **Theme Controls:**
  - `ThemePresets` (`Default`, `Sharp`, `Borderless`, `Flat`, `Contrast`) dikombinasikan dengan toggle `LightMode` / `DarkMode`.
  - Pengaturan granular: `Background` (solid color, image, opacity), `AccentAndPrimaryColors`, `Typography` (`GoogleFonts` / *system fonts* + skala ukuran), `SpacingAndBorderRadius`, serta `HeaderDesigner` (logo, posisi, *cover banner*, dan mode *overlap*).
- **Decoupled `ThemeJson`:** Disimpan sebagai objek JSON terpisah (`themeJson`) dari `surveyJson` agar satu tema korporat dapat dipakai ulang (*reusable*) lintas survei, lengkap dengan `ExportThemeJson` / `ImportThemeJson`.
- **`A11yInspector` (Accessibility Audit):**
  - Pengecekan otomatis rasio kontras warna teks, permukaan, dan tombol terhadap standar `WCAG AA` (`4.5:1`) dan `WCAG AAA` (`7:1`) di dalam `ThemeEditor` dengan peringatan visual langsung.
  - Menyediakan properti `ariaLabel` dan `ariaDescription` pada `PropertyGrid` untuk komponen visual seperti `imagepicker`, `rating`, dan `signaturepad` demi kompatibilitas *screen reader*.

### 6.5 `TranslationTab` (Localization & Multi-Language)

- **Matrix Translation Grid:** Menampilkan tabel dengan `DefaultLanguage` di kolom kiri dan bahasa target (`en`, `id`, `ar`, `jp`, dll.) di kolom kanan untuk menerjemahkan seluruh teks (`title`, `description`, `choices`, pesan error validasi, hingga label tombol navigasi) tanpa menduplikasi survei.
- **Productivity Filters:** Menyediakan filter `ShowOnlyUntranslated` (*empty strings*) dan filter per halaman (`PageFilter`).
- **`CsvExportImport` Workflow:** Mendukung ekspor seluruh string ke file `.csv` untuk tim penerjemah eksternal dan impor balik otomatis ke dalam `SurveySchema`.
- **Automatic `RTL` Support:** Bahasa kanan-ke-kiri (seperti `ar`, `he`, `fa`) secara otomatis membalik arah tata letak (`dir="rtl"`) pada `Canvas` dan `PreviewMode`.
- **Localized JSON Schema Format:** String teks otomatis ditransformasi menjadi *locale dictionary*: `"title": { "default": "Nama Lengkap", "en": "Full Name" }`.

### 6.6 `PdfExport` & `PrintLayoutPreview`

- **Print-Ready Renderer:** Modul pratinjau dan konfigurasi rendering `SurveySchema` ke dokumen PDF statis maupun `FillablePDF` (AcroForm) untuk kebutuhan audit, pemerintahan, atau survei *offline/hybrid*.
- **Layout Controls:** Pengaturan ukuran kertas (`A4`, `Letter`), orientasi (`Portrait`/`Landscape`), `margins`, kontrol `pageBreak` antar halaman/panel, skala ukuran font cetak, serta strategi pemecahan kolom `Matrix` agar tidak terpotong pada lebar kertas.

---

## 7. Enterprise Governance, Performance & Modern AI UX

### 7.1 `LiveSurveyGuardrails` & `SchemaVersioning`

- **`LiveSurveyGuardrails` (Published Protection):**
  - Ketika status survei adalah `Published` dan `responseCount > 0`, `Creator` otomatis mengaktifkan `SafeEditMode`.
  - **Blocked Breaking Changes:** Mengunci perubahan `type` yang tidak kompatibel (misal `radiogroup` → `matrix`), melarang perubahan `value` pada opsi yang sudah pernah dipilih responden (hanya mengizinkan edit label `text`), dan mengunci perubahan `name` pertanyaan agar integritas analitik tetap terjaga.
- **`Draft` vs. `Published` Lifecycle:** Memisahkan perubahan yang sedang dikerjakan (`DraftSchema`) dari versi aktif responden (`PublishedSchema`) hingga pengguna menekan `PublishChanges`.
- **`SchemaVersioning` (`VersionHistory` Snapshots):** Menyimpan snapshot kronologis setiap publikasi atau *manual checkpoint* dengan metadata *author*, *timestamp*, tampilan *schema diff*, dan aksi `RollbackToVersion`.

### 7.2 `RoleBasedCreatorPermissions` (`RBAC` & Feature Flags)

- **Policy-Driven UI Configuration:** `Creator` menerima objek konfigurasi `PermissionsPolicy` berbasis peran pengguna saat inisialisasi.
- **Granular Capabilities:**
  - `canAddQuestions` / `canDeleteQuestions` / `canReorderElements`
  - `canEditLogic` / `canAccessJsonEditor` / `canEditTheme` / `canManageTranslations`
  - `editablePropertiesWhitelist`: Contoh konfigurasi peran `Copywriter` hanya mengizinkan pengeditan `title`, `description`, dan `choice.text`, sementara kontrol `Delete`, `DragAndDrop`, `JsonEditor`, dan `LogicBuilder` disembunyikan atau dikunci (*read-only*).

### 7.3 `CanvasVirtualization` & `LazyRendering`

- **Windowing Strategy:** Untuk survei berskala besar (`100+` pertanyaan atau tabel `Matrix` puluhan baris), terapkan `CanvasVirtualization` (seperti `@tanstack/react-virtual`) atau *lazy mount* berbasis `IntersectionObserver` untuk kartu di luar viewport.
- **DnD Exemption Rule:** Elemen yang sedang aktif diseret (`activeDragId`) dan kontainer target langsungnya dikecualikan dari *unmounting* virtualisasi agar koordinat *hit-testing* dan animasi drag tetap mulus tanpa kedipan (*flicker*).
- **Memoized Subtrees:** Setiap `QuestionCard` dibungkus *fine-grained reactivity* / memoization sehingga mengetik di `Question 1` tidak memicu *re-render* pada `Question 2..N`.

### 7.4 `KeyboardShortcuts` & `CommandPalette` (`Cmd/Ctrl + K`)

- **Core Keyboard Shortcuts (aktif saat fokus tidak berada di dalam input teks, kecuali Undo/Redo):**
  - `Cmd/Ctrl + Z`: `Undo`
  - `Cmd/Ctrl + Shift + Z` / `Ctrl + Y`: `Redo`
  - `Cmd/Ctrl + D`: `Duplicate` elemen yang sedang dipilih (`selectedElementId`)
  - `Delete` / `Backspace`: Hapus elemen terpilih (melewati pengecekan `ReferenceIntegrity`)
  - `Alt + ArrowUp` / `Alt + ArrowDown`: Memindahkan urutan elemen terpilih ke atas/bawah tanpa mouse
  - `Escape`: Membatalkan mode drag aktif atau menutup modal/popover
- **`CommandPalette` (`Cmd/Ctrl + K`):**
  - Modal pencarian cepat berbasis keyboard untuk: melompat ke pertanyaan/halaman mana pun, menyisipkan tipe komponen baru ke halaman aktif, berpindah tab ekosistem (`Preview`, `Logic`, `Themes`, `JSON`), atau menjalankan aksi global (`Publish`, `Export JSON`).

### 7.5 `AiSurveyCopilot`

- **`GenerateFromPromptOrDocument`:**
  - Menerima instruksi teks natural atau unggahan dokumen (`PDF`, `DOCX`, teks mentah) lalu menghasilkan draf `SurveySchema` JSON terstruktur (lengkap dengan halaman, tipe pertanyaan yang tepat, opsi jawaban, validasi, dan `visibleIf`) yang langsung dirender di `Canvas` sebagai satu transaksi `Undo`.
- **`InCanvasMicroAi`:**
  - Tombol aksi AI kontekstual pada `QuestionCard` dan `TranslationTab`:
    - `AutoGenerateChoices`: Mengisi daftar opsi jawaban yang relevan berdasarkan teks `title` pertanyaan.
    - `NeutralizeTone`: Memperbaiki redaksi pertanyaan agar bebas *leading bias* dan sesuai standar metodologi riset.
    - `AutoTranslateSurvey`: Menerjemahkan seluruh sel kosong pada `TranslationTab` ke bahasa target dalam satu operasi massal yang dapat ditinjau ulang sebelum disimpan.