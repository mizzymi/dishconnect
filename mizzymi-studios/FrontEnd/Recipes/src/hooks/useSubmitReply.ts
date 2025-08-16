import { useState } from "react";
import api from "../api/axios";
import type { CommentNode } from "../types";
import { useToast } from "../components"; // ajusta la ruta si tu provider está en otro sitio

type Params = {
  recipeId: string;
  parentId: string;
  onReplied: (parentId: string, reply: CommentNode) => void;
  setHighlightId: (id: string | null) => void;
};

export function useSubmitReply({
  recipeId,
  parentId,
  onReplied,
  setHighlightId,
}: Params) {
  const [posting, setPosting] = useState(false);
  const toast = useToast();

  const submitReply = async (text: string) => {
    try {
      setPosting(true);
      const res = await api.post(`/recipes/${recipeId}/comments/${parentId}/replies`, { text });
      onReplied(parentId, res.data);
      setHighlightId(res.data._id);
      setTimeout(() => setHighlightId(null), 1000);
      toast.showToast("Respuesta publicada", "success");
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 403) {
        toast.showToast("Debes iniciar sesión para responder", "error");
      } else {
        console.error("POST reply error:", e?.response?.data || e);
        toast.showToast(e?.response?.data?.message || "Error al responder", "error");
      }
    } finally {
      setPosting(false);
    }
  };

  return { submitReply, posting };
}
