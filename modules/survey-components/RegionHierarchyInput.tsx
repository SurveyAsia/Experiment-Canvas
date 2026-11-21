// modules/survey-components/RegionHierarchyInput.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, AlertCircle, RefreshCw, MapPin } from 'lucide-react';
import { RegionHierarchyConfig, RegionLevel } from '@/types/survey';
import {
  EmsifaWilayahService,
  RegionItem,
  EmsifaProvince,
  EmsifaRegency,
  EmsifaDistrict,
  EmsifaVillage,
} from '@/lib/services/emsifa-wilayah';

export interface RegionCompositeValue {
  province?: { id: string; name: string };
  regency?: { id: string; name: string };
  district?: { id: string; name: string };
  village?: { id: string; name: string };
}

export interface RegionIdOnlyValue {
  province?: string;
  regency?: string;
  district?: string;
  village?: string;
}

export type RegionSelectionValue = RegionCompositeValue | RegionIdOnlyValue | undefined;

interface RegionHierarchyInputProps {
  config: RegionHierarchyConfig;
  value: RegionSelectionValue;
  onChange: (value: RegionSelectionValue) => void;
  disabled?: boolean;
}

export const RegionHierarchyInput: React.FC<RegionHierarchyInputProps> = ({
  config,
  value,
  onChange,
  disabled = false,
}) => {
  const { levels, labels, saveFormat } = config;

  // Options state for each level
  const [provinces, setProvinces] = useState<EmsifaProvince[]>([]);
  const [regencies, setRegencies] = useState<EmsifaRegency[]>([]);
  const [districts, setDistricts] = useState<EmsifaDistrict[]>([]);
  const [villages, setVillages] = useState<EmsifaVillage[]>([]);

  // Loading state per level
  const [loading, setLoading] = useState<Record<RegionLevel, boolean>>({
    province: false,
    regency: false,
    district: false,
    village: false,
  });

  // Error state per level
  const [errors, setErrors] = useState<Record<RegionLevel, string | null>>({
    province: null,
    regency: null,
    district: null,
    village: null,
  });

  // Normalized current values (supporting both composite and id_only in state read)
  const currentProvinceId =
    typeof value === 'object' && value !== null
      ? typeof (value as RegionCompositeValue).province === 'object'
        ? (value as RegionCompositeValue).province?.id || ''
        : (value as RegionIdOnlyValue).province || ''
      : '';

  const currentRegencyId =
    typeof value === 'object' && value !== null
      ? typeof (value as RegionCompositeValue).regency === 'object'
        ? (value as RegionCompositeValue).regency?.id || ''
        : (value as RegionIdOnlyValue).regency || ''
      : '';

  const currentDistrictId =
    typeof value === 'object' && value !== null
      ? typeof (value as RegionCompositeValue).district === 'object'
        ? (value as RegionCompositeValue).district?.id || ''
        : (value as RegionIdOnlyValue).district || ''
      : '';

  const currentVillageId =
    typeof value === 'object' && value !== null
      ? typeof (value as RegionCompositeValue).village === 'object'
        ? (value as RegionCompositeValue).village?.id || ''
        : (value as RegionIdOnlyValue).village || ''
      : '';

  // 1. Fetch Provinces on Mount using async promise
  const fetchProvinces = () => {
    if (!levels.includes('province')) return;
    setLoading((prev) => ({ ...prev, province: true }));
    setErrors((prev) => ({ ...prev, province: null }));

    EmsifaWilayahService.getProvinces()
      .then((data) => {
        setProvinces(data);
      })
      .catch(() => {
        setErrors((prev) => ({
          ...prev,
          province: 'Gagal memuat provinsi dari server EMSIFA.',
        }));
      })
      .finally(() => {
        setLoading((prev) => ({ ...prev, province: false }));
      });
  };

  useEffect(() => {
    let ignore = false;
    if (levels.includes('province')) {
      EmsifaWilayahService.getProvinces()
        .then((data) => {
          if (!ignore) setProvinces(data);
        })
        .catch(() => {
          if (!ignore) {
            setErrors((prev) => ({
              ...prev,
              province: 'Gagal memuat provinsi dari server EMSIFA.',
            }));
          }
        });
    }
    return () => {
      ignore = true;
    };
  }, [levels]);

  // Handle Province Select
  const handleProvinceSelect = (provId: string) => {
    if (!provId) {
      setRegencies([]);
      setDistricts([]);
      setVillages([]);
      onChange(undefined);
      return;
    }

    const provObj = provinces.find((p) => p.id === provId);

    // Reset children options
    setRegencies([]);
    setDistricts([]);
    setVillages([]);

    // Update form answer
    if (saveFormat === 'composite') {
      onChange({
        province: provObj ? { id: provObj.id, name: provObj.name } : undefined,
        regency: undefined,
        district: undefined,
        village: undefined,
      });
    } else {
      onChange({
        province: provId,
        regency: undefined,
        district: undefined,
        village: undefined,
      });
    }

    // Fetch next level (regencies)
    if (levels.includes('regency')) {
      setLoading((prev) => ({ ...prev, regency: true }));
      setErrors((prev) => ({ ...prev, regency: null }));

      EmsifaWilayahService.getRegencies(provId)
        .then((data) => {
          setRegencies(data);
        })
        .catch(() => {
          setErrors((prev) => ({
            ...prev,
            regency: 'Gagal memuat kota/kabupaten.',
          }));
        })
        .finally(() => {
          setLoading((prev) => ({ ...prev, regency: false }));
        });
    }
  };

  // Handle Regency Select
  const handleRegencySelect = (regId: string) => {
    if (!regId) return;

    const regObj = regencies.find((r) => r.id === regId);
    const provObj = provinces.find((p) => p.id === currentProvinceId);

    // Reset deeper children options
    setDistricts([]);
    setVillages([]);

    // Update form answer
    if (saveFormat === 'composite') {
      onChange({
        province: provObj ? { id: provObj.id, name: provObj.name } : undefined,
        regency: regObj ? { id: regObj.id, name: regObj.name } : undefined,
        district: undefined,
        village: undefined,
      });
    } else {
      onChange({
        province: currentProvinceId,
        regency: regId,
        district: undefined,
        village: undefined,
      });
    }

    // Fetch next level (districts)
    if (levels.includes('district')) {
      setLoading((prev) => ({ ...prev, district: true }));
      setErrors((prev) => ({ ...prev, district: null }));

      EmsifaWilayahService.getDistricts(regId)
        .then((data) => {
          setDistricts(data);
        })
        .catch(() => {
          setErrors((prev) => ({
            ...prev,
            district: 'Gagal memuat kecamatan.',
          }));
        })
        .finally(() => {
          setLoading((prev) => ({ ...prev, district: false }));
        });
    }
  };

  // Handle District Select
  const handleDistrictSelect = (distId: string) => {
    if (!distId) return;

    const distObj = districts.find((d) => d.id === distId);
    const regObj = regencies.find((r) => r.id === currentRegencyId);
    const provObj = provinces.find((p) => p.id === currentProvinceId);

    // Reset village options
    setVillages([]);

    // Update form answer
    if (saveFormat === 'composite') {
      onChange({
        province: provObj ? { id: provObj.id, name: provObj.name } : undefined,
        regency: regObj ? { id: regObj.id, name: regObj.name } : undefined,
        district: distObj ? { id: distObj.id, name: distObj.name } : undefined,
        village: undefined,
      });
    } else {
      onChange({
        province: currentProvinceId,
        regency: currentRegencyId,
        district: distId,
        village: undefined,
      });
    }

    // Fetch next level (villages)
    if (levels.includes('village')) {
      setLoading((prev) => ({ ...prev, village: true }));
      setErrors((prev) => ({ ...prev, village: null }));

      EmsifaWilayahService.getVillages(distId)
        .then((data) => {
          setVillages(data);
        })
        .catch(() => {
          setErrors((prev) => ({
            ...prev,
            village: 'Gagal memuat kelurahan/desa.',
          }));
        })
        .finally(() => {
          setLoading((prev) => ({ ...prev, village: false }));
        });
    }
  };

  // Handle Village Select
  const handleVillageSelect = (vilId: string) => {
    if (!vilId) return;

    const vilObj = villages.find((v) => v.id === vilId);
    const distObj = districts.find((d) => d.id === currentDistrictId);
    const regObj = regencies.find((r) => r.id === currentRegencyId);
    const provObj = provinces.find((p) => p.id === currentProvinceId);

    if (saveFormat === 'composite') {
      onChange({
        province: provObj ? { id: provObj.id, name: provObj.name } : undefined,
        regency: regObj ? { id: regObj.id, name: regObj.name } : undefined,
        district: distObj ? { id: distObj.id, name: distObj.name } : undefined,
        village: vilObj ? { id: vilObj.id, name: vilObj.name } : undefined,
      });
    } else {
      onChange({
        province: currentProvinceId,
        regency: currentRegencyId,
        district: currentDistrictId,
        village: vilId,
      });
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-rose-200/80 dark:border-rose-950/60 bg-rose-50/15 dark:bg-rose-950/10 space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-rose-700 dark:text-rose-400">
        <span className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" />
          <span>Pilih Wilayah Domisili (EMSIFA Live Dataset)</span>
        </span>
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-mono">
          Kemendagri
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Level 1: Provinsi */}
        {levels.includes('province') && (
          <RegionSelectField
            label={labels.province || 'Provinsi'}
            value={currentProvinceId}
            options={provinces}
            loading={loading.province}
            error={errors.province}
            disabled={disabled}
            placeholder="-- Pilih Provinsi --"
            onChange={handleProvinceSelect}
            onRetry={fetchProvinces}
          />
        )}

        {/* Level 2: Kota / Kabupaten */}
        {levels.includes('regency') && (
          <RegionSelectField
            label={labels.regency || 'Kota / Kabupaten'}
            value={currentRegencyId}
            options={regencies}
            loading={loading.regency}
            error={errors.regency}
            disabled={disabled || !currentProvinceId || loading.province}
            placeholder={
              !currentProvinceId
                ? 'Pilih provinsi terlebih dahulu'
                : '-- Pilih Kota / Kabupaten --'
            }
            onChange={handleRegencySelect}
            onRetry={() => handleProvinceSelect(currentProvinceId)}
          />
        )}

        {/* Level 3: Kecamatan */}
        {levels.includes('district') && (
          <RegionSelectField
            label={labels.district || 'Kecamatan'}
            value={currentDistrictId}
            options={districts}
            loading={loading.district}
            error={errors.district}
            disabled={disabled || !currentRegencyId || loading.regency}
            placeholder={
              !currentRegencyId
                ? 'Pilih kota/kabupaten terlebih dahulu'
                : '-- Pilih Kecamatan --'
            }
            onChange={handleDistrictSelect}
            onRetry={() => handleRegencySelect(currentRegencyId)}
          />
        )}

        {/* Level 4: Kelurahan / Desa */}
        {levels.includes('village') && (
          <RegionSelectField
            label={labels.village || 'Kelurahan / Desa'}
            value={currentVillageId}
            options={villages}
            loading={loading.village}
            error={errors.village}
            disabled={disabled || !currentDistrictId || loading.district}
            placeholder={
              !currentDistrictId
                ? 'Pilih kecamatan terlebih dahulu'
                : '-- Pilih Kelurahan / Desa --'
            }
            onChange={handleVillageSelect}
            onRetry={() => handleDistrictSelect(currentDistrictId)}
          />
        )}
      </div>
    </div>
  );
};

