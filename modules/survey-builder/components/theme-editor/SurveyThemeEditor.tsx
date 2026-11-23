// modules/survey-builder/components/theme-editor/SurveyThemeEditor.tsx
'use client';

import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Trash2,
  Plus,
  HelpCircle,
  Eye,
} from 'lucide-react';
import { useBuilderStore } from '@/modules/survey-builder/store/useBuilderStore';
import {
  SurveyThemeName,
  SurveyBorderRadius,
  SurveyHeaderView,
  ConditionalCompletedHtml,
} from '@/types/survey';
import { interpolateText } from '@/lib/expression-engine/textPiping';
import { VariablePipingDropdown } from '@/modules/survey-builder/components/inspector/VariablePipingDropdown';
import { getFontFamilyStyle, applyThemeToHtml } from '@/modules/survey-builder/utils/themeStyles';

// Color Presets
const THEME_PRESETS: {
  id: SurveyThemeName;
  name: string;
  primary: string;
  badge: string;
}[] = [
  { id: 'orange', name: 'Oranye', primary: '#e86f32', badge: 'bg-[#e86f32]' },
  { id: 'blue', name: 'Biru', primary: '#2563eb', badge: 'bg-blue-600' },
  { id: 'indigo', name: 'Nila', primary: '#4f46e5', badge: 'bg-indigo-600' },
  { id: 'emerald', name: 'Hijau', primary: '#059669', badge: 'bg-emerald-600' },
  { id: 'violet', name: 'Ungu', primary: '#7c3aed', badge: 'bg-violet-600' },
  { id: 'rose', name: 'Merah', primary: '#e11d48', badge: 'bg-rose-600' },
  { id: 'amber', name: 'Kuning', primary: '#d97706', badge: 'bg-amber-600' },
  { id: 'slate', name: 'Abu-abu', primary: '#0f172a', badge: 'bg-slate-900' },
  { id: 'cyan', name: 'Biru Muda', primary: '#0891b2', badge: 'bg-cyan-600' },
];

const FONT_OPTIONS = [
  { id: 'Inter', name: 'Inter', fontClass: 'font-sans' },
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', fontClass: 'font-sans' },
  { id: 'Roboto', name: 'Roboto', fontClass: 'font-sans' },
  { id: 'Poppins', name: 'Poppins', fontClass: 'font-sans' },
  { id: 'Merriweather', name: 'Merriweather', fontClass: 'font-serif' },
] as const;

const RADIUS_OPTIONS: { id: SurveyBorderRadius; name: string; radiusClass: string }[] = [
  { id: 'none', name: 'Tegas', radiusClass: 'rounded-none' },
  { id: 'sm', name: 'Kecil', radiusClass: 'rounded-sm' },
  { id: 'md', name: 'Sedang', radiusClass: 'rounded-lg' },
  { id: 'xl', name: 'Melengkung', radiusClass: 'rounded-2xl' },
  { id: 'full', name: 'Kapsul', radiusClass: 'rounded-3xl' },
];

