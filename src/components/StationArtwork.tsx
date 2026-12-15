import { useEffect, useState } from 'react';
import type { RadioStation } from '../types/radio';

interface StationArtworkProps {
  station: RadioStation;
  size?: 'sm' | 'md' | 'lg';
  isPlaying?: boolean;
}

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, #2563eb, #7c3aed)',
  'linear-gradient(135deg, #e11d48, #f97316)',
  'linear-gradient(135deg, #059669, #0ea5e9)',
  'linear-gradient(135deg, #d97706, #dc2626)',
  'linear-gradient(135deg, #4f46e5, #06b6d4)',
  'linear-gradient(135deg, #be185d, #9333ea)'
];

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'FM';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function getGradientForStation(station: RadioStation): string {
  if (station.accentColor) {
    return `linear-gradient(135deg, ${station.accentColor}, #1e293b)`;
  }
  let hash = 0;
  for (let i = 0; i < station.name.length; i += 1) {
    hash = (hash * 31 + station.name.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length];
}

export function StationArtwork({
  station,
  size = 'md',
  isPlaying = false
}: StationArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [station.id, station.favicon]);

  const showImage = Boolean(station.favicon && !imgFailed);

  return (
    <div
      className={`artwork artwork--${size} ${isPlaying ? 'artwork--playing' : ''}`}
      style={{ background: showImage ? '#141925' : getGradientForStation(station) }}
    >
      {showImage ? (
        <img
          src={station.favicon}
          alt={station.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className="artwork__initials">{getInitials(station.name)}</span>
      )}
      {isPlaying && (
        <div className="artwork__eq" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      )}
    </div>
  );
}
