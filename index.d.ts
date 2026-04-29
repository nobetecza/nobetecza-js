export interface Location {
  lat: number;
  lng: number;
}

export interface Pharmacy {
  id: number;
  ad: string;
  adres: string;
  telefon: string;
  il: string;
  il_slug: string;
  ilce: string;
  ilce_slug: string;
  tarif: string | null;
  konum: Location;
}

export interface PharmacyWithDistance extends Pharmacy {
  /** Distance in meters */
  mesafe: number;
}

export interface PharmacyWithDutyFlag extends Pharmacy {
  /** Whether this pharmacy is on duty today */
  nobetci: boolean;
}

export interface DutyStats {
  /** Total number of duty shifts */
  toplam: number;
  /** Date of first duty (YYYY-MM-DD) */
  ilk_nobet: string;
  /** Date of most recent duty (YYYY-MM-DD) */
  son_nobet: string;
}

export interface PharmacyDetail extends Pharmacy {
  nobet_istatistik: DutyStats;
}

export interface City {
  id: number;
  ad: string;
  slug: string;
  plaka: number;
}

export interface District {
  id: number;
  ad: string;
  slug: string;
}

export interface Pagination {
  toplam: number;
  sayfa: number;
  limit: number;
  toplam_sayfa: number;
  sonraki: number | null;
  onceki: number | null;
}

export interface CityRef {
  ad: string;
  slug: string;
}

export interface DistrictRef {
  ad: string;
  slug: string;
}

export interface SearchArea {
  lat: number;
  lng: number;
  radius_metre: number;
}

export interface UsageInfo {
  used: number;
  limit: number;
  reset: string;
}

export interface PlatformStats {
  il_sayisi: number;
  eczane_sayisi: number;
  bugun_nobetci: number;
  gunluk_istek: number;
}

// --- Response types ---

export interface HealthResponse {
  status: string;
  version: string;
}

export interface StatsResponse {
  success: boolean;
  data: PlatformStats;
}

export interface CitiesResponse {
  success: boolean;
  data: City[];
  adet: number;
}

export interface DistrictsResponse {
  success: boolean;
  data: District[];
  il: CityRef;
  adet: number;
}

export interface OnDutyResponse {
  success: boolean;
  data: Pharmacy[];
  adet: number;
  tarih: string;
  onceki_gun: boolean;
  il: CityRef;
  ilce: DistrictRef | null;
}

export interface NearbyResponse {
  success: boolean;
  data: PharmacyWithDistance[];
  adet: number;
  tarih: string;
  onceki_gun: boolean;
  arama: SearchArea;
}

export interface SearchResponse {
  success: boolean;
  data: Pharmacy[];
  adet: number;
}

export interface PharmacyDetailResponse {
  success: boolean;
  data: PharmacyDetail;
}

export interface ListPharmaciesResponse {
  success: boolean;
  data: PharmacyWithDutyFlag[];
  sayfalama: Pagination;
}

// --- Options ---

export interface ClientOptions {
  /** Override the default base URL (https://api.nobetecza.com) */
  baseUrl?: string;
  /** Request timeout in milliseconds (default: 10000) */
  timeout?: number;
}

export interface ListPharmaciesOptions {
  /** City slug (e.g. 'istanbul') or plate code (e.g. 34) */
  il?: string | number;
  /** District slug */
  ilce?: string;
  /** Page number (default: 1) */
  page?: number;
  /** Records per page, max 10000 (default: 20) */
  limit?: number;
}

// --- Error class ---

export class NobeteczaError extends Error {
  /** Error code from the API (e.g. 'INVALID_API_KEY') */
  code: string;
  /** HTTP status code, or null for network/timeout errors */
  statusCode: number | null;
  /** Usage info, present on MONTHLY_LIMIT_EXCEEDED errors */
  usage?: UsageInfo;
}

// --- Client class ---

declare class NobeteczaClient {
  static NobeteczaError: typeof NobeteczaError;

  /**
   * Create a new NobeteczaClient instance.
   * @param apiKey - Your API key (starts with necz_)
   * @param options - Optional configuration
   */
  constructor(apiKey: string, options?: ClientOptions);

  /**
   * Check API health status.
   */
  health(): Promise<HealthResponse>;

  /**
   * Get platform-wide statistics.
   */
  stats(): Promise<StatsResponse>;

  /**
   * Get list of all 81 cities.
   */
  getCities(): Promise<CitiesResponse>;

  /**
   * Get districts of a city.
   * @param il - City slug (e.g. 'istanbul') or plate code (e.g. 34)
   */
  getDistricts(il: string | number): Promise<DistrictsResponse>;

  /**
   * Get today's on-duty pharmacies. Falls back to yesterday if today is empty.
   * @param il - City slug or plate code
   * @param ilce - Optional district slug
   */
  getOnDuty(il: string | number, ilce?: string): Promise<OnDutyResponse>;

  /**
   * Get nearby on-duty pharmacies sorted by distance. Max 20 results.
   * @param lat - Latitude
   * @param lng - Longitude
   * @param radius - Search radius in meters (default 3000, max 50000)
   */
  getNearby(lat: number, lng: number, radius?: number): Promise<NearbyResponse>;

  /**
   * Search pharmacies by name (minimum 2 characters).
   * @param q - Search term
   * @param il - Optional city slug to filter results
   */
  searchPharmacy(q: string, il?: string): Promise<SearchResponse>;

  /**
   * Get detailed information and duty statistics for a pharmacy.
   * @param id - Pharmacy ID
   */
  getPharmacy(id: number): Promise<PharmacyDetailResponse>;

  /**
   * List pharmacies with pagination and optional filters.
   * @param options - Filter and pagination options
   */
  listPharmacies(options?: ListPharmaciesOptions): Promise<ListPharmaciesResponse>;
}

export = NobeteczaClient;
