export type CountryCode = 'IT' | 'ES';

export type NavTab = 'explore' | 'IT' | 'ES' | 'favorites';

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface RadioStation {
  id: string;
  name: string;
  streamUrl: string;
  homepage?: string;
  favicon?: string;
  countryCode: CountryCode;
  countryName: string;
  state?: string;
  tags: string[];
  codec?: string;
  bitrate?: number;
  isHls?: boolean;
  clicks?: number;
  featured?: boolean;
  accentColor?: string;
}

export interface GenreOption {
  id: string;
  label: string;
  queryTag: string;
}
