import { AlertCircle, Heart, Loader2, Play, Square } from 'lucide-react';
import type { PlayerStatus, RadioStation } from '../types/radio';
import { StationArtwork } from './StationArtwork';

interface MiniPlayerProps {
  station: RadioStation;
  status: PlayerStatus;
  isFavorite: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
  onToggleFavorite: () => void;
}

export function MiniPlayer({
  station,
  status,
  isFavorite,
  onExpand,
  onTogglePlay,
  onToggleFavorite
}: MiniPlayerProps) {
  const flag = station.countryCode === 'IT' ? '🇮🇹' : '🇪🇸';

  const statusText =
    status === 'loading'
      ? 'Conectando...'
      : status === 'playing'
        ? 'En directo'
        : status === 'error'
          ? 'Error de conexión'
          : 'En pausa';

  return (
    <div className="mini-player" role="region" aria-label="Reproductor rápido">
      <button
        type="button"
        className="mini-player__main"
        onClick={onExpand}
        aria-label="Abrir reproductor completo"
      >
        <StationArtwork
          station={station}
          size="sm"
          isPlaying={status === 'playing'}
        />
        <div className="mini-player__text">
          <div className="mini-player__name">{station.name}</div>
          <div className={`mini-player__sub ${status === 'error' ? 'is-error' : ''}`}>
            {status === 'playing' && <span className="live-dot" aria-hidden="true" />}
            {status === 'error' && <AlertCircle size={12} />}
            <span>
              {flag} {statusText}
            </span>
          </div>
        </div>
      </button>

      <div className="mini-player__actions">
        <button
          type="button"
          className={`icon-btn ${isFavorite ? 'is-favorite' : ''}`}
          onClick={onToggleFavorite}
          aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
        >
          <Heart size={19} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>

        <button
          type="button"
          className="mini-player__play-btn"
          onClick={onTogglePlay}
          aria-label={status === 'playing' ? 'Detener reproducción' : 'Reproducir'}
        >
          {status === 'loading' ? (
            <Loader2 size={20} className="spin" />
          ) : status === 'playing' ? (
            <Square size={16} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
        </button>
      </div>
    </div>
  );
}
