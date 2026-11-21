// lib/services/emsifa-wilayah.ts

export interface EmsifaProvince {
  id: string;
  name: string;
}

export interface EmsifaRegency {
  id: string;
  province_id: string;
  name: string;
}

export interface EmsifaDistrict {
  id: string;
  regency_id: string;
  name: string;
}

export interface EmsifaVillage {
  id: string;
  district_id: string;
  name: string;
}

export interface RegionItem {
  id: string;
  name: string;
}

const BASE_URL = 'https://www.emsifa.com/api-wilayah-indonesia/api';

// In-memory cache to prevent redundant network requests
const memoryCache = new Map<string, RegionItem[]>();

async function fetchWithCache<T extends RegionItem>(url: string): Promise<T[]> {
  if (memoryCache.has(url)) {
    return memoryCache.get(url) as T[];
  }

  try {
    const res = await fetch(url, {
      // Allow browser caching
      cache: 'force-cache',
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch from EMSIFA API: ${res.statusText}`);
    }

    const data: T[] = await res.json();
    memoryCache.set(url, data);
    return data;
  } catch (error) {
    console.error(`[EMSIFA Wilayah] Error fetching ${url}:`, error);
    throw error;
  }
}

export const EmsifaWilayahService = {
  /**
   * Mengambil semua daftar provinsi di Indonesia
   */
  async getProvinces(): Promise<EmsifaProvince[]> {
    return fetchWithCache<EmsifaProvince>(`${BASE_URL}/provinces.json`);
  },

  /**
   * Mengambil daftar kota/kabupaten berdasarkan ID provinsi
   */
  async getRegencies(provinceId: string): Promise<EmsifaRegency[]> {
    if (!provinceId) return [];
    return fetchWithCache<EmsifaRegency>(`${BASE_URL}/regencies/${provinceId}.json`);
  },

  /**
   * Mengambil daftar kecamatan berdasarkan ID kota/kabupaten
   */
  async getDistricts(regencyId: string): Promise<EmsifaDistrict[]> {
    if (!regencyId) return [];
    return fetchWithCache<EmsifaDistrict>(`${BASE_URL}/districts/${regencyId}.json`);
  },

  /**
   * Mengambil daftar kelurahan/desa berdasarkan ID kecamatan
   */
  async getVillages(districtId: string): Promise<EmsifaVillage[]> {
    if (!districtId) return [];
    return fetchWithCache<EmsifaVillage>(`${BASE_URL}/villages/${districtId}.json`);
  },
};
