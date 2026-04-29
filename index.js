'use strict';

const DEFAULT_BASE_URL = 'https://api.nobetecza.com';
const DEFAULT_TIMEOUT = 10000;

class NobeteczaError extends Error {
  constructor(message, code, statusCode) {
    super(message);
    this.name = 'NobeteczaError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

class NobeteczaClient {
  /**
   * @param {string} apiKey - Your API key (starts with necz_)
   * @param {object} [options={}]
   * @param {string} [options.baseUrl] - Override base URL
   * @param {number} [options.timeout] - Request timeout in ms (default 10000)
   */
  constructor(apiKey, options = {}) {
    if (!apiKey) {
      throw new NobeteczaError('API key is required', 'MISSING_API_KEY', null);
    }
    this._apiKey = apiKey;
    this._baseUrl = (options.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
    this._timeout = options.timeout != null ? options.timeout : DEFAULT_TIMEOUT;
  }

  /**
   * Internal request method.
   * @param {string} path - URL path (e.g. '/v1/iller')
   * @param {object} [params={}] - Query string parameters
   * @returns {Promise<object>} Parsed JSON response body
   */
  async _request(path, params = {}) {
    const url = new URL(this._baseUrl + path);

    for (const [key, value] of Object.entries(params)) {
      if (value != null) {
        url.searchParams.set(key, String(value));
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this._timeout);

    let response;
    try {
      response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'X-Api-Key': this._apiKey,
          'Accept': 'application/json',
          'User-Agent': 'nobetecza-js/1.0.0',
        },
        signal: controller.signal,
      });
    } catch (err) {
      if (err.name === 'AbortError') {
        throw new NobeteczaError('Request timed out', 'TIMEOUT', null);
      }
      throw new NobeteczaError(err.message, 'NETWORK_ERROR', null);
    } finally {
      clearTimeout(timeoutId);
    }

    let body;
    try {
      body = await response.json();
    } catch {
      throw new NobeteczaError('Invalid JSON response from server', 'PARSE_ERROR', response.status);
    }

    if (!response.ok) {
      const message = body && body.error ? body.error : `HTTP ${response.status}`;
      const code = body && body.code ? body.code : 'SERVER_ERROR';
      const err = new NobeteczaError(message, code, response.status);
      if (body && body.usage) {
        err.usage = body.usage;
      }
      throw err;
    }

    return body;
  }

  /**
   * Get list of all 81 cities.
   * @returns {Promise<{ success: boolean, data: City[], adet: number }>}
   */
  async getCities() {
    return this._request('/v1/iller');
  }

  /**
   * Get districts of a city.
   * @param {string|number} il - City slug (e.g. 'istanbul') or plate code (e.g. 34)
   * @returns {Promise<{ success: boolean, data: District[], il: { ad: string, slug: string }, adet: number }>}
   */
  async getDistricts(il) {
    if (il == null) {
      throw new NobeteczaError("'il' parameter is required", 'MISSING_PARAMETER', null);
    }
    return this._request('/v1/ilceler', { il });
  }

  /**
   * Get today's on-duty pharmacies for a city (and optionally a district).
   * Falls back to yesterday's data if today's is unavailable (onceki_gun: true).
   * @param {string|number} il - City slug or plate code
   * @param {string} [ilce] - District slug (optional)
   * @returns {Promise<{ success: boolean, data: Pharmacy[], adet: number, tarih: string, onceki_gun: boolean, il: object, ilce: object|null }>}
   */
  async getOnDuty(il, ilce) {
    if (il == null) {
      throw new NobeteczaError("'il' parameter is required", 'MISSING_PARAMETER', null);
    }
    const params = { il };
    if (ilce != null) params.ilce = ilce;
    return this._request('/v1/nobetci', params);
  }

  /**
   * Get nearby on-duty pharmacies sorted by distance.
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {number} [radius=3000] - Search radius in meters (max 50000)
   * @returns {Promise<{ success: boolean, data: PharmacyWithDistance[], adet: number, tarih: string, onceki_gun: boolean, arama: object }>}
   */
  async getNearby(lat, lng, radius) {
    if (lat == null || lng == null) {
      throw new NobeteczaError("'lat' and 'lng' parameters are required", 'MISSING_PARAMETER', null);
    }
    const params = { lat, lng };
    if (radius != null) params.radius = radius;
    return this._request('/v1/konum', params);
  }

  /**
   * Search pharmacies by name.
   * @param {string} q - Search term (minimum 2 characters)
   * @param {string} [il] - Optional city slug to filter results
   * @returns {Promise<{ success: boolean, data: Pharmacy[], adet: number }>}
   */
  async searchPharmacy(q, il) {
    if (!q || q.length < 2) {
      throw new NobeteczaError("'q' parameter is required and must be at least 2 characters", 'MISSING_PARAMETER', null);
    }
    const params = { q };
    if (il != null) params.il = il;
    return this._request('/v1/eczane/ara', params);
  }

  /**
   * Get detailed information about a pharmacy.
   * @param {number} id - Pharmacy ID
   * @returns {Promise<{ success: boolean, data: PharmacyDetail }>}
   */
  async getPharmacy(id) {
    if (id == null) {
      throw new NobeteczaError("'id' parameter is required", 'MISSING_PARAMETER', null);
    }
    return this._request(`/v1/eczane/${encodeURIComponent(id)}`);
  }

  /**
   * List pharmacies with pagination and optional filters.
   * @param {object} [options={}]
   * @param {string|number} [options.il] - City slug or plate code
   * @param {string} [options.ilce] - District slug
   * @param {number} [options.page=1] - Page number
   * @param {number} [options.limit=20] - Records per page (max 10000)
   * @returns {Promise<{ success: boolean, data: PharmacyWithDutyFlag[], sayfalama: Pagination }>}
   */
  async listPharmacies(options = {}) {
    const params = {};
    if (options.il != null) params.il = options.il;
    if (options.ilce != null) params.ilce = options.ilce;
    if (options.page != null) params.page = options.page;
    if (options.limit != null) params.limit = options.limit;
    return this._request('/v1/eczaneler', params);
  }
}

NobeteczaClient.NobeteczaError = NobeteczaError;
module.exports = NobeteczaClient;