interface RegionSelectFieldProps {
  label: string;
  value: string;
  options: RegionItem[];
  loading: boolean;
  error: string | null;
  disabled: boolean;
  placeholder: string;
  onChange: (id: string) => void;
  onRetry: () => void;
}

const RegionSelectField: React.FC<RegionSelectFieldProps> = ({
  label,
  value,
  options,
  loading,
  error,
  disabled,
  placeholder,
  onChange,
  onRetry,
}) => {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
          {label}
        </label>
        {loading && (
          <span className="flex items-center gap-1 text-[10px] text-zinc-400">
            <Loader2 className="w-3 h-3 animate-spin text-rose-500" />
            <span>Memuat...</span>
          </span>
        )}
      </div>

      {error ? (
        <div className="flex items-center gap-2 p-1.5 rounded-lg border border-red-200 dark:border-red-950/60 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-[11px]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span className="flex-1 truncate">{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-700"
            title="Coba lagi"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      ) : (
        <select
          value={value}
          disabled={disabled || loading}
          onChange={(e) => onChange(e.target.value)}
          className="w-full text-xs px-2.5 py-1.5 border rounded-lg border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-rose-500 disabled:opacity-50 disabled:bg-zinc-50 dark:disabled:bg-zinc-850 cursor-pointer"
        >
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};
