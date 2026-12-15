import { useCallback, useEffect, useState } from 'react';
import type { RadioStation } from '../types/radio';

const FAVORITES_KEY = 'ondamed_favorites_v1';
const RECENTS_KEY = 'ondamed_recents_v1';
const MAX_RECENTS = 12;

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useLibrary() {
  const [favorites, setFavorites] = useState<RadioStation[]>(() =>
    readStorage<RadioStation[]>(FAVORITES_KEY, [])
  );
  const [recents, setRecents] = useState<RadioStation[]>(() =>
    readStorage<RadioStation[]>(RECENTS_KEY, [])
  );

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignorar si storage está lleno
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENTS_KEY, JSON.stringify(recents));
    } catch {
      // Ignorar si storage está lleno
    }
  }, [recents]);

  const isFavorite = useCallback(
    (stationId: string) => favorites.some((st) => st.id === stationId),
    [favorites]
  );

  const toggleFavorite = useCallback((station: RadioStation) => {
    setFavorites((prev) => {
      const exists = prev.some((st) => st.id === station.id);
      if (exists) {
        return prev.filter((st) => st.id !== station.id);
      }
      return [station, ...prev];
    });
  }, []);

  const addRecent = useCallback((station: RadioStation) => {
    setRecents((prev) => {
      const filtered = prev.filter((st) => st.id !== station.id);
      return [station, ...filtered].slice(0, MAX_RECENTS);
    });
  }, []);

  const clearRecents = useCallback(() => {
    setRecents([]);
  }, []);

  return {
    favorites,
    recents,
    isFavorite,
    toggleFavorite,
    addRecent,
    clearRecents
  };
}
