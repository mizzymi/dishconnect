import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import type { CommentNode } from "../types";
import { useToast } from "../components"; // ajusta la ruta si aplica

export function useComments(recipeId: string) {
  const [tree, setTree] = useState<CommentNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [postingRoot, setPostingRoot] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const toast = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/recipes/${recipeId}/comments`);
      setTree(res.data || []);
    } catch (e) {
      console.error("GET comments error:", (e as any)?.response?.data || e);
      toast.showToast("No se pudieron cargar los comentarios", "error");
    } finally {
      setLoading(false);
    }
  }, [recipeId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const addRoot = async (text: string) => {
    try {
      setPostingRoot(true);
      const res = await api.post(`/recipes/${recipeId}/comments`, { text });
      setTree((prev) => [res.data, ...prev]);
      setHighlightId(res.data._id);
      setTimeout(() => setHighlightId(null), 1000);
      toast.showToast("Comentario publicado", "success");
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 403) {
        toast.showToast("Debes iniciar sesión para comentar", "error");
      } else {
        console.error("POST comment error:", e?.response?.data || e);
        toast.showToast(e?.response?.data?.message || "Error al comentar", "error");
      }
    } finally {
      setPostingRoot(false);
    }
  };

  const onReplied = (parentId: string, reply: CommentNode) => {
    const insert = (nodes: CommentNode[]): CommentNode[] =>
      nodes.map((n) => {
        if (n._id === parentId) {
          const replies = n.replies ? [reply, ...n.replies] : [reply];
          return { ...n, replies };
        }
        return { ...n, replies: n.replies ? insert(n.replies) : [] };
      });
    setTree((prev) => insert(prev));
  };

  const hasToken = !!localStorage.getItem("token");

  return {
    tree,
    loading,
    postingRoot,
    highlightId,
    setHighlightId,
    addRoot,
    onReplied,
    hasToken,
  };
}
