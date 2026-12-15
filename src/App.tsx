import { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Download,
  Heart,
  History,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  WifiOff,
  X
} from 'lucide-react';
import { FEATURED_STATIONS, GENRE_OPTIONS } from './data/featuredStations';
import { fetchStations } from './services/radioBrowser';
import { useLibrary } from './hooks/useLibrary';
import { useRadioPlayer } from './hooks/useRadioPlayer';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { StationRow } from './components/StationRow';
import { StationArtwork } from './components/StationArtwork';
import { MiniPlayer } from './components/MiniPlayer';
import { ExpandedPlayer } from './components/ExpandedPlayer';
import { InstallSheet } from './components/InstallSheet';
import type { NavTab, RadioStation } from './types/radio';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('explore');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false);
  const [showInstallSheet, setShowInstallSheet] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const library = useLibrary();
  const install = useInstallPrompt();

  const player = useRadioPlayer({
    onPlaySuccess: (station) => {
      library.addRecent(station);
    }
  });

  // Escuchar conectividad online/offline
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Debounce de búsqueda
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 320);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeGenreTag = useMemo(() => {
    return GENRE_OPTIONS.find((g) => g.id === selectedGenre)?.queryTag ?? '';
  }, [selectedGenre]);

  // Cargar emisoras desde Radio Browser API
  useEffect(() => {
    if (activeTab === 'favorites') return;

    const controller = new AbortController();
    setIsLoadingList(true);
    setListError(null);

    const country = activeTab === 'explore' ? 'ALL' : activeTab;

    fetchStations({
      country,
      query: debouncedQuery,
      tag: activeGenreTag,
      limit: 40,
      signal: controller.signal
    })
      .then((results) => {
        setStations(results);
        setIsLoadingList(false);
      })
      .catch((err) => {
        if ((err as Error)?.name === 'AbortError') return;
        setListError('No se pudo cargar el catálogo en directo.');
        setIsLoadingList(false);
      });

    return () => controller.abort();
  }, [activeTab, debouncedQuery, activeGenreTag, reloadNonce]);

  const featuredForTab = useMemo(() => {
    if (activeTab === 'IT') return FEATURED_STATIONS.filter((s) => s.countryCode === 'IT');
    if (activeTab === 'ES') return FEATURED_STATIONS.filter((s) => s.countryCode === 'ES');
    // Intercalar IT y ES en Explorar
    const it = FEATURED_STATIONS.filter((s) => s.countryCode === 'IT');
    const es = FEATURED_STATIONS.filter((s) => s.countryCode === 'ES');
    const mixed: RadioStation[] = [];
    const max = Math.max(it.length, es.length);
    for (let i = 0; i < max; i += 1) {
      if (it[i]) mixed.push(it[i]);
      if (es[i]) mixed.push(es[i]);
    }
    return mixed;
  }, [activeTab]);

  const hasActiveFilter = Boolean(debouncedQuery || activeGenreTag);

  const handleInstallAction = async () => {
    if (install.canNativeInstall) {
      const accepted = await install.promptInstall();
      if (accepted) setShowInstallSheet(false);
    } else {
      setShowInstallSheet(true);
    }
  };

  const tabHeading =
    activeTab === 'explore'
      ? 'Explorar Italia y España'
      : activeTab === 'IT'
        ? 'Emisoras de Italia'
        : activeTab === 'ES'
          ? 'Emisoras de España'
          : 'Tus emisoras favoritas';

  return (
    <div className={`app-shell ${player.currentStation ? 'has-mini-player' : ''}`}>
      <header className="top-bar">
        <div className="top-bar__brand">
          <div className="brand-mark" aria-hidden="true">
            <Radio size={18} />
          </div>
          <div>
            <h1 className="brand-title">OndaMed</h1>
            <p className="brand-sub">Radio Italia 🇮🇹 · España 🇪🇸</p>
          </div>
        </div>

        <div className="top-bar__actions">
          {!isOnline && (
            <span className="offline-pill" title="Sin conexión a internet">
              <WifiOff size={14} /> Sin red
            </span>
          )}
          {!install.isInstalled && (
            <button
              type="button"
              className="install-pill"
              onClick={handleInstallAction}
              aria-label="Instalar aplicación"
            >
              <Download size={14} />
              <span>Instalar</span>
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        {activeTab !== 'favorites' && (
          <section className="search-section" aria-label="Buscar emisoras">
            <div className="search-input-wrap">
              <Search size={18} className="search-input-wrap__icon" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  activeTab === 'IT'
                    ? 'Buscar radio en Italia (ej. RAI, Deejay, RDS)...'
                    : activeTab === 'ES'
                      ? 'Buscar radio en España (ej. SER, LOS40, RNE)...'
                      : 'Buscar por nombre (ej. RTL, SER, Rock, Jazz)...'
                }
                aria-label="Buscar emisora"
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchInput('')}
                  aria-label="Borrar búsqueda"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            <div className="genre-chips" role="tablist" aria-label="Filtrar por género">
              {GENRE_OPTIONS.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  role="tab"
                  aria-selected={selectedGenre === genre.id}
                  className={`genre-chip ${selectedGenre === genre.id ? 'is-active' : ''}`}
                  onClick={() => setSelectedGenre(genre.id)}
                >
                  {genre.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'favorites' ? (
          <section className="section-block">
            <div className="section-header">
              <h2>
                <Heart size={18} /> {tabHeading}
              </h2>
              <span className="section-count">{library.favorites.length}</span>
            </div>

            {library.favorites.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state__icon">
                  <Heart size={28} />
                </div>
                <h3>Aún no tienes favoritos</h3>
                <p>
                  Pulsa el icono de corazón en cualquier emisora de Italia o España para guardarla
                  aquí y acceder al instante.
                </p>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setActiveTab('explore')}
                >
                  Explorar emisoras
                </button>
              </div>
            ) : (
              <div className="station-list">
                {library.favorites.map((station) => (
                  <StationRow
                    key={station.id}
                    station={station}
                    isCurrent={player.currentStation?.id === station.id}
                    playerStatus={player.status}
                    isFavorite={true}
                    onPlay={() => player.playStation(station, library.favorites)}
                    onToggleFavorite={() => library.toggleFavorite(station)}
                  />
                ))}
              </div>
            )}

            {library.recents.length > 0 && (
              <div className="section-block section-block--spaced">
                <div className="section-header">
                  <h2>
                    <History size={18} /> Escuchadas recientemente
                  </h2>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={library.clearRecents}
                  >
                    Limpiar
                  </button>
                </div>
                <div className="station-list">
                  {library.recents.map((station) => (
                    <StationRow
                      key={station.id}
                      station={station}
                      isCurrent={player.currentStation?.id === station.id}
                      playerStatus={player.status}
                      isFavorite={library.isFavorite(station.id)}
                      onPlay={() => player.playStation(station, library.recents)}
                      onToggleFavorite={() => library.toggleFavorite(station)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        ) : (
          <>
            {!hasActiveFilter && (
              <section className="section-block">
                <div className="section-header">
                  <h2>
                    <Sparkles size={17} /> Destacadas{' '}
                    {activeTab === 'IT' ? 'en Italia' : activeTab === 'ES' ? 'en España' : ''}
                  </h2>
                </div>

                <div className="featured-carousel">
                  {featuredForTab.map((station) => {
                    const isCurrent = player.currentStation?.id === station.id;
                    const isPlaying = isCurrent && player.status === 'playing';
                    return (
                      <button
                        key={station.id}
                        type="button"
                        className={`featured-card ${isCurrent ? 'is-active' : ''}`}
                        onClick={() => player.playStation(station, featuredForTab)}
                      >
                        <StationArtwork
                          station={station}
                          size="md"
                          isPlaying={isPlaying}
                        />
                        <span className="featured-card__flag" aria-hidden="true">
                          {station.countryCode === 'IT' ? '🇮🇹' : '🇪🇸'}
                        </span>
                        <span className="featured-card__name">{station.name}</span>
                        <span className="featured-card__meta">
                          {station.tags[0] || station.countryName}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {activeTab === 'explore' && !hasActiveFilter && library.recents.length > 0 && (
              <section className="section-block">
                <div className="section-header">
                  <h2>
                    <History size={17} /> Seguir escuchando
                  </h2>
                </div>
                <div className="recents-strip">
                  {library.recents.slice(0, 6).map((station) => {
                    const isCurrent = player.currentStation?.id === station.id;
                    return (
                      <button
                        key={station.id}
                        type="button"
                        className={`recent-pill ${isCurrent ? 'is-active' : ''}`}
                        onClick={() => player.playStation(station, library.recents)}
                      >
                        <StationArtwork
                          station={station}
                          size="sm"
                          isPlaying={isCurrent && player.status === 'playing'}
                        />
                        <span className="recent-pill__name">{station.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section className="section-block">
              <div className="section-header">
                <h2>
                  {hasActiveFilter ? 'Resultados en directo' : tabHeading}
                </h2>
                <button
                  type="button"
                  className="icon-btn icon-btn--sm"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  aria-label="Actualizar lista"
                  title="Actualizar"
                >
                  <RefreshCw size={16} className={isLoadingList ? 'spin' : ''} />
                </button>
              </div>

              {isLoadingList ? (
                <div className="skeleton-list" aria-busy="true">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="skeleton-row" />
                  ))}
                </div>
              ) : listError ? (
                <div className="empty-state">
                  <p>{listError}</p>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setReloadNonce((n) => n + 1)}
                  >
                    Reintentar
                  </button>
                </div>
              ) : stations.length === 0 ? (
                <div className="empty-state">
                  <h3>No encontramos emisoras</h3>
                  <p>Prueba con otro término de búsqueda o cambia el filtro de género.</p>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setSearchInput('');
                      setSelectedGenre('all');
                    }}
                  >
                    Quitar filtros
                  </button>
                </div>
              ) : (
                <div className="station-list">
                  {stations.map((station) => (
                    <StationRow
                      key={station.id}
                      station={station}
                      isCurrent={player.currentStation?.id === station.id}
                      playerStatus={player.status}
                      isFavorite={library.isFavorite(station.id)}
                      onPlay={() => player.playStation(station, stations)}
                      onToggleFavorite={() => library.toggleFavorite(station)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {player.currentStation && (
        <MiniPlayer
          station={player.currentStation}
          status={player.status}
          isFavorite={library.isFavorite(player.currentStation.id)}
          onExpand={() => setIsPlayerExpanded(true)}
          onTogglePlay={player.togglePlay}
          onToggleFavorite={() => library.toggleFavorite(player.currentStation!)}
        />
      )}

      <nav className="bottom-nav" aria-label="Navegación principal">
        <button
          type="button"
          className={`bottom-nav__item ${activeTab === 'explore' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('explore')}
        >
          <Compass size={21} />
          <span>Explorar</span>
        </button>

        <button
          type="button"
          className={`bottom-nav__item ${activeTab === 'IT' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('IT')}
        >
          <span className="nav-flag" aria-hidden="true">🇮🇹</span>
          <span>Italia</span>
        </button>

        <button
          type="button"
          className={`bottom-nav__item ${activeTab === 'ES' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('ES')}
        >
          <span className="nav-flag" aria-hidden="true">🇪🇸</span>
          <span>España</span>
        </button>

        <button
          type="button"
          className={`bottom-nav__item ${activeTab === 'favorites' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('favorites')}
        >
          <div className="nav-icon-badge">
            <Heart size={21} />
            {library.favorites.length > 0 && (
              <span className="nav-badge">{library.favorites.length}</span>
            )}
          </div>
          <span>Favoritos</span>
        </button>
      </nav>

      {isPlayerExpanded && player.currentStation && (
        <ExpandedPlayer
          station={player.currentStation}
          status={player.status}
          errorMessage={player.errorMessage}
          volume={player.volume}
          isMuted={player.isMuted}
          isFavorite={library.isFavorite(player.currentStation.id)}
          canSkip={player.canSkip}
          sleepSecondsLeft={player.sleepSecondsLeft}
          onClose={() => setIsPlayerExpanded(false)}
          onTogglePlay={player.togglePlay}
          onNext={player.playNext}
          onPrev={player.playPrev}
          onRetry={player.retry}
          onVolumeChange={player.setVolume}
          onToggleMute={player.toggleMute}
          onToggleFavorite={() => library.toggleFavorite(player.currentStation!)}
          onSetSleepTimer={player.setSleepTimer}
        />
      )}

      {showInstallSheet && (
        <InstallSheet
          isIos={install.isIos}
          canNativeInstall={install.canNativeInstall}
          onInstallClick={handleInstallAction}
          onClose={() => setShowInstallSheet(false)}
        />
      )}
    </div>
  );
}
