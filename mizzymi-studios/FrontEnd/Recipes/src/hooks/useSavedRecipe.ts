import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useToast } from "../components";

type ActionState = "saving" | "unsaving" | null;

export function useSavedRecipe(recipeId: string) {
  const [saved, setSaved] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<ActionState>(null);
  const toast = useToast();

  // Cargar si está guardada
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await api.get("/users/me/saved");
        if (!mounted) return;
        const isSaved = Array.isArray(data) && data.some((r: any) => r?._id === recipeId);
        setSaved(!!isSaved);
      } catch (e) {
      }
    })();
    return () => {
      mounted = false;
    };
  }, [recipeId]);

  const toggle = useCallback(async () => {
    if (loading) return;
    setLoading(true);

    const willSave = !saved;
    setAction(willSave ? "saving" : "unsaving");

    try {
      if (willSave) {
        await api.post(`/users/me/saved/${recipeId}`);
        await api.post(`/recommendations/me/feedback`, { recipeId, action: "save" });
        setSaved(true);
        toast.showToast("Receta guardada para más tarde", "success");
      } else {
        await api.delete(`/users/me/saved/${recipeId}`);
        await api.post(`/recommendations/me/feedback`, { recipeId, action: "unsave" });
        setSaved(false);
        toast.showToast("Quitada de recetas guardadas", "info");
      }
    } catch (e: any) {
      const st = e?.response?.status;
      if (st === 401 || st === 403) toast.showToast("Inicia sesión para guardar", "error");
      else toast.showToast("No se pudo actualizar", "error");
    } finally {
      setLoading(false);
      setAction(null);
    }
  }, [loading, saved, recipeId, toast]);

  const label = useMemo(() => {
    if (loading) {
      return action === "unsaving" ? "Quitando…" : "Guardando receta…";
    }
    return saved ? "✓ Receta Guardada" : "＋ Guardar Receta";
  }, [loading, action, saved]);

  const ariaLabel = useMemo(() => {
    if (loading) return "Actualizando recetas guardadas";
    return saved ? "Quitar de recetas guardadas" : "Guardar receta";
  }, [loading, saved]);

  return {
    saved,
    loading,
    label,
    ariaLabel,
    toggle,
  };
}
