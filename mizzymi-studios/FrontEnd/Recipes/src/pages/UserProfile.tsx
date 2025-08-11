import { useEffect, useState } from 'react';
import { useParams, useNavigate, NavLink } from 'react-router-dom';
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

export default function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [recipes, setRecipes] = useState<RecipeLite[]>([]);
  const [liked, setLiked] = useState<RecipeLite[]>([]);
  const [friends, setFriends] = useState<{ _id: string; username: string }[]>([]);
  const [tab, setTab] = useState<'recipes' | 'likes' | 'friends'>('recipes');
  const [loading, setLoading] = useState(true);
  const [loadingLikes, setLoadingLikes] = useState(true);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const toast = useToast();
  const navigate = useNavigate();
  const backendBaseUrl = 'https://backendrecipes.reimii.com';
  const isObjectId = (v: string) => /^[0-9a-fA-F]{24}$/.test(v);

  useEffect(() => {
    if (!id) return;
    const base = isObjectId(id) ? `/users/${id}` : `/users/${encodeURIComponent(id)}`;
    (async () => {
      try {
        // usuario y sus recetas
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

    // recetas con like
    setLoadingLikes(true);
    api.get(`${base}/likes`)
      .then(res => setLiked(res.data || []))
      .catch(() => setLiked([]))
      .finally(() => setLoadingLikes(false));

    // amigos del usuario
    setLoadingFriends(true);
    api.get(`${base}/friends`)
      .then(res => setFriends(res.data || []))
      .catch(() => setFriends([]))
      .finally(() => setLoadingFriends(false));
  }, [id]);

  if (loading) return <div className="loader" />;

  if (!user) return <p className="text-error">Usuario no encontrado</p>;

  return (
    <div className="p-2">
      <div className="recipe-detail">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 className="text-heading">@{user.username}</h2>
          <FriendButton targetUserId={user._id} />
        </div>
      </div>

      <div className="tag-container">
        <button
          className={`btn ${tab === 'recipes' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('recipes')}
        >
          Recetas
        </button>
        <button
          className={`btn ${tab === 'likes' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('likes')}
        >
          Recetas recomendadas
        </button>
        <button
          className={`btn ${tab === 'friends' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('friends')}
        >
          Amigos
        </button>
        <NavLink to="/" className="btn btn-secondary centertext">Volver al Inicio</NavLink>
      </div>

      {/* TAB: Recetas publicadas */}
      {tab === 'recipes' && (
        <>
          {recipes.length === 0 && <p className="text-body">Este usuario aún no ha publicado recetas.</p>}
          <div className="grid">
            {recipes.map(r => (
              <div
                key={r._id}
                className="p-1 mb-2 flex"
                style={{
                  background: '#fff',
                  borderRadius: '.5rem',
                  boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)'
                }}
              >
                {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                <h3 className="text-subheading">{r.title}</h3>
                <p className="text-body">{r.description}</p>
                <p className="text-small">⭐ {(Number(r.avgRating) || 0).toFixed(2)}</p>
                <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* TAB: Likes */}
      {tab === 'likes' && (
        <>
          {loadingLikes ? (
            <div className="loader" />
          ) : liked.length === 0 ? (
            <p className="text-body">Este usuario aún no ha recomendado ninguna receta.</p>
          ) : (
            <div className="grid">
              {liked.map(r => (
                <div
                  key={r._id}
                  className="p-1 mb-2 flex"
                  style={{
                    background: '#fff',
                    borderRadius: '.5rem',
                    boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)'
                  }}
                >
                  {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                  <h3 className="text-subheading">{r.title}</h3>
                  <p className="text-body">{r.description}</p>
                  <p className="text-small">⭐ {(Number(r.avgRating) || 0).toFixed(2)}</p>
                  <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB: Amigos */}
      {tab === 'friends' && (
        <>
          {loadingFriends ? (
            <div className="loader" />
          ) : friends.length === 0 ? (
            <p className="text-body">Este usuario no tiene amigos.</p>
          ) : (
            <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
              {friends.map(f => (
                <div key={f._id} className="flexlaterl" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="text-body">
                    <span
                      className="link"
                      style={{ cursor: 'pointer', fontWeight: 600 }}
                      onClick={() => navigate(`/u/${f._id}`)}
                    >
                      @{f.username}
                    </span>
                  </div>
                  <button className="btn-friend btn-primary" onClick={() => navigate(`/u/${f._id}`)}>Ver perfil</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
