import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";
import { useToast } from "../components";

export type RelationshipStatus = "self" | "friends" | "requested" | "incoming" | "none";

type Params = { targetUserId: string };

type RemoveOptions = {
  friendName?: string;
  confirm?: boolean; 
};

export function useFriendship({ targetUserId }: Params) {
  const [status, setStatus] = useState<RelationshipStatus>("none");
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const fetchStatus = useCallback(async () => {
    try {
      const res = await api.get(`/users/${targetUserId}/relationship`);
      setStatus(res.data?.status ?? "none");
    } catch {
      setStatus("none");
    }
  }, [targetUserId]);

  useEffect(() => {
    if (!targetUserId) return;
    fetchStatus();
  }, [targetUserId, fetchStatus]);

  const request = useCallback(async () => {
    setLoading(true);
    try {
      await api.post(`/users/${targetUserId}/friends/request`);
      setStatus("requested");
      toast.showToast("Solicitud enviada", "success");
    } catch (e: any) {
      const s = e?.response?.status;
      if (s === 401) toast.showToast("Inicia sesión para agregar amigos", "error");
      else toast.showToast(e?.response?.data?.message || "No se pudo enviar la solicitud", "error");
    } finally {
      setLoading(false);
    }
  }, [targetUserId, toast]);

  const accept = useCallback(async () => {
    setLoading(true);
    try {
      await api.post(`/users/${targetUserId}/friends/accept`);
      setStatus("friends");
      toast.showToast("Ahora sois amigos", "success");
    } catch {
      toast.showToast("No se pudo aceptar", "error");
    } finally {
      setLoading(false);
    }
  }, [targetUserId, toast]);

  const remove = useCallback(
    async (opts: RemoveOptions = {}) => {
      const { friendName, confirm = true } = opts;

      if (confirm) {
        const ok = await toast.confirm(
          `¿Seguro que quieres eliminar a ${friendName || "este amigo"} de tu lista de amigos?`,
          { okText: "Sí, eliminar", cancelText: "Cancelar" }
        );
        if (!ok) {
          toast.showToast("Operación cancelada", "info");
          return { cancelled: true as const };
        }
      }

      setLoading(true);
      try {
        await api.delete(`/users/${targetUserId}/friends`);
        setStatus("none");
        toast.showToast("Amistad eliminada", "info");
        return { success: true as const };
      } catch {
        toast.showToast("No se pudo eliminar", "error");
        return { success: false as const };
      } finally {
        setLoading(false);
      }
    },
    [targetUserId, toast]
  );

  return {
    status,
    loading,
    request,
    accept,
    remove,       
    refresh: fetchStatus,
    setStatus,    
  };
}
