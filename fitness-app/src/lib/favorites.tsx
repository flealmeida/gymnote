import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext, useCallback, useContext, useEffect, useState,
} from "react";

const STORAGE_KEY = "favorites";

interface FavoritesValue {
  ids: string[];
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (!json) return;
        const stored: string[] = JSON.parse(json); // um throw aqui cai no .catch
        if (!Array.isArray(stored)) return;
        // junta o que estava guardado com toggles feitos antes do load terminar
        setIds((prev) => Array.from(new Set([...stored, ...prev])));
      })
      .catch(() => {
        // leitura falhou: assumir sem favoritos, nunca crashar
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return; // nunca gravar por cima do storage antes de o ler
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => {
      // escrita falhou: estado em memória mantém-se nesta sessão
    });
  }, [ids, loaded]);

  const toggle = useCallback((id: string) => {
    setIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const isFavorite = useCallback((id: string) => ids.includes(id), [ids]);

  return (
    <FavoritesContext.Provider value={{ ids, isFavorite, toggle }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites deve ser usado dentro de FavoritesProvider");
  }
  return ctx;
}
