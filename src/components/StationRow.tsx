import { Heart, Loader2, Play, Square } from 'lucide-react';
import type { PlayerStatus, RadioStation } from '../types/radio';
import { StationArtwork } from './StationArtwork';

interface StationRowProps {
  station: RadioStation;
  isCurrent: boolean;
  playerStatus: PlayerStatus;
  isFavorite: boolean;
  onPlay: () => void;
  onToggleFavorite: () => void;
}

export function StationRow({
  station,
  isCurrent,
  playerStatus,
  isFavorite,
  onPlay,
  onToggleFavorite
}: StationRowProps) {
  const isPlaying = isCurrent && playerStatus === 'playing';
  const isLoading = isCurrent && playerStatus === 'loading';
  const flag = station.countryCode === 'IT' ? '🇮🇹' : '🇪🇸';

  return (
    <div className={`station-row ${isCurrent ? 'station-row--active' : ''}`}>
      <button
        type="button"
        className="station-row__main"
        onClick={onPlay}
        aria-label={`Reproducir ${station.name}`}
      >
        <StationArtwork station={station} size="md" isPlaying={isPlaying} />

        <div className="station-row__info">
          <div className="station-row__title-line">
            <span className="station-row__name">{station.name}</span>
          </div>
          <div className="station-row__meta">
            <span className="station-row__country">
              <span aria-hidden="true">{flag}</span> {station.countryName}
              {station.state ? ` · ${station.state}` : ''}
            </span>
            {station.bitrate ? (
              <span className="station-row__badge">
                {station.codec || 'AUDIO'} {station.bitrate}k
              </span>
            ) : station.codec ? (
              <span className="station-row__badge">{station.codec}</span>
            ) : null}
          </div>
          {station.tags.length > 0 && (
            <div className="station-row__tags">
              {station.tags.slice(0, 3).join(' · ')}
            </div>
          )}
        </div>

        <div className="station-row__status-icon" aria-hidden="true">
          {isLoading ? (
            <Loader2 size={18} className="spin" />
          ) : isPlaying ? (
            <Square size={14} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </div>
      </button>

      <button
        type="button"
        className={`icon-btn station-row__fav ${isFavorite ? 'is-favorite' : ''}`}
        onClick={onToggleFavorite}
        aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      >
        <Heart size={18} fill={isFavorite ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}
