import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Una pagina acquisita, già normalizzata (orientamento corretto, dimensioni note). */
export type Page = {
  id: string;
  uri: string;
  width: number;
  height: number;
};

/** Filtro applicato alle pagine sia in anteprima che nel PDF. */
export type ScanFilter = 'color' | 'gray' | 'bw';

type ScanState = {
  pages: Page[];
  filter: ScanFilter;
  setFilter: (f: ScanFilter) => void;
  addPages: (p: Page[]) => void;
  replacePage: (id: string, p: Page) => void;
  removePage: (id: string) => void;
  movePage: (id: string, delta: -1 | 1) => void;
  reset: () => void;
};

const ScanContext = createContext<ScanState | null>(null);

export function ScanProvider({ children }: { children: ReactNode }) {
  const [pages, setPages] = useState<Page[]>([]);
  const [filter, setFilter] = useState<ScanFilter>('color');

  const addPages = useCallback((p: Page[]) => setPages((prev) => [...prev, ...p]), []);
  const replacePage = useCallback(
    (id: string, p: Page) => setPages((prev) => prev.map((x) => (x.id === id ? p : x))),
    [],
  );
  const removePage = useCallback((id: string) => setPages((prev) => prev.filter((x) => x.id !== id)), []);
  const movePage = useCallback((id: string, delta: -1 | 1) => {
    setPages((prev) => {
      const i = prev.findIndex((x) => x.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }, []);
  const reset = useCallback(() => {
    setPages([]);
    setFilter('color');
  }, []);

  const value = useMemo(
    () => ({ pages, filter, setFilter, addPages, replacePage, removePage, movePage, reset }),
    [pages, filter, addPages, replacePage, removePage, movePage, reset],
  );
  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan() {
  const ctx = useContext(ScanContext);
  if (!ctx) throw new Error('useScan deve essere usato dentro <ScanProvider>');
  return ctx;
}
