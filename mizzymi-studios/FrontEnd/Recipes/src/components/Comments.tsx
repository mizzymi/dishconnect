import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useToast } from './ToastProvider';

type UserLite = { username?: string };
export type CommentNode = {
  _id: string;
  user: UserLite | string;
  text: string;
  createdAt?: string;
  replies?: CommentNode[];
};

function Username({ user }: { user: UserLite | string }) {
  if (typeof user === 'string') return <>{user}</>;
  return <>{user?.username || 'Usuario'}</>;
}

function ReplyForm({
  onSubmit, autoFocus, placeholder = 'Escribe una respuesta…', disabled = false,
}: { onSubmit: (text: string) => void; autoFocus?: boolean; placeholder?: string; disabled?: boolean; }) {
  const [text, setText] = useState('');
  const submit = () => {
    const val = text.trim();
    if (!val) return;
    onSubmit(val);
    setText('');
  };
  return (
    <form className="reply-form" onSubmit={(e) => { e.preventDefault(); if (!disabled) submit(); }}>
      <textarea
        className="input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        rows={2}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!disabled) submit();
          }
        }}
        disabled={disabled}
        aria-label={placeholder}
      />
      <button type="submit" className="btn btn-primary" disabled={disabled}>
        {disabled ? 'Enviando…' : 'Responder'}
      </button>
    </form>
  );
}

function CommentItem({
  node, recipeId, onReplied, highlightId, setHighlightId,
}: {
  node: CommentNode;
  recipeId: string;
  onReplied: (parentId: string, reply: CommentNode) => void;
  highlightId?: string | null;
  setHighlightId: (id: string | null) => void;
}) {
  const [openReply, setOpenReply] = useState(false);
  const [posting, setPosting] = useState(false);
  const toast = useToast();

  const submitReply = async (text: string) => {
    try {
      setPosting(true);
      const res = await api.post(`/recipes/${recipeId}/comments/${node._id}/replies`, { text });
      onReplied(node._id, res.data);
      setOpenReply(false);
      setHighlightId(res.data._id);
      setTimeout(() => setHighlightId(null), 1000);
      toast.showToast('Respuesta publicada', 'success');
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 403) {
        toast.showToast('Debes iniciar sesión para responder', 'error');
      } else {
        console.error('POST reply error:', e?.response?.data || e);
        toast.showToast(e?.response?.data?.message || 'Error al responder', 'error');
      }
    } finally {
      setPosting(false);
    }
  };

  const isNew = highlightId === node._id;

  return (
    <div className="comment-item">
      <div className={`comment-card${isNew ? ' is-new' : ''}`}>
        <div className="comment-header">
          <span className="comment-username"><Username user={node.user} /></span>
          <span className="comment-meta">{node.createdAt ? new Date(node.createdAt).toLocaleString() : ''}</span>
        </div>
        <div className="comment-text">{node.text}</div>
        <div className="comment-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setOpenReply((v) => !v)}>
            {openReply ? 'Cancelar' : 'Responder'}
          </button>
        </div>
        {openReply && <ReplyForm onSubmit={submitReply} autoFocus disabled={posting} />}
      </div>

      {node.replies && node.replies.length > 0 && (
        <div className="reply-children">
          {node.replies.map((r) => (
            <CommentItem
              key={r._id}
              node={r}
              recipeId={recipeId}
              onReplied={onReplied}
              highlightId={highlightId}
              setHighlightId={setHighlightId}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Comments({ recipeId }: { recipeId: string }) {
  const [tree, setTree] = useState<CommentNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [postingRoot, setPostingRoot] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const toast = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/recipes/${recipeId}/comments`);
      setTree(res.data || []);
    } catch (e) {
      console.error('GET comments error:', (e as any)?.response?.data || e);
      toast.showToast('No se pudieron cargar los comentarios', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [recipeId]);

  const addRoot = async (text: string) => {
    try {
      setPostingRoot(true);
      const res = await api.post(`/recipes/${recipeId}/comments`, { text });
      setTree((prev) => [res.data, ...prev]);
      setHighlightId(res.data._id);
      setTimeout(() => setHighlightId(null), 1000);
      toast.showToast('Comentario publicado', 'success');
    } catch (e: any) {
      const status = e?.response?.status;
      if (status === 401 || status === 403) {
        toast.showToast('Debes iniciar sesión para comentar', 'error');
      } else {
        console.error('POST comment error:', e?.response?.data || e);
        toast.showToast(e?.response?.data?.message || 'Error al comentar', 'error');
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

  const hasToken = !!localStorage.getItem('token');

  return (
    <div className="comments">
      <ReplyForm
        onSubmit={addRoot}
        placeholder={hasToken ? 'Escribe un comentario…' : 'Inicia sesión para comentar'}
        disabled={!hasToken || postingRoot}
      />
      {loading && <div className="comment-meta" style={{ marginTop: 8 }}>Cargando comentarios…</div>}
      <div style={{ marginTop: '0.75rem' }}>
        {tree.length === 0 && !loading && <small className="comment-meta">No hay comentarios aún.</small>}
        {tree.map((c) => (
          <CommentItem
            key={c._id}
            node={c}
            recipeId={recipeId}
            onReplied={onReplied}
            highlightId={highlightId}
            setHighlightId={setHighlightId}
          />
        ))}
      </div>
    </div>
  );
}
