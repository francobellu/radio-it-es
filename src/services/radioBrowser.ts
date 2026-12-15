import type { CountryCode, RadioStation } from '../types/radio';
import { FEATURED_STATIONS } from '../data/featuredStations';

const API_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://fi1.api.radio-browser.info'
];

interface RadioBrowserRawStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  state: string;
  codec: string;
  bitrate: number;
  hls: number;
  clickcount: number;
  lastcheckok: number;
}

const memoryCache = new Map<string, { ts: number; data: RadioStation[] }>();
const CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutos

let preferredMirrorIndex = 0;

async function fetchFromMirrors<T>(path: string, signal?: AbortSignal): Promise<T> {
  let lastError: unknown;

  for (let offset = 0; offset < API_MIRRORS.length; offset += 1) {
    const idx = (preferredMirrorIndex + offset) % API_MIRRORS.length;
    const base = API_MIRRORS[idx];
    try {
      const response = await fetch(`${base}${path}`, {
        signal,
        headers: {
          Accept: 'application/json'
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      preferredMirrorIndex = idx;
      return (await response.json()) as T;
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') {
        throw error;
      }
      lastError = error;
    }
  }

  throw lastError ?? new Error('No se pudo conectar con Radio Browser API');
}

function normalizeStation(raw: RadioBrowserRawStation): RadioStation | null {
  const code = raw.countrycode?.toUpperCase();
  if (code !== 'IT' && code !== 'ES') return null;

  const streamUrl = (raw.url_resolved || raw.url || '').trim();
  if (!streamUrl) return null;

  // Evitar contenido mixto en PWA HTTPS (permitir http solo si estamos en localhost)
  const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
  if (isHttpsPage && !streamUrl.startsWith('https://')) {
    return null;
  }

  const name = raw.name.replace(/\s+/g, ' ').trim();
  if (!name) return null;

  const tags = raw.tags
    ? raw.tags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 4)
    : [];

  const favicon = raw.favicon?.trim();
  const safeFavicon =
    favicon && favicon.startsWith('https://') ? favicon : undefined;

  return {
    id: raw.stationuuid,
    name,
    streamUrl,
    homepage: raw.homepage?.trim() || undefined,
    favicon: safeFavicon,
    countryCode: code,
    countryName: code === 'IT' ? 'Italia' : 'España',
    state: raw.state?.trim() || undefined,
    tags,
    codec: raw.codec?.toUpperCase() || undefined,
    bitrate: raw.bitrate || undefined,
    isHls: raw.hls === 1 || streamUrl.toLowerCase().includes('.m3u8'),
    clicks: raw.clickcount || 0
  };
}

function deduplicateStations(stations: RadioStation[]): RadioStation[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();
  const result: RadioStation[] = [];

  for (const station of stations) {
    const urlKey = station.streamUrl.toLowerCase();
    const nameKey = `${station.countryCode}:${station.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    if (seenUrls.has(urlKey) || seenNames.has(nameKey)) continue;
    seenUrls.add(urlKey);
    seenNames.add(nameKey);
    result.push(station);
  }

  return result;
}

export interface SearchStationsParams {
  country?: CountryCode | 'ALL';
  query?: string;
  tag?: string;
  limit?: number;
  signal?: AbortSignal;
}

export async function fetchStations({
  country = 'ALL',
  query = '',
  tag = '',
  limit = 40,
  signal
}: SearchStationsParams): Promise<RadioStation[]> {
  const trimmedQuery = query.trim();
  const trimmedTag = tag.trim().toLowerCase();
  const cacheKey = `${country}|${trimmedQuery.toLowerCase()}|${trimmedTag}|${limit}`;

  const cached = memoryCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const countriesToFetch: CountryCode[] = country === 'ALL' ? ['IT', 'ES'] : [country];
  const perCountryLimit = country === 'ALL' ? Math.ceil(limit / 2) + 8 : limit + 10;

  try {
    const responses = await Promise.all(
      countriesToFetch.map(async (cc) => {
        const params = new URLSearchParams({
          countrycode: cc,
          hidebroken: 'true',
          order: 'clickcount',
          reverse: 'true',
          limit: String(perCountryLimit)
        });

        if (trimmedQuery) {
          params.set('name', trimmedQuery);
        }
        if (trimmedTag) {
          params.set('tag', trimmedTag);
        }

        const rawList = await fetchFromMirrors<RadioBrowserRawStation[]>(
          `/json/stations/search?${params.toString()}`,
          signal
        );

        return rawList
          .filter((item) => item.lastcheckok === 1)
          .map(normalizeStation)
          .filter((item): item is RadioStation => item !== null);
      })
    );

    let combined: RadioStation[] = [];

    if (country === 'ALL' && responses.length === 2) {
      // Intercalar emisoras de Italia y España para balancear la vista Explorar
      const [itList, esList] = responses;
      const maxLen = Math.max(itList.length, esList.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (itList[i]) combined.push(itList[i]);
        if (esList[i]) combined.push(esList[i]);
      }
    } else {
      combined = responses.flat();
    }

    const deduped = deduplicateStations(combined).slice(0, limit);
    memoryCache.set(cacheKey, { ts: Date.now(), data: deduped });
    return deduped;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') {
      throw error;
    }

    // Fallback offline / error de red: filtrar emisoras destacadas locales
    return FEATURED_STATIONS.filter((st) => {
      if (country !== 'ALL' && st.countryCode !== country) return false;
      if (trimmedQuery && !st.name.toLowerCase().includes(trimmedQuery.toLowerCase())) {
        return false;
      }
      if (trimmedTag && !st.tags.some((t) => t.includes(trimmedTag))) {
        return false;
      }
      return true;
    });
  }
}

export function reportStationClick(stationId: string): void {
  if (stationId.startsWith('featured-')) return;
  const base = API_MIRRORS[preferredMirrorIndex] ?? API_MIRRORS[0];
  fetch(`${base}/json/url/${encodeURIComponent(stationId)}`, {
    method: 'POST',
    keepalive: true
  }).catch(() => {
    // Ignorar errores de telemetría
  });
}
