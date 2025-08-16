import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';
import FriendButton from '../components/FriendButton';

type PublicUser = { _id: string; username: string; email?: string };
type RecipeLite = {
  _id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  avgRating?: number;
  createdAt?: string;
};
type UserLite = { _id: string; username: string };

export default function UserProfile() {
  // ---------- HOOKS ARRIBA ----------
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [recipes, setRecipes] = useState<RecipeLite[]>([]);
  const [liked, setLiked] = useState<RecipeLite[]>([]);
  const [friends, setFriends] = useState<{ _id: string; username: string }[]>([]);
  const [myFriends, setMyFriends] = useState<UserLite[]>([]);
  const [tab, setTab] = useState<'recipes' | 'likes' | 'friends'>('recipes');

  // cargas
  const [loading, setLoading] = useState(true);
  const [loadingLikes, setLoadingLikes] = useState(true);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [loadingMyFriends, setLoadingMyFriends] = useState(true);

  // compartir
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [sharingBusy, setSharingBusy] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const toast = useToast();
  const navigate = useNavigate();

  // ---------- HELPERS ----------
  const backendBaseUrl = 'https://backendrecipes.reimii.com';
  const isObjectId = (v: string) => /^[0-9a-fA-F]{24}$/.test(v);

  // ---------- EFFECTS ----------
  useEffect(() => {
    if (!id) return;
    const base = isObjectId(id) ? `/users/${id}` : `/users/${encodeURIComponent(id)}`;

    (async () => {
      try {
        const [u, r] = await Promise.all([
          api.get(`${base}/public`),
          api.get(`${base}/recipes`),
        ]);
        setUser(u.data);
        setRecipes(r.data || []);
      } catch {
        toast.showToast('No se pudo cargar el perfil', 'error');
        navigate(-1);
      } finally {
        setLoading(false);
      }
    })();

    setLoadingLikes(true);
    api.get(`${base}/likes`)
      .then(res => setLiked(res.data || []))
      .catch(() => setLiked([]))
      .finally(() => setLoadingLikes(false));

    setLoadingFriends(true);
    api.get(`${base}/friends`)
      .then(res => setFriends(res.data || []))
      .catch(() => setFriends([]))
      .finally(() => setLoadingFriends(false));

    setLoadingMyFriends(true);
    api.get('/users/me/friends')
      .then(res => setMyFriends(res.data || []))
      .catch(() => setMyFriends([]))
      .finally(() => setLoadingMyFriends(false));
  }, [id]);

  // ---------- GUARDS ----------
  if (loading) return <div className="loader" />;
  if (!user) return <p className="text-error">Usuario no encontrado</p>;

  // ---------- COMPONENTES PUROS ----------
  const Badge = ({ value, loading }: { value: number; loading?: boolean }) => (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        minWidth: 28, height: 24, padding: '0 8px', marginLeft: 8,
        borderRadius: 999, fontSize: 12, fontWeight: 700,
        background: '#ffc897ff', color: '#372b1fff', boxShadow: '0 1px 4px rgba(0,0,0,.08)'
      }}
      aria-label={loading ? 'Cargando…' : String(value)}
    >
      {loading ? '…' : value}
    </span>
  );

  const getInitials = (name: string) =>
    name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();

  const hashGradient = (s: string) => {
    let h = 0; for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
    const hue = Math.abs(h) % 360;
    return `linear-gradient(135deg, hsl(${hue} 85% 72%), hsl(${(hue + 40) % 360} 85% 62%))`;
  };

  const Avatar = ({ id, username, size = 72, ring = true }: { id: string; username: string; size?: number; ring?: boolean }) => (
    <div
      style={{
        width: size, height: size, borderRadius: '50%',
        background: hashGradient(id || username),
        display: 'grid', placeItems: 'center', color: 'white', fontWeight: 800, fontSize: 16,
        border: ring ? '3px solid #ff6a00' : '0',
        boxShadow: '0 2px 8px rgba(0,0,0,.18)', overflow: 'hidden'
      }}
      aria-label={username}
    >
      <span>{getInitials(username)}</span>
    </div>
  );

  // ---------- ACCIONES ----------
  const copyProfileLink = async () => {
    const url = `${window.location.origin}/u/${user._id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.showToast('Enlace copiado al portapapeles', 'success');
      setShowShareMenu(false);
    } catch {
      toast.showToast('No se pudo copiar el enlace', 'error');
    }
  };

  const sendShareToFriend = async (friendId: string) => {
    if (sharingBusy) return;
    setSharingBusy(true);
    setSendingId(friendId);
    try {
      const { data: conv } = await api.post(`/chats/with/${friendId}`);
      const convId = String(conv?._id || '');
      const url = `${window.location.origin}/u/${user._id}`;
      const text = `@${user.username} — ${url}`;
      const meta = { share: { type: 'profile', userId: user._id, username: user.username } };
      await api.post(`/chats/${convId}/messages`, { text, meta });
      toast.showToast('Perfil enviado ✅', 'success');
      navigate(`/chat/${convId}`);
    } catch {
      toast.showToast('No se pudo compartir el perfil', 'error');
    } finally {
      setSharingBusy(false);
      setSendingId(null);
      setShowShareMenu(false);
    }
  };

  // ordenar amigos (sin hooks extra)
  const shareFriends = myFriends.slice().sort((a, b) => a.username.localeCompare(b.username));

  // ---------- RENDER ----------
  return (
    <div className="p-2 mainlist" style={{ position: 'relative' }}>
      <div className='sticky'>
        <div className="recipe-detail">
          <div className='p-1' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <h2 className="text-heading">@{user.username}</h2>

            <div className="grid" style={{ gap: 8, alignItems: 'center' }}>
              <FriendButton targetUserId={user._id} />

              <button
                className="btn-friend btn-secondary"
                onClick={() => setShowShareMenu(v => !v)}
              >
                Compartir perfil
              </button>

              {/* Popover compartir (header + amigos debajo) */}
              {showShareMenu && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: '0',
                    marginTop: 4,
                    background: '#fff',
                    border: '1px solid #ccc',
                    borderRadius: 8,
                    padding: 10,
                    boxShadow: '0 2px 10px rgba(0,0,0,.15)',
                    zIndex: 20,
                    width: '100%',
                    height: '999rem',
                    maxHeight: '60vh',
                    overflow: 'auto',
                  }}
                >
                  {/* Cerrar */}
                  <button
                    onClick={() => setShowShareMenu(false)}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      background: 'transparent',
                      border: 'none',
                      fontSize: 18,
                      cursor: 'pointer',
                      color: '#666',
                    }}
                    aria-label="Cerrar"
                  >
                    ✕
                  </button>

                  {/* Header como la captura */}
                  <div className="flexlaterl3" style={{ gap: 5, alignItems: 'center', justifyContent: 'center' }}>
                    <h2 className="text-heading" style={{ margin: 0 }}>@{user.username}</h2>
                    <button className="btn-small btn-secondary" onClick={copyProfileLink}>
                      Copiar enlace
                    </button>
                  </div>

                  {/* Amigos debajo (sin pasos) */}
                  <div style={{ marginTop: 12 }}>
                    {loadingMyFriends ? (
                      <div className="loader" />
                    ) : shareFriends.length === 0 ? (
                      <p className="text-body">No hay amigos.</p>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                          gap: 10,
                        }}
                      >
                        {shareFriends.map((f) => (
                          <div
                            key={f._id}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 6,
                              background: '#fff',
                              border: '1px solid #eee',
                              borderRadius: 10,
                              padding: 8,
                            }}
                          >
                            <div
                              style={{ background: 'transparent', border: 0, cursor: 'default' }}
                              title={`@${f.username}`}
                            >
                              <Avatar id={f._id} username={f.username} size={66} />
                            </div>
                            <div
                              className="link"
                              style={{
                                fontWeight: 600,
                                maxWidth: 100,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                cursor: 'default',
                              }}
                              title={`@${f.username}`}
                            >
                              @{f.username}
                            </div>
                            <button
                              className="btn-small btn-primary"
                              onClick={() => sendShareToFriend(f._id)}
                              disabled={sharingBusy && sendingId === f._id}
                            >
                              {sharingBusy && sendingId === f._id ? 'Enviando…' : 'Enviar'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contadores */}
          <div className='grid3 topborder'>
            <div className='flex' style={{ alignItems: 'center' }}>
              <h3>Publicaciones</h3>
              <Badge value={recipes.length} />
            </div>
            <div className='flex' style={{ alignItems: 'center' }}>
              <h3>Recomendadas</h3>
              <Badge value={liked.length} loading={loadingLikes} />
            </div>
            <div className='flex' style={{ alignItems: 'center' }}>
              <h3>Amigos</h3>
              <Badge value={friends.length} loading={loadingFriends} />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tag-container">
          <button className={`btn-small ${tab === 'recipes' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('recipes')}>Publicaciones</button>
          <button className={`btn-small ${tab === 'likes' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('likes')}>Recomendadas</button>
          <button className={`btn-small ${tab === 'friends' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('friends')}>Amigos</button>
        </div>
      </div>

      {/* Publicaciones */}
      {tab === 'recipes' && (
        <>
          {recipes.length === 0 && <p className="text-body">Este usuario aún no ha publicado recetas.</p>}
          <div className="grid profile">
            {recipes.map(r => (
              <div key={r._id} className="p-1 mb-2 flex" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
                {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                <p className="text-small">⭐ {(Number(r.avgRating) || 0).toFixed(2)}</p>
                <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Recomendadas */}
      {tab === 'likes' && (
        <>
          {loadingLikes ? (
            <div className="loader" />
          ) : liked.length === 0 ? (
            <p className="text-body">Este usuario aún no ha recomendado ninguna receta.</p>
          ) : (
            <div className="grid profile">
              {liked.map(r => (
                <div key={r._id} className="p-1 mb-2 flex" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
                  {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                  <p className="text-small">⭐ {(Number(r.avgRating) || 0).toFixed(2)}</p>
                  <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Amigos estilo Instagram */}
      {tab === 'friends' && (
        <>
          {loadingFriends ? (
            <div className="loader" />
          ) : friends.length === 0 ? (
            <p className="text-body">Este usuario no tiene amigos.</p>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: 16,
                padding: '8px 0'
              }}
            >
              {friends.map(f => (
                <div
                  key={f._id}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 8,
                    background: '#fff', borderRadius: 12, padding: 12, boxShadow: '0 1px 6px rgba(0,0,0,.06)'
                  }}
                >
                  <button
                    onClick={() => navigate(`/u/${f._id}`)}
                    title={`@${f.username}`}
                    style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer' }}
                  >
                    <Avatar id={f._id} username={f.username} />
                  </button>
                  <div
                    className="link"
                    onClick={() => navigate(`/u/${f._id}`)}
                    style={{ cursor: 'pointer', fontWeight: 600, maxWidth: 96, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                    title={`@${f.username}`}
                  >
                    @{f.username}
                  </div>
                  <button
                    className="btn-small btn-primary"
                    onClick={async () => {
                      try {
                        const { data: conv } = await api.post(`/chats/with/${f._id}`);
                        navigate(`/chat/${conv._id}`);
                      } catch {
                        toast.showToast('No se pudo abrir el chat', 'error');
                      }
                    }}
                    title="Enviar mensaje"
                  >
                    Mensaje
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