const COMPLETED_HTML_TEMPLATES = [
  {
    name: 'Minimalis',
    html: `<div style="text-align: center; padding: 32px 16px;">
  <div style="width: 56px; height: 56px; margin: 0 auto 16px; border-radius: 50%; background: #fcf4f2; color: #e86f32; border: 1px solid #f7d3c2; display: flex; align-items: center; justify-content: center;">
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><polyline points="20 6 9 17 4 12"></polyline></svg>
  </div>
  <h2 style="font-size: 22px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">Terima Kasih, {nama_lengkap}!</h2>
  <p style="font-size: 14px; color: #64748b; max-width: 440px; margin: 0 auto; line-height: 1.6;">
    Jawaban survei Anda telah kami terima dengan aman. Kontribusi Anda sangat berarti bagi riset kami.
  </p>
</div>`,
  },
  {
    name: 'Ringkasan Data',
    html: `<div style="padding: 24px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0;">
  <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px;">
    <div style="width: 36px; height: 36px; border-radius: 8px; background: #fcf4f2; color: #e86f32; border: 1px solid #f7d3c2; display: flex; align-items: center; justify-content: center;">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="display: block;"><polyline points="20 6 9 17 4 12"></polyline></svg>
    </div>
    <div>
      <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #0f172a;">Pengisian Survei Selesai!</h3>
      <p style="margin: 2px 0 0; font-size: 13px; color: #64748b;">Terima kasih atas waktu Anda, <strong>{nama_lengkap}</strong>.</p>
    </div>
  </div>
  <div style="background: #ffffff; padding: 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 13px; color: #334155;">
    <div><strong>Status Partisipan:</strong> {status_pekerjaan}</div>
    <div style="margin-top: 4px;"><strong>Waktu Pengiriman:</strong> Tercatat otomatis di server</div>
  </div>
</div>`,
  },
  {
    name: 'Kupon Hadiah',
    html: `<div style="text-align: center; padding: 28px 16px;">
  <div style="display: inline-block; padding: 6px 14px; background: #fcf4f2; color: #e86f32; border: 1px solid #f7d3c2; border-radius: 9999px; font-size: 12px; font-weight: 600; margin-bottom: 12px;">Voucher Apresiasi Responden</div>
  <h2 style="font-size: 20px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">Selamat, {nama_lengkap}!</h2>
  <p style="font-size: 13px; color: #64748b; margin-bottom: 16px;">Gunakan kode voucher berikut saat checkout untuk klaim reward survei Anda:</p>
  <div style="display: inline-block; padding: 10px 24px; background: #f1f5f9; border: 2px dashed #94a3b8; border-radius: 8px; font-family: monospace; font-size: 16px; font-weight: 700; letter-spacing: 2px; color: #0f172a;">SURVEY2026-OK</div>
</div>`,
  },
];

