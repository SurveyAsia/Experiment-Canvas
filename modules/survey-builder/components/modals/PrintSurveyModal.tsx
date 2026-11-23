'use client';

import React from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { groupElementsByRows } from '@/lib/survey/layoutGrouping';
import {
  getFontFamilyStyle,
  getBorderRadiusClass,
} from '@/modules/survey-builder/utils/themeStyles';
import {
  Printer,
  X,
} from 'lucide-react';
import {
  SurveyElement,
  TextQuestionElement,
  ChoiceOption,
  ChoiceQuestionElement,
  RatingQuestionElement,
  MatrixQuestionElement,
  MatrixDropdownQuestionElement,
  MatrixDynamicQuestionElement,
  MultipleTextQuestionElement,
  RankingQuestionElement,
  HtmlQuestionElement,
  PanelElement,
  PanelDynamicElement,
} from '@/types/survey';

interface PrintSurveyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrintSurveyModal: React.FC<PrintSurveyModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { survey } = useBuilderStore();

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const primaryColor = survey.theme?.primaryColor || '#e86f32';
  const fontFamilyStyle = getFontFamilyStyle(survey.theme?.fontFamily);
  const borderRadiusClass = getBorderRadiusClass(survey.theme?.borderRadius);

  const renderPrintQuestionInput = (element: SurveyElement) => {
    switch (element.type) {
      case 'radio':
      case 'boolean': {
        const choiceEl = element as ChoiceQuestionElement;
        const displayChoices: Array<{ label?: string; value: string }> =
          element.type === 'boolean'
            ? [
                { value: 'true', label: (element as any).labelTrue || 'Ya' },
                { value: 'false', label: (element as any).labelFalse || 'Tidak' },
              ]
            : choiceEl.choices && choiceEl.choices.length > 0
            ? choiceEl.choices
            : [
                { value: '1', label: 'Pilihan 1' },
                { value: '2', label: 'Pilihan 2' },
              ];

        return (
          <div className="space-y-1.5 mt-2">
            {displayChoices.map((c, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs text-zinc-800">
                <span
                  className="w-4 h-4 rounded-full border-2 inline-block shrink-0"
                  style={{ borderColor: primaryColor }}
                />
                <span>{c.label || c.value}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'checkbox':
      case 'tagbox': {
        const choiceEl = element as ChoiceQuestionElement;
        const displayChoices: ChoiceOption[] =
          choiceEl.choices && choiceEl.choices.length > 0
            ? choiceEl.choices
            : [
                { id: '1', value: '1', label: 'Pilihan 1' },
                { id: '2', value: '2', label: 'Pilihan 2' },
                { id: '3', value: '3', label: 'Pilihan 3' },
              ];

        return (
          <div className="space-y-1.5 mt-2">
            {displayChoices.map((c, i) => (
              <div key={i} className="flex items-center gap-2.5 text-xs text-zinc-800">
                <span
                  className="w-4 h-4 rounded-xs border-2 inline-block shrink-0"
                  style={{ borderColor: primaryColor }}
                />
                <span>{c.label || c.value}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'dropdown': {
        const choiceEl = element as ChoiceQuestionElement;
        const choices = choiceEl.choices || [];
        return (
          <div className="mt-2 space-y-1.5">
            <div className="text-[11px] text-zinc-500 italic mb-1">
              Pilihan jawaban (beri tanda silang/centang pada opsi yang sesuai):
            </div>
            {choices.map((c, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-zinc-800">
                <span
                  className="w-3.5 h-3.5 rounded-full border inline-block shrink-0"
                  style={{ borderColor: primaryColor }}
                />
                <span>{c.label || c.value}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'text': {
        const textEl = element as TextQuestionElement;
        const maskLabel =
          textEl.maskType === 'currency'
            ? 'Format: Rupiah (Rp)'
            : textEl.maskType === 'nik'
            ? 'Format: NIK 16 Digit'
            : textEl.maskType === 'phone'
            ? 'Format: No. Telepon (+62)'
            : textEl.maskType === 'pattern'
            ? `Format: ${textEl.maskPattern || 'Pola'}`
            : null;

        return (
          <div className="mt-2.5">
            <div
              className="border-b border-dashed h-7 w-full flex items-end justify-between"
              style={{ borderColor: `${primaryColor}60` }}
            >
              <span className="text-[10px] text-zinc-400 italic">
                {textEl.placeholder || '(Tuliskan jawaban di sini)'}
              </span>
              {maskLabel && (
                <span
                  className="text-[9px] font-mono uppercase font-semibold px-1.5 py-0.5 rounded"
                  style={{ color: primaryColor, backgroundColor: `${primaryColor}15` }}
                >
                  [{maskLabel}]
                </span>
              )}
            </div>
          </div>
        );
      }

      case 'number':
      case 'expression': {
        return (
          <div className="mt-2.5">
            <div
              className="border-b border-dashed h-7 w-full flex items-end"
              style={{ borderColor: `${primaryColor}60` }}
            >
              <span className="text-[10px] text-zinc-400 italic">
                (Tuliskan jawaban di sini)
              </span>
            </div>
          </div>
        );
      }

      case 'textarea': {
        return (
          <div className="mt-2.5 space-y-3">
            <div className="border-b border-dashed h-5 w-full" style={{ borderColor: `${primaryColor}40` }} />
            <div className="border-b border-dashed h-5 w-full" style={{ borderColor: `${primaryColor}40` }} />
            <div className="border-b border-dashed h-5 w-full" style={{ borderColor: `${primaryColor}40` }} />
          </div>
        );
      }

      case 'multipletext': {
        const multiEl = element as MultipleTextQuestionElement;
        const items = multiEl.items || [{ name: 'item1', title: 'Isian 1' }, { name: 'item2', title: 'Isian 2' }];
        return (
          <div className="mt-2 space-y-2">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                <span className="w-32 shrink-0 font-medium text-zinc-700">{item.title || item.name}:</span>
                <div className="border-b border-dashed flex-1 h-5" style={{ borderColor: `${primaryColor}40` }} />
              </div>
            ))}
          </div>
        );
      }

      case 'rating': {
        const rateEl = element as RatingQuestionElement;
        const maxRate = rateEl.ratingConfig?.maxRate || 5;
        const rateArray = Array.from({ length: maxRate }, (_, i) => i + 1);
        return (
          <div className="mt-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              {rateArray.map((num) => (
                <div
                  key={num}
                  className="w-8 h-8 rounded border-2 flex items-center justify-center text-xs font-bold"
                  style={{
                    borderColor: `${primaryColor}70`,
                    color: primaryColor,
                    backgroundColor: `${primaryColor}08`,
                  }}
                >
                  {num}
                </div>
              ))}
            </div>
            {(rateEl.ratingConfig?.minRateDescription || rateEl.ratingConfig?.maxRateDescription) && (
              <div className="flex justify-between text-[10px] text-zinc-500 mt-1.5 max-w-xs">
                <span>{rateEl.ratingConfig?.minRateDescription || '1: Rendah'}</span>
                <span>{rateEl.ratingConfig?.maxRateDescription || `${maxRate}: Tinggi`}</span>
              </div>
            )}
          </div>
        );
      }

      case 'slider': {
        return (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <div
                  key={num}
                  className="w-8 h-8 rounded border-2 flex items-center justify-center text-xs font-bold"
                  style={{
                    borderColor: `${primaryColor}70`,
                    color: primaryColor,
                    backgroundColor: `${primaryColor}08`,
                  }}
                >
                  {num}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-zinc-500 mt-1 max-w-xs">
              <span>Nilai Minimum</span>
              <span>Nilai Maksimum</span>
            </div>
          </div>
        );
      }

      case 'ranking': {
        const rankEl = element as RankingQuestionElement;
        const choices = rankEl.choices || [];
        return (
          <div className="mt-2 space-y-1.5">
            <div className="text-[11px] text-zinc-500 italic mb-1">
              Urutkan pilihan berikut dengan menuliskan nomor peringkat (1, 2, 3...):
            </div>
            {choices.map((c, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-zinc-800">
                <span
                  className="w-7 h-6 border-2 rounded flex items-center justify-center font-bold text-[11px] shrink-0"
                  style={{ borderColor: `${primaryColor}60`, color: primaryColor }}
                >
                  [ &nbsp; ]
                </span>
                <span>{c.label || c.value}</span>
              </div>
            ))}
          </div>
        );
      }

      case 'matrix': {
        const matEl = element as MatrixQuestionElement;
        const rows = matEl.rows || [{ id: '1', value: 'row1', text: 'Aspek 1' }, { id: '2', value: 'row2', text: 'Aspek 2' }];
        const cols = matEl.columns || [{ id: '1', value: 'col1', text: 'Kurang' }, { id: '2', value: 'col2', text: 'Cukup' }, { id: '3', value: 'col3', text: 'Baik' }];
        return (
          <div className="mt-2 overflow-x-auto">
            <table
              className="w-full border-collapse border text-xs text-center"
              style={{ borderColor: `${primaryColor}30` }}
            >
              <thead>
                <tr style={{ backgroundColor: `${primaryColor}12` }}>
                  <th
                    className="border px-3 py-2 text-left font-semibold"
                    style={{ borderColor: `${primaryColor}30`, color: primaryColor }}
                  >
                    Pernyataan
                  </th>
                  {cols.map((col, cIdx) => (
                    <th
                      key={cIdx}
                      className="border px-2 py-2 font-semibold"
                      style={{ borderColor: `${primaryColor}30`, color: primaryColor }}
                    >
                      {col.text || col.value}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td
                      className="border px-3 py-2 text-left text-zinc-800 font-medium"
                      style={{ borderColor: `${primaryColor}20` }}
                    >
                      {row.text || row.value}
                    </td>
                    {cols.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="border px-2 py-2"
                        style={{ borderColor: `${primaryColor}20` }}
                      >
                        <span
                          className="w-4 h-4 rounded-full border-2 inline-block mx-auto"
                          style={{ borderColor: `${primaryColor}60` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'matrixdropdown':
      case 'matrixdynamic': {
        const matEl = element as MatrixDropdownQuestionElement | MatrixDynamicQuestionElement;
        const rows = (matEl as MatrixDropdownQuestionElement).rows || [{ id: '1', value: 'row1', text: 'Baris 1' }];
        const cols = matEl.columns || [];
        return (
          <div className="mt-2 overflow-x-auto">
            <table
              className="w-full border-collapse border text-xs"
              style={{ borderColor: `${primaryColor}30` }}
            >
              <thead>
                <tr className="text-center" style={{ backgroundColor: `${primaryColor}12` }}>
                  <th
                    className="border px-2 py-1.5 font-semibold"
                    style={{ borderColor: `${primaryColor}30`, color: primaryColor }}
                  >
                    Entri
                  </th>
                  {cols.map((c, i) => (
                    <th
                      key={i}
                      className="border px-2 py-1.5 font-semibold"
                      style={{ borderColor: `${primaryColor}30`, color: primaryColor }}
                    >
                      {c.title || c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    <td
                      className="border px-2 py-3 text-zinc-800 font-medium"
                      style={{ borderColor: `${primaryColor}20` }}
                    >
                      {r.text || r.value}
                    </td>
                    {cols.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="border px-2 py-3"
                        style={{ borderColor: `${primaryColor}20` }}
                      >
                        <div
                          className="border-b border-dashed h-4"
                          style={{ borderColor: `${primaryColor}40` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'signaturepad': {
        return (
          <div
            className="mt-2 border rounded-lg p-3 max-w-sm"
            style={{ borderColor: `${primaryColor}30` }}
          >
            <div
              className="h-24 border-b border-dashed flex items-center justify-center text-zinc-300 text-xs italic"
              style={{ borderColor: `${primaryColor}30` }}
            >
              Area Tanda Tangan Fisik
            </div>
            <div className="mt-2 text-xs space-y-1 text-zinc-600">
              <p>Nama Lengkap: _______________________________</p>
              <p>Tanggal: _____________________________________</p>
            </div>
          </div>
        );
      }

      case 'region_hierarchy': {
        return (
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-zinc-600 font-medium">1. Provinsi:</span>
              <div className="border-b border-dashed h-5 mt-1" style={{ borderColor: `${primaryColor}40` }} />
            </div>
            <div>
              <span className="text-zinc-600 font-medium">2. Kabupaten / Kota:</span>
              <div className="border-b border-dashed h-5 mt-1" style={{ borderColor: `${primaryColor}40` }} />
            </div>
            <div>
              <span className="text-zinc-600 font-medium">3. Kecamatan:</span>
              <div className="border-b border-dashed h-5 mt-1" style={{ borderColor: `${primaryColor}40` }} />
            </div>
            <div>
              <span className="text-zinc-600 font-medium">4. Kelurahan / Desa:</span>
              <div className="border-b border-dashed h-5 mt-1" style={{ borderColor: `${primaryColor}40` }} />
            </div>
          </div>
        );
      }

      case 'file': {
        return (
          <div
            className="mt-2 border-2 border-dashed rounded p-4 text-center text-xs text-zinc-500"
            style={{ borderColor: `${primaryColor}40` }}
          >
            [ Lampirkan fotokopi berkas / dokumen fisik di sini ]
          </div>
        );
      }

      case 'imagepicker': {
        const imgEl = element as any;
        const choices = imgEl.choices || [];
        return (
          <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
            {choices.map((c: any, i: number) => (
              <div
                key={i}
                className="border rounded p-2 text-center text-xs"
                style={{ borderColor: `${primaryColor}30` }}
              >
                {c.imageLink && (
                  <img
                    src={c.imageLink}
                    alt={c.label || ''}
                    className="h-16 mx-auto object-cover rounded mb-1"
                  />
                )}
                <div className="flex items-center justify-center gap-1.5 mt-1">
                  <span
                    className="w-3.5 h-3.5 rounded-full border-2"
                    style={{ borderColor: primaryColor }}
                  />
                  <span className="truncate">{c.label || c.value}</span>
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'html': {
        const htmlEl = element as HtmlQuestionElement;
        return (
          <div
            className="mt-1 text-xs text-zinc-700 prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{ __html: htmlEl.htmlContent || '' }}
          />
        );
      }

      case 'panel': {
        const panEl = element as PanelElement;
        return (
          <div
            className="mt-2 border rounded p-3"
            style={{ borderColor: `${primaryColor}30`, backgroundColor: `${primaryColor}05` }}
          >
            <div className="text-xs font-semibold mb-2" style={{ color: primaryColor }}>
              {element.title || 'Grup Pertanyaan'}
            </div>
            <div className="space-y-3">
              {(panEl.elements || []).map((subEl, sIdx) => (
                <div
                  key={subEl.id || sIdx}
                  className="pl-2 border-l-2"
                  style={{ borderColor: primaryColor }}
                >
                  <div className="text-xs font-medium text-zinc-800">
                    {subEl.title || subEl.name}
                  </div>
                  {renderPrintQuestionInput(subEl)}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'paneldynamic': {
        const panDyn = element as PanelDynamicElement;
        return (
          <div
            className="mt-2 border rounded p-3"
            style={{ borderColor: `${primaryColor}30`, backgroundColor: `${primaryColor}05` }}
          >
            <div className="text-xs font-semibold mb-2" style={{ color: primaryColor }}>
              {element.title || 'Grup Pertanyaan Dinamis'}
            </div>
            <div className="space-y-3">
              {(panDyn.templateElements || []).map((subEl, sIdx) => (
                <div
                  key={subEl.id || sIdx}
                  className="pl-2 border-l-2"
                  style={{ borderColor: primaryColor }}
                >
                  <div className="text-xs font-medium text-zinc-800">
                    {subEl.title || subEl.name}
                  </div>
                  {renderPrintQuestionInput(subEl)}
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return (
          <div
            className="border-b border-dashed h-6 w-full mt-2"
            style={{ borderColor: `${primaryColor}40` }}
          />
        );
    }
  };

  let questionCounter = 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      {/* Print CSS Rules with exact color retention */}
      <style>{`
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * {
            visibility: hidden !important;
          }
          #survey-printable-document,
          #survey-printable-document * {
            visibility: visible !important;
          }
          #survey-printable-document {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 15mm 20mm !important;
            box-shadow: none !important;
            border: none !important;
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          .print-avoid-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          .print-page-break {
            page-break-before: always !important;
            break-before: page !important;
          }
          @page {
            size: A4 portrait;
            margin: 10mm;
          }
        }
      `}</style>

      {/* Outer Modal Container */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="px-3 sm:px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900 no-print gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5 sm:gap-2 truncate">
              <span className="truncate">Cetak & Ekspor PDF</span>
              <span className="text-[10px] font-semibold font-mono px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 shrink-0">
                A4
              </span>
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 hidden sm:block truncate">
              Formulir kuesioner rapi sesuai tema untuk survei fisik atau disimpan sebagai PDF.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              style={{ backgroundColor: primaryColor }}
              className="h-8 px-3 sm:px-4 rounded-lg text-white text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-opacity hover:opacity-90 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Document Preview Area */}
        <div className="flex-1 overflow-y-auto overflow-x-auto bg-zinc-200/60 dark:bg-zinc-950/80 p-2 sm:p-4 md:p-6 flex justify-center">
          {/* Printable Document Paper Sheet (A4 Styled) */}
          <div
            id="survey-printable-document"
            className="bg-white text-zinc-900 w-full max-w-full sm:max-w-[210mm] min-h-[297mm] p-4 sm:p-8 md:p-12 shadow-xl border border-zinc-300 rounded-sm font-sans"
            style={{ fontFamily: fontFamilyStyle }}
          >
            {/* Theme Decorative Header Top Bar */}
            <div
              className="h-1.5 w-full rounded-full mb-5"
              style={{ backgroundColor: primaryColor }}
            />

            {/* Document Header */}
            <div
              className="border-b-2 pb-5 mb-6 text-center"
              style={{ borderColor: `${primaryColor}80` }}
            >
              {survey.theme?.logo && (
                <div className="mb-3 flex justify-center">
                  <img
                    src={survey.theme.logo}
                    alt="Logo Survei"
                    className="max-h-16 max-w-48 object-contain"
                  />
                </div>
              )}
              <h1
                className="text-2xl font-bold uppercase tracking-wide"
                style={{ color: primaryColor }}
              >
                {survey.title || 'Formulir Kuesioner Survei'}
              </h1>
              {survey.description && (
                <p className="text-xs text-zinc-600 mt-2 max-w-xl mx-auto leading-relaxed italic">
                  {survey.description}
                </p>
              )}
              <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-4 pt-3 border-t border-zinc-200 flex-wrap gap-2">
                <span>Tanggal: {currentDate}</span>
                <span>ID Dokumen: {survey.id?.slice(0, 8) || 'SURV-OFFLINE'}</span>
                <span>Jumlah Halaman: {survey.pages.length}</span>
              </div>
            </div>

            {/* Respondent Profile Header Box */}
            <div
              className="mb-6 p-4 border rounded-lg text-xs print-avoid-break"
              style={{
                borderColor: `${primaryColor}35`,
                backgroundColor: `${primaryColor}08`,
              }}
            >
              <div
                className="font-bold mb-2 uppercase text-[11px] tracking-wider"
                style={{ color: primaryColor }}
              >
                Identitas Pengisi / Responden:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-6">
                <div className="flex items-center gap-2">
                  <span className="w-24 text-zinc-600 shrink-0">Nama Lengkap:</span>
                  <div
                    className="border-b border-dashed flex-1 h-4"
                    style={{ borderColor: `${primaryColor}40` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-24 text-zinc-600 shrink-0">No. Kontak / HP:</span>
                  <div
                    className="border-b border-dashed flex-1 h-4"
                    style={{ borderColor: `${primaryColor}40` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-24 text-zinc-600 shrink-0">Instansi / Unit:</span>
                  <div
                    className="border-b border-dashed flex-1 h-4"
                    style={{ borderColor: `${primaryColor}40` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-24 text-zinc-600 shrink-0">Tanda Tangan:</span>
                  <div
                    className="border-b border-dashed flex-1 h-4"
                    style={{ borderColor: `${primaryColor}40` }}
                  />
                </div>
              </div>
            </div>

            {/* Questions by Page */}
            <div className="space-y-6">
              {survey.pages.map((page, pageIdx) => {
                return (
                  <div
                    key={page.id || pageIdx}
                    className={`space-y-5 ${pageIdx > 0 ? 'pt-4' : ''}`}
                  >
                    {/* Page Section Title (if multi-page or titled) */}
                    {(survey.pages.length > 1 || page.title) && (
                      <div
                        className="border-b pb-1.5 mb-4"
                        style={{ borderColor: `${primaryColor}40` }}
                      >
                        <h2
                          className="text-sm font-bold uppercase tracking-wider flex items-center justify-between"
                          style={{ color: primaryColor }}
                        >
                          <span>
                            Bagian {pageIdx + 1}: {page.title || `Halaman ${pageIdx + 1}`}
                          </span>
                          <span className="text-[10px] text-zinc-500 lowercase font-normal italic">
                            ({page.elements.length} pertanyaan)
                          </span>
                        </h2>
                        {page.description && (
                          <p className="text-[11px] text-zinc-500 mt-0.5 italic">
                            {page.description}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Page Questions grouped into responsive/printable rows */}
                    <div className="space-y-4">
                      {groupElementsByRows(page.elements).map((row) => (
                        <div
                          key={row.id}
                          className={`grid gap-3 ${
                            row.elements.length === 1
                              ? 'grid-cols-1'
                              : row.elements.length === 2
                              ? 'grid-cols-1 sm:grid-cols-2'
                              : row.elements.length === 3
                              ? 'grid-cols-1 sm:grid-cols-3'
                              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                          }`}
                        >
                          {row.elements.map((element) => {
                            questionCounter += 1;
                            return (
                              <div
                                key={element.id}
                                className="print-avoid-break p-3 border rounded-lg bg-white"
                                style={{ borderColor: `${primaryColor}25` }}
                              >
                                <div className="flex items-start gap-2">
                                  <span
                                    className="text-xs font-bold shrink-0 px-2 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: `${primaryColor}15`,
                                      color: primaryColor,
                                    }}
                                  >
                                    {questionCounter}.
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-xs font-bold text-zinc-900 leading-snug">
                                      {element.title || element.name}
                                      {element.isRequired && (
                                        <span className="text-red-500 ml-1 font-bold">*</span>
                                      )}
                                    </div>
                                    {element.description && (
                                      <div className="text-[11px] text-zinc-500 mt-0.5 leading-tight italic">
                                        {element.description}
                                      </div>
                                    )}
                                    {renderPrintQuestionInput(element)}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Document Footer */}
            <div
              className="mt-10 pt-4 border-t-2 text-center text-[10px] text-zinc-500 print-avoid-break"
              style={{ borderColor: `${primaryColor}80` }}
            >
              <p className="font-semibold text-zinc-700">
                — Terima Kasih atas Partisipasi dan Kesediaan Anda Mengisi Kuesioner Ini —
              </p>
              <p className="mt-1 text-[9px] text-zinc-400">
                Dicetak melalui Survey Creator Studio • Format Dokumen Resmi Standar A4
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
