import { useEffect, useState, useCallback, useMemo } from "react";
import api from "../api/axios";
import { useToast } from "../components";

type UseRatingEditorOptions = {
  initialAvg?: number;
  initialMine?: number | null;
  onUpdate?: (stats: { avgRating: number; ratingsCount: number; mineRating?: number }) => void;
  /** px para desactivar hover (por defecto 599 como en tu código) */
  hoverOffMaxWidth?: number;
};

export function useRatingEditor(recipeId: string, opts: UseRatingEditorOptions = {}) {
  const {
    initialAvg = 0,
    initialMine = null,
    onUpdate,
    hoverOffMaxWidth = 599,
  } = opts;

  const toast = useToast();

  const [avg, setAvg] = useState<number>(initialAvg);
  const [count, setCount] = useState<number>(0);
  const [mine, setMine] = useState<number | null>(initialMine);
  const [hover, setHover] = useState<number | null>(null);
  const [hoverEnabled, setHoverEnabled] = useState<boolean>(true);

  // Desactivar hover en pantallas pequeñas
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(`(max-width: ${hoverOffMaxWidth}px)`);
    const update = () => setHoverEnabled(!mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, [hoverOffMaxWidth]);

  // Sync al cambiar props/receta
  useEffect(() => {
    setAvg(initialAvg || 0);
    setMine(initialMine ?? null);
  }, [recipeId, initialAvg, initialMine]);

  // Cargar stats
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get(`/recipes/${recipeId}/ratings`);
        if (!mounted) return;
        setAvg(res.data?.avgRating || 0);
        setCount(res.data?.ratingsCount || 0);
        const mineFromApi = res.data?.mine ?? res.data?.mineRating ?? res.data?.userRating;
        if (mineFromApi !== undefined) setMine(mineFromApi);
      } catch {
        // silencioso
      }
    })();
    return () => { mounted = false; };
  }, [recipeId]);

  const handleRate = useCallback(
    async (value: number) => {
      if (mine === value) {
        toast.showToast(`Esta receta ya estaba valorada con ${value}★ por ti`, "info");
        return;
      }
      const prevMine = mine;
      setMine(value); // optimista
      try {
        const res = await api.post(`/recipes/${recipeId}/rate`, { value });
        setAvg(res.data.avgRating);
        setCount(res.data.ratingsCount);
        if (res.data.mineRating !== undefined) setMine(res.data.mineRating);
        onUpdate?.(res.data);
        toast.showToast(`Has valorado con ${value}★`, "success");
      } catch (e: any) {
        setMine(prevMine ?? null);
        const status = e?.response?.status;
        if (status === 401 || status === 403) toast.showToast("Inicia sesión para valorar", "error");
        else toast.showToast(e?.response?.data?.message || "Error al valorar", "error");
      }
    },
    [mine, recipeId, onUpdate, toast]
  );

  const onStarEnter = useCallback((v: number) => {
    if (hoverEnabled) setHover(v);
  }, [hoverEnabled]);

  const onStarLeave = useCallback(() => {
    if (hoverEnabled) setHover(null);
  }, [hoverEnabled]);

  const activeThreshold = useMemo(() => (hoverEnabled ? hover : null) ?? mine ?? 0, [hoverEnabled, hover, mine]);

  const titleText = useMemo(() => {
    if (hoverEnabled && hover) return `Valorar con ${hover}★`;
    if (mine) return `Has valorado con ${mine}★`;
    return "Valorar";
  }, [hoverEnabled, hover, mine]);

  return {
    // state
    avg,
    count,
    mine,
    hoverEnabled,
    activeThreshold,
    titleText,
    // actions
    onStarEnter,
    onStarLeave,
    onRate: handleRate,
  };
}