export const SurveyThemeEditor: React.FC = () => {
  const { survey, updateTheme, updateCompletedSettings } = useBuilderStore();

  const currentTheme = survey.theme || {
    themeName: 'orange',
    primaryColor: '#e86f32',
    fontFamily: 'Inter',
    borderRadius: 'md',
    headerView: 'card',
  };

  const [previewTab, setPreviewTab] = useState<'questionnaire' | 'completed'>('questionnaire');
  const [activeSection, setActiveSection] = useState<'branding' | 'thankyou'>('branding');

  // Completed HTML state
  const completedHtml =
    survey.completedHtml ||
    `<div style="text-align: center; padding: 28px 16px;">
  <h2 style="font-size: 20px; font-weight: 700; color: #1e293b; margin-bottom: 8px;">Terima Kasih, {nama_lengkap}!</h2>
  <p style="font-size: 14px; color: #64748b;">Tanggapan survei Anda telah berhasil kami simpan.</p>
</div>`;

  const showCompletedPage = survey.showCompletedPage !== false;
  const navigateToUrl = survey.navigateToUrl || '';
  const conditionalCompleted = survey.completedHtmlOnCondition || [];

  // Mock answers for live interpolation preview
  const mockAnswers: Record<string, unknown> = {
    nama_lengkap: 'Budi Santoso',
    email_responden: 'budi.santoso@example.com',
    status_pekerjaan: 'Karyawan Swasta',
    biaya_transportasi: 150000,
    apakah_sering_lembur: true,
  };

  // Helper to add conditional thank you page
  const handleAddConditionalCompleted = () => {
    const newCond: ConditionalCompletedHtml = {
      id: `cond_${Date.now()}`,
      expression: "{status_pekerjaan} = 'mahasiswa'",
      html: `<div style="text-align: center; padding: 28px 16px; background: #eff6ff; border-radius: 12px; border: 1px solid #bfdbfe;">
  <h3 style="font-size: 18px; font-weight: 700; color: #1e40af;">Terima Kasih, Rekan Mahasiswa {nama_lengkap}!</h3>
  <p style="font-size: 13px; color: #3b82f6; margin-top: 6px;">Data beasiswa dan survei akademik Anda telah kami verifikasi.</p>
</div>`,
    };
    updateCompletedSettings({
      completedHtmlOnCondition: [...conditionalCompleted, newCond],
    });
  };

  const handleRemoveConditionalCompleted = (id: string) => {
    updateCompletedSettings({
      completedHtmlOnCondition: conditionalCompleted.filter((c) => c.id !== id),
    });
  };

  const handleUpdateConditionalCompleted = (
    id: string,
    partial: Partial<ConditionalCompletedHtml>
  ) => {
    const updated = conditionalCompleted.map((c) => {
      if (c.id === id) return { ...c, ...partial };
      return c;
    });
    updateCompletedSettings({ completedHtmlOnCondition: updated });
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row h-full bg-zinc-50 dark:bg-zinc-950 overflow-hidden">
      {/* Left Pane: Theme & Branding Controls */}
      <div className="w-full md:w-80 lg:w-84 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col h-full overflow-hidden shrink-0">
        {/* Top Header of Editor */}
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Tema
          </h2>
        </div>

        {/* Section Switcher Tabs */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
          <div className="grid grid-cols-2 h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5 w-full">
            <button
              type="button"
              onClick={() => setActiveSection('branding')}
              className={`h-full px-2 rounded-md border text-xs transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                activeSection === 'branding'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span className="truncate">Gaya & Warna</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSection('thankyou');
                setPreviewTab('completed');
              }}
              className={`h-full px-2 rounded-md border text-xs transition-all flex items-center justify-center cursor-pointer min-w-0 ${
                activeSection === 'thankyou'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span className="truncate">Halaman Penutup</span>
            </button>
          </div>
        </div>

        {/* Scrollable Form Controls */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {activeSection === 'branding' ? (
            <>
              {/* Theme Color Presets */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Warna Primer
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_PRESETS.map((p) => {
                    const isSelected =
                      currentTheme.primaryColor?.toLowerCase() === p.primary.toLowerCase() ||
                      currentTheme.themeName === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          updateTheme({
                            themeName: p.id,
                            primaryColor: p.primary,
                          })
                        }
                        className={`px-3 py-2.5 rounded-lg border text-left flex items-center justify-between transition-all cursor-pointer shadow-2xs ${
                          isSelected
                            ? 'border-[#e86f32] dark:border-[#f2854b] bg-[#fcf4f2] dark:bg-orange-950/40 shadow-xs'
                            : 'border-zinc-200/80 dark:border-zinc-800 hover:border-[#e86f32] dark:hover:border-[#e86f32] bg-white dark:bg-zinc-900/90'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shadow-2xs border border-white/50 shrink-0"
                            style={{ backgroundColor: p.primary }}
                          />
                          <span className="text-xs font-medium text-zinc-800 dark:text-zinc-200 truncate">
                            {p.name}
                          </span>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#e86f32] dark:text-[#f2854b] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Hex Color Picker */}
                <div className="flex items-center gap-2.5 pt-1">
                  <span className="text-xs text-zinc-500">Warna Kustom:</span>
                  <div className="flex items-center gap-1.5 border border-zinc-200/80 dark:border-zinc-700 rounded-lg px-2 py-1 bg-white dark:bg-zinc-800 shadow-2xs">
                    <input
                      type="color"
                      value={currentTheme.primaryColor || '#e86f32'}
                      onChange={(e) =>
                        updateTheme({
                          themeName: 'custom',
                          primaryColor: e.target.value,
                        })
                      }
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                    />
                    <input
                      type="text"
                      value={currentTheme.primaryColor || '#e86f32'}
                      onChange={(e) =>
                        updateTheme({
                          themeName: 'custom',
                          primaryColor: e.target.value,
                        })
                      }
                      className="text-xs font-mono w-20 text-zinc-800 dark:text-zinc-200 focus:outline-none uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Border Radius & Card Style */}
              <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Kelengkungan Sudut
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {RADIUS_OPTIONS.map((r) => {
                    const isSelected = (currentTheme.borderRadius || 'md') === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => updateTheme({ borderRadius: r.id })}
                        className={`py-2 px-2.5 rounded-lg border text-center text-xs font-medium transition-all cursor-pointer shadow-2xs ${
                          isSelected
                            ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-orange-950/40 text-[#e86f32] dark:text-[#f2854b] font-bold'
                            : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-zinc-600 dark:text-zinc-400 hover:border-[#e86f32]'
                        }`}
                      >
                        {r.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography / Font Family */}
              <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Tipografi
                </label>
                <div className="space-y-1.5">
                  {FONT_OPTIONS.map((f) => {
                    const isSelected = (currentTheme.fontFamily || 'Inter') === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          updateTheme({
                            fontFamily: f.id as
                              | 'Inter'
                              | 'Plus Jakarta Sans'
                              | 'Roboto'
                              | 'Poppins'
                              | 'Merriweather',
                          })
                        }
                        className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between transition-all cursor-pointer shadow-2xs ${
                          isSelected
                            ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-orange-950/40 text-[#e86f32] dark:text-[#f2854b] font-bold'
                            : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-300 hover:border-[#e86f32]'
                        }`}
                      >
                        <span className="text-xs" style={{ fontFamily: getFontFamilyStyle(f.id) }}>
                          {f.name}
                        </span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#e86f32]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Header View Style */}
              <div className="space-y-2.5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Gaya Header
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'basic', label: 'Minimalis', desc: 'Tanpa garis' },
                    { id: 'card', label: 'Kartu', desc: 'Box terpisah' },
                    { id: 'banner', label: 'Banner', desc: 'Pita penuh' },
                  ].map((h) => {
                    const isSelected = (currentTheme.headerView || 'card') === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => updateTheme({ headerView: h.id as SurveyHeaderView })}
                        className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer shadow-2xs ${
                          isSelected
                            ? 'border-[#e86f32] bg-[#fcf4f2] dark:bg-orange-950/40 shadow-xs'
                            : 'border-zinc-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 hover:border-[#e86f32]'
                        }`}
                      >
                        <div
                          className={`text-xs font-bold ${
                            isSelected
                              ? 'text-[#e86f32] dark:text-[#f2854b]'
                              : 'text-zinc-800 dark:text-zinc-200'
                          }`}
                        >
                          {h.label}
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">
                          {h.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Thank You Page (completedHtml) Editor */
            <div className="space-y-5">
              {/* Toggle Show Completed Page */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-850/40">
                <div>
                  <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Tampilkan Halaman Penutup
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    Responden melihat ucapan terima kasih setelah mengklik Kirim Survei.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={showCompletedPage}
                  onChange={(e) =>
                    updateCompletedSettings({ showCompletedPage: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#e86f32] focus:ring-[#e86f32] cursor-pointer"
                />
              </div>

              {/* Template Presets */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Template Cepat
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {COMPLETED_HTML_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.name}
                      type="button"
                      onClick={() => {
                        const themedHtml = applyThemeToHtml(tmpl.html, currentTheme.primaryColor || '#e86f32');
                        updateCompletedSettings({ completedHtml: themedHtml });
                      }}
                      className="px-2.5 py-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 hover:border-[#e86f32] dark:hover:border-[#e86f32] text-center transition-all bg-white dark:bg-zinc-900/90 shadow-2xs hover:bg-[#fcf4f2] dark:hover:bg-[#e86f32]/10 cursor-pointer text-xs font-medium text-zinc-800 dark:text-zinc-200"
                    >
                      {tmpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* HTML Content with Piping Dropdown */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    HTML Ucapan Penutup
                  </label>
                  <div className="shrink-0">
                    <VariablePipingDropdown
                      onSelectVariable={(token: string) => {
                        updateCompletedSettings({
                          completedHtml: completedHtml + ' ' + token,
                        });
                      }}
                    />
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={completedHtml}
                  onChange={(e) => updateCompletedSettings({ completedHtml: e.target.value })}
                  placeholder="<div>Terima Kasih, {nama_lengkap}!</div>"
                  className="w-full text-xs font-mono p-3 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-zinc-950 text-emerald-400 focus:outline-none focus:ring-1 focus:ring-[#e86f32] leading-relaxed"
                />
                <div className="text-[11px] text-zinc-400 mt-1">
                  Dukungan Interpolasi Teks: gunakan <code>{`{nama_pertanyaan}`}</code> untuk
                  menampilkan isian jawaban responden.
                </div>
              </div>

              {/* URL Redirection */}
              <div className="space-y-1.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                  Pengalihan URL Otomatis
                </label>
                <input
                  type="text"
                  value={navigateToUrl}
                  onChange={(e) => updateCompletedSettings({ navigateToUrl: e.target.value })}
                  placeholder="https://perusahaan.com/terima-kasih"
                  className="w-full text-xs px-3 py-2 border rounded-xl border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-1 focus:ring-[#e86f32]"
                />
                <p className="text-[11px] text-zinc-400">
                  Setelah responden menyelesaikan kuesioner, tombol pengalihan langsung menuju situs
                  ini akan ditampilkan.
                </p>
              </div>

              {/* Conditional Thank You Pages */}
              <div className="space-y-2.5 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                    Halaman Penutup Bersyarat
                  </label>
                  <button
                    type="button"
                    onClick={handleAddConditionalCompleted}
                    className="text-xs text-[#e86f32] hover:text-[#d35e23] flex items-center gap-1 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Cabang</span>
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Tampilkan ucapan khusus berbeda tergantung jawaban responden (misal: beasiswa bagi
                  mahasiswa, reward bagi nilai kepuasan tinggi).
                </p>

                {conditionalCompleted.map((cond, idx) => (
                  <div
                    key={cond.id}
                    className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                        Kondisi Cabang #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveConditionalCompleted(cond.id)}
                        className="p-1 text-zinc-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                        Ekspresi Kondisi (Jika Benar):
                      </label>
                      <input
                        type="text"
                        value={cond.expression}
                        onChange={(e) =>
                          handleUpdateConditionalCompleted(cond.id, {
                            expression: e.target.value,
                          })
                        }
                        placeholder="{status_pekerjaan} = 'mahasiswa'"
                        className="w-full text-xs font-mono px-2.5 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-zinc-500 mb-0.5">
                        Konten HTML Khusus:
                      </label>
                      <textarea
                        rows={3}
                        value={cond.html}
                        onChange={(e) =>
                          handleUpdateConditionalCompleted(cond.id, { html: e.target.value })
                        }
                        className="w-full text-xs font-mono p-2 border rounded-lg border-zinc-300 dark:border-zinc-600 bg-zinc-950 text-emerald-400"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Pane: Live Interactive Theme & Thank You Page Preview */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-100 dark:bg-zinc-950">
        {/* Preview Sub-Navbar */}
        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xs flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#e86f32]" />
            <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
              Pratinjau Tema
            </span>
          </div>

          <div className="flex items-center h-8 border border-zinc-200 dark:border-zinc-800 rounded-lg p-0.5 bg-transparent text-xs font-medium gap-0.5">
            <button
              type="button"
              onClick={() => setPreviewTab('questionnaire')}
              className={`h-full px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                previewTab === 'questionnaire'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span>Kuesioner</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewTab('completed')}
              className={`h-full px-2.5 rounded-md border transition-all flex items-center gap-1.5 cursor-pointer ${
                previewTab === 'completed'
                  ? 'border-[#e86f32]/50 bg-[#e86f32]/10 text-[#e86f32] dark:text-[#f2854b] font-bold'
                  : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 bg-transparent'
              }`}
            >
              <span>Halaman Penutup</span>
            </button>
          </div>
        </div>

        {/* Preview Frame */}
        <div className="flex-1 overflow-y-auto py-8 px-4 sm:px-8 bg-zinc-100/90 dark:bg-zinc-950">
          <div
            className={`w-full max-w-xl mx-auto bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xl overflow-hidden transition-all duration-200 ${
              RADIUS_OPTIONS.find((r) => r.id === (currentTheme.borderRadius || 'md'))?.radiusClass ||
              'rounded-xl'
            }`}
            style={{
              fontFamily: getFontFamilyStyle(currentTheme.fontFamily),
            }}
          >
            {/* Header Rendering */}
            <div
              className={`p-5 sm:p-6 transition-all ${
                currentTheme.headerView === 'banner'
                  ? 'text-white'
                  : 'border-b border-zinc-100 dark:border-zinc-800'
              }`}
              style={{
                backgroundColor:
                  currentTheme.headerView === 'banner'
                    ? currentTheme.primaryColor || '#e86f32'
                    : undefined,
              }}
            >
              <div>
                <h1
                  className={`text-lg sm:text-xl font-bold leading-tight ${
                    currentTheme.headerView === 'banner'
                      ? 'text-white'
                      : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {survey.title}
                </h1>
                {survey.description && (
                  <p
                    className={`text-xs mt-1 leading-relaxed ${
                      currentTheme.headerView === 'banner'
                        ? 'text-white/85'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {survey.description}
                  </p>
                )}
              </div>
            </div>

            {/* Body of Live Preview */}
            <div className="p-5 sm:p-6">
              {previewTab === 'questionnaire' ? (
                <div className="space-y-5">
                  {/* Mock Question 1 */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      1. Nama Lengkap Responden <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      defaultValue="Budi Santoso"
                      readOnly
                      className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-800/40 text-zinc-800 dark:text-zinc-200 focus:outline-none"
                    />
                  </div>

                  {/* Mock Question 2 */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      2. Status Pekerjaan Saat Ini
                    </label>
                    <div className="space-y-1.5">
                      {['Karyawan Swasta', 'Wirausaha / Bisnis', 'Mahasiswa'].map((opt, idx) => (
                        <div
                          key={opt}
                          className={`p-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer transition-all ${
                            idx === 0
                              ? 'border-transparent font-medium shadow-2xs'
                              : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300'
                          }`}
                          style={{
                            backgroundColor:
                              idx === 0
                                ? `${currentTheme.primaryColor || '#e86f32'}15`
                                : undefined,
                            borderColor:
                              idx === 0 ? currentTheme.primaryColor || '#e86f32' : undefined,
                            color:
                              idx === 0 ? currentTheme.primaryColor || '#e86f32' : undefined,
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[10px]"
                              style={{
                                borderColor:
                                  idx === 0
                                    ? currentTheme.primaryColor || '#e86f32'
                                    : '#cbd5e1',
                                backgroundColor:
                                  idx === 0
                                    ? currentTheme.primaryColor || '#e86f32'
                                    : 'transparent',
                              }}
                            >
                              {idx === 0 && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </span>
                            <span>{opt}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mock Submit / Next Button Styled with Brand Accent */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                    <span className="text-[11px] text-zinc-400">Halaman 1 dari 4</span>
                    <button
                      type="button"
                      style={{
                        backgroundColor: currentTheme.primaryColor || '#e86f32',
                      }}
                      className="px-5 py-2 rounded-lg text-white text-xs font-bold shadow-xs hover:opacity-90 transition-opacity"
                    >
                      Lanjutkan ke Halaman Berikutnya →
                    </button>
                  </div>
                </div>
              ) : (
                /* Live Thank You Page Rendering with Text Piping */
                <div className="space-y-4">
                  <div
                    className="text-[11px] font-semibold flex items-center gap-1.5 p-2 rounded-lg border"
                    style={{
                      backgroundColor: `${currentTheme.primaryColor || '#e86f32'}15`,
                      borderColor: `${currentTheme.primaryColor || '#e86f32'}35`,
                      color: currentTheme.primaryColor || '#e86f32',
                    }}
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Pratinjau dengan data simulasi: <code>{'{nama_lengkap}'}</code> = &quot;Budi
                      Santoso&quot;
                    </span>
                  </div>

                  {/* Rendered HTML */}
                  <div
                    className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs"
                    dangerouslySetInnerHTML={{
                      __html: interpolateText(
                        applyThemeToHtml(completedHtml, currentTheme.primaryColor || '#e86f32'),
                        mockAnswers,
                        survey
                      ),
                    }}
                  />

                  {/* Navigate To URL Simulation */}
                  {navigateToUrl && (
                    <div className="text-center pt-2">
                      <a
                        href={navigateToUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          backgroundColor: currentTheme.primaryColor || '#e86f32',
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-white text-xs font-semibold shadow-xs hover:opacity-90 transition-opacity"
                      >
                        <span>Kunjungi Tautan Lanjutan</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
