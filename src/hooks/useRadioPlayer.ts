import { useCallback, useEffect, useRef, useState } from 'react';
import type HlsType from 'hls.js';
import type { PlayerStatus, RadioStation } from '../types/radio';
import { reportStationClick } from '../services/radioBrowser';

interface UseRadioPlayerOptions {
  onPlaySuccess?: (station: RadioStation) => void;
}

export function useRadioPlayer({ onPlaySuccess }: UseRadioPlayerOptions = {}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<HlsType | null>(null);
  const onPlaySuccessRef = useRef(onPlaySuccess);
  onPlaySuccessRef.current = onPlaySuccess;

  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [queue, setQueue] = useState<RadioStation[]>([]);
  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ondamed_volume');
      return saved ? Math.min(1, Math.max(0, Number(saved))) : 0.9;
    } catch {
      return 0.9;
    }
  });
  const [isMuted, setIsMuted] = useState(false);

  // Temporizador de apagado (Sleep Timer)
  const [sleepEndTime, setSleepEndTime] = useState<number | null>(null);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const ensureAudioElement = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'none';
      audio.crossOrigin = 'anonymous';
      audio.volume = volume;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, [volume]);

  const stopPlayback = useCallback(() => {
    destroyHls();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setStatus('paused');
  }, [destroyHls]);

  const loadAndPlayStation = useCallback(
    (station: RadioStation) => {
      const audio = ensureAudioElement();
      destroyHls();
      setErrorMessage(null);
      setStatus('loading');
      setCurrentStation(station);

      const url = station.streamUrl;
      const looksLikeHls =
        station.isHls || url.toLowerCase().includes('.m3u8');

      audio.pause();
      audio.removeAttribute('src');
      audio.crossOrigin = null; // Algunos servidores Icecast/Shoutcast bloquean CORS con crossOrigin="anonymous"
      audio.volume = isMuted ? 0 : volume;

      const startPlayback = () => {
        audio
          .play()
          .then(() => {
            setStatus('playing');
            setErrorMessage(null);
            reportStationClick(station.id);
            onPlaySuccessRef.current?.(station);
          })
          .catch((err) => {
            if ((err as Error)?.name === 'AbortError') return;
            setStatus('error');
            setErrorMessage(
              'No se pudo iniciar esta emisora. Puede estar temporalmente fuera de servicio.'
            );
          });
      };

      if (looksLikeHls && !audio.canPlayType('application/vnd.apple.mpegurl')) {
        import('hls.js')
          .then(({ default: Hls }) => {
            if (!Hls.isSupported()) {
              audio.src = url;
              audio.load();
              startPlayback();
              return;
            }
            const hls = new Hls({
              enableWorker: true,
              lowLatencyMode: true,
              backBufferLength: 30
            });
            hlsRef.current = hls;
            hls.loadSource(url);
            hls.attachMedia(audio);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              startPlayback();
            });
            hls.on(Hls.Events.ERROR, (_event, data) => {
              if (data.fatal) {
                if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                  hls.startLoad();
                } else {
                  destroyHls();
                  setStatus('error');
                  setErrorMessage('Error al conectar con la emisión en directo (HLS).');
                }
              }
            });
          })
          .catch(() => {
            setStatus('error');
            setErrorMessage('No se pudo cargar el reproductor HLS.');
          });
      } else {
        audio.src = url;
        audio.load();
        startPlayback();
      }
    },
    [destroyHls, ensureAudioElement, isMuted, volume]
  );

  const playStation = useCallback(
    (station: RadioStation, list?: RadioStation[]) => {
      if (list && list.length > 0) {
        setQueue(list);
      }
      if (currentStation?.id === station.id && status === 'playing') {
        stopPlayback();
        return;
      }
      loadAndPlayStation(station);
    },
    [currentStation?.id, loadAndPlayStation, status, stopPlayback]
  );

  const togglePlay = useCallback(() => {
    if (!currentStation) return;
    if (status === 'playing' || status === 'loading') {
      stopPlayback();
    } else {
      loadAndPlayStation(currentStation);
    }
  }, [currentStation, loadAndPlayStation, status, stopPlayback]);

  const playOffset = useCallback(
    (delta: number) => {
      if (!currentStation || queue.length < 2) return;
      const idx = queue.findIndex((s) => s.id === currentStation.id);
      if (idx === -1) return;
      const nextIdx = (idx + delta + queue.length) % queue.length;
      loadAndPlayStation(queue[nextIdx]);
    },
    [currentStation, loadAndPlayStation, queue]
  );

  const playNext = useCallback(() => playOffset(1), [playOffset]);
  const playPrev = useCallback(() => playOffset(-1), [playOffset]);

  const retry = useCallback(() => {
    if (currentStation) {
      loadAndPlayStation(currentStation);
    }
  }, [currentStation, loadAndPlayStation]);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Math.min(1, Math.max(0, nextVolume));
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
    try {
      localStorage.setItem('ondamed_volume', String(clamped));
    } catch {
      // Ignorar
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const nextMuted = !prev;
      if (audioRef.current) {
        audioRef.current.volume = nextMuted ? 0 : volume;
      }
      return nextMuted;
    });
  }, [volume]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (!minutes || minutes <= 0) {
      setSleepEndTime(null);
      setSleepSecondsLeft(null);
      return;
    }
    const end = Date.now() + minutes * 60 * 1000;
    setSleepEndTime(end);
    setSleepSecondsLeft(minutes * 60);
  }, []);

  // Listeners del elemento <audio>
  useEffect(() => {
    const audio = ensureAudioElement();

    const handlePlaying = () => {
      setStatus('playing');
      setErrorMessage(null);
    };
    const handleWaiting = () => {
      setStatus((prev) => (prev === 'paused' || prev === 'idle' ? prev : 'loading'));
    };
    const handlePause = () => {
      setStatus((prev) => (prev === 'error' ? prev : 'paused'));
    };
    const handleError = () => {
      if (!audio.src && !hlsRef.current) return;
      setStatus('error');
      setErrorMessage(
        'No se ha podido reproducir el audio. Prueba a reintentar o elige otra emisora.'
      );
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, [ensureAudioElement]);

  // Limpieza al desmontar
  useEffect(() => {
    return () => {
      destroyHls();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
    };
  }, [destroyHls]);

  // Cuenta regresiva del Sleep Timer
  useEffect(() => {
    if (!sleepEndTime) return;
    const interval = window.setInterval(() => {
      const diffSec = Math.max(0, Math.ceil((sleepEndTime - Date.now()) / 1000));
      setSleepSecondsLeft(diffSec);
      if (diffSec <= 0) {
        window.clearInterval(interval);
        setSleepEndTime(null);
        setSleepSecondsLeft(null);
        stopPlayback();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sleepEndTime, stopPlayback]);

  // Media Session API (pantalla de bloqueo, auriculares, coche)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentStation) return;

    const artwork: MediaImage[] = currentStation.favicon
      ? [{ src: currentStation.favicon, sizes: '192x192', type: 'image/png' }]
      : [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }];

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentStation.name,
      artist: `${currentStation.countryName}${currentStation.state ? ` · ${currentStation.state}` : ''}`,
      album: 'OndaMed · En directo',
      artwork
    });

    navigator.mediaSession.playbackState =
      status === 'playing' ? 'playing' : status === 'paused' ? 'paused' : 'none';

    try {
      navigator.mediaSession.setActionHandler('play', () => loadAndPlayStation(currentStation));
      navigator.mediaSession.setActionHandler('pause', () => stopPlayback());
      navigator.mediaSession.setActionHandler('stop', () => stopPlayback());
      navigator.mediaSession.setActionHandler('previoustrack', queue.length > 1 ? playPrev : null);
      navigator.mediaSession.setActionHandler('nexttrack', queue.length > 1 ? playNext : null);
    } catch {
      // Algunos navegadores no soportan todas las acciones
    }
  }, [currentStation, loadAndPlayStation, playNext, playPrev, queue.length, status, stopPlayback]);

  return {
    currentStation,
    status,
    errorMessage,
    volume,
    isMuted,
    canSkip: queue.length > 1,
    sleepSecondsLeft,
    playStation,
    togglePlay,
    playNext,
    playPrev,
    retry,
    setVolume,
    toggleMute,
    setSleepTimer
  };
}
