import {
  ChevronDown,
  ExternalLink,
  Heart,
  Loader2,
  Moon,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { PlayerStatus, RadioStation } from '../types/radio';
import { StationArtwork } from './StationArtwork';

interface ExpandedPlayerProps {
  station: RadioStation;
  status: PlayerStatus;
  errorMessage: string | null;
  volume: number;
  isMuted: boolean;
  isFavorite: boolean;
  canSkip: boolean;
  sleepSecondsLeft: number | null;
  onClose: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onRetry: () => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: () => void;
  onSetSleepTimer: (minutes: number | null) => void;
}

const SLEEP_PRESETS = [
  { label: 'Off', minutes: null },
  { label: '15m', minutes: 15 },
  { label: '30m', minutes: 30 },
  { label: '45m', minutes: 45 },
  { label: '60m', minutes: 60 }
];

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function ExpandedPlayer({
  station,
  status,
  errorMessage,
  volume,
  isMuted,
  isFavorite,
  canSkip,
  sleepSecondsLeft,
  onClose,
  onTogglePlay,
  onNext,
  onPrev,
  onRetry,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onSetSleepTimer
}: ExpandedPlayerProps) {
  const flag = station.countryCode === 'IT' ? '🇮🇹' : '🇪🇸';

  return (
    <div className="expanded-player" role="dialog" aria-modal="true" aria-label="Reproductor de radio">
      <div className="expanded-player__inner">
        <header className="expanded-player__header">
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Minimizar reproductor"
          >
            <ChevronDown size={24} />
          </button>

          <div className="expanded-player__header-center">
            <span className="expanded-player__eyebrow">
              {flag} {station.countryName}
            </span>
            <span className="expanded-player__live-pill">
              {status === 'playing' && <span className="live-dot" aria-hidden="true" />}
              {status === 'playing'
                ? 'EN DIRECTO'
                : status === 'loading'
                  ? 'CONECTANDO...'
                  : status === 'error'
                    ? 'SIN SEÑAL'
                    : 'EN PAUSA'}
            </span>
          </div>

          <button
            type="button"
            className={`icon-btn ${isFavorite ? 'is-favorite' : ''}`}
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          >
            <Heart size={22} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
        </header>

        <div className="expanded-player__stage">
          <div className={`artwork-glow ${status === 'playing' ? 'is-playing' : ''}`}>
            <StationArtwork
              station={station}
              size="lg"
              isPlaying={status === 'playing'}
            />
          </div>

          <div className="expanded-player__title-block">
            <h2 className="expanded-player__name">{station.name}</h2>
            <p className="expanded-player__subtitle">
              {station.state ? `${station.state} · ` : ''}
              {station.tags.length > 0 ? station.tags.join(' · ') : 'Emisión en directo'}
            </p>
            <div className="expanded-player__badges">
              {station.codec && <span className="meta-pill">{station.codec}</span>}
              {station.bitrate ? <span className="meta-pill">{station.bitrate} kbps</span> : null}
              {station.isHls && <span className="meta-pill">HLS</span>}
              {station.homepage && (
                <a
                  href={station.homepage}
                  target="_blank"
                  rel="noreferrer"
                  className="meta-pill meta-pill--link"
                >
                  Web <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>

          {status === 'error' && errorMessage && (
            <div className="player-error-banner">
              <p>{errorMessage}</p>
              <button type="button" className="retry-btn" onClick={onRetry}>
                <RotateCcw size={14} /> Reintentar
              </button>
            </div>
          )}
        </div>

        <div className="expanded-player__controls-area">
          <div className="transport-controls">
            <button
              type="button"
              className="transport-btn"
              onClick={onPrev}
              disabled={!canSkip}
              aria-label="Emisora anterior"
            >
              <SkipBack size={24} fill="currentColor" />
            </button>

            <button
              type="button"
              className="transport-btn transport-btn--primary"
              onClick={onTogglePlay}
              aria-label={status === 'playing' ? 'Detener' : 'Reproducir'}
            >
              {status === 'loading' ? (
                <Loader2 size={28} className="spin" />
              ) : status === 'playing' ? (
                <Square size={22} fill="currentColor" />
              ) : (
                <Play size={26} fill="currentColor" style={{ marginLeft: 3 }} />
              )}
            </button>

            <button
              type="button"
              className="transport-btn"
              onClick={onNext}
              disabled={!canSkip}
              aria-label="Siguiente emisora"
            >
              <SkipForward size={24} fill="currentColor" />
            </button>
          </div>

          <div className="volume-row">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
            >
              {isMuted || volume === 0 ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volumen"
              className="volume-slider"
            />
          </div>

          <div className="sleep-timer-card">
            <div className="sleep-timer-card__header">
              <span className="sleep-timer-card__label">
                <Moon size={15} /> Temporizador de apagado
              </span>
              {sleepSecondsLeft !== null && (
                <span className="sleep-timer-card__countdown">
                  Apagado en {formatCountdown(sleepSecondsLeft)}
                </span>
              )}
            </div>
            <div className="sleep-timer-card__chips">
              {SLEEP_PRESETS.map((preset) => {
                const isActive =
                  preset.minutes === null
                    ? sleepSecondsLeft === null
                    : sleepSecondsLeft !== null &&
                      Math.ceil(sleepSecondsLeft / 60) <= preset.minutes &&
                      Math.ceil(sleepSecondsLeft / 60) > preset.minutes - 15;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className={`sleep-chip ${isActive ? 'is-active' : ''}`}
                    onClick={() => onSetSleepTimer(preset.minutes)}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
