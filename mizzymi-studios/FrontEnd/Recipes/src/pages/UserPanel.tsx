import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ToastProvider';
import { useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';

type Profile = { _id: string; username: string; email: string };
type RecipeLite = { _id: string; title: string; description?: string; imageUrl?: string; avgRating?: number; createdAt?: string };

export default function UserPanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myRecipes, setMyRecipes] = useState<RecipeLite[]>([]);
  const [saved, setSaved] = useState<RecipeLite[]>([]);
  const [tab, setTab] = useState<'saved' | 'mine' | 'friends'>('mine');
  const [loading, setLoading] = useState(true); // NUEVO: estado de carga
  const toast = useToast();
  const navigate = useNavigate();
  const backendBaseUrl = 'https://backendrecipes.reimii.com';

  // Amigos y solicitudes
  const [friends, setFriends] = useState<{ _id: string; username: string }[]>([]);
  const [incoming, setIncoming] = useState<{ from: { _id: string; username: string }, createdAt: string }[]>([]);

  const loadFriends = async () => {
    try {
      const [f, inc] = await Promise.all([
        api.get('/users/me/friends'),
        api.get('/users/me/friend-requests'),
      ]);
      setFriends(f.data || []);
      setIncoming(inc.data || []);
    } catch {
      toast.showToast('No se pudo cargar tus amigos', 'error');
    }
  };

  const load = async () => {
    setLoading(true); // inicia carga
    try {
      const [p, m, s] = await Promise.all([
        api.get('/users/me'),
        api.get('/users/me/recipes'),
        api.get('/users/me/saved'),
      ]);
      setProfile(p.data);
      setMyRecipes(m.data || []);
      setSaved(s.data || []);
      await loadFriends();
    } catch (e: any) {
      if (e?.response?.status === 401) navigate('/login');
      else toast.showToast('No se pudo cargar tu panel', 'error');
    } finally {
      setLoading(false); // termina carga
    }
  };

  useEffect(() => {
    load();
  }, []);

  const removeSaved = async (id: string) => {
    try {
      await api.delete(`/users/me/saved/${id}`);
      setSaved(prev => prev.filter(r => r._id !== id));
      toast.showToast('Quitada de guardadas', 'info');
    } catch {
      toast.showToast('No se pudo quitar', 'error');
    }
  };

  // Acciones de amistad
  const acceptReq = async (userId: string) => {
    try {
      await api.post(`/users/${userId}/friends/accept`);
      toast.showToast('Solicitud aceptada', 'success');
      await loadFriends();
    } catch {
      toast.showToast('No se pudo aceptar', 'error');
    }
  };

  const rejectReq = async (userId: string) => {
    try {
      await api.post(`/users/${userId}/friends/reject`);
      toast.showToast('Solicitud rechazada', 'info');
      setIncoming(prev => prev.filter(i => i.from._id !== userId));
    } catch {
      toast.showToast('No se pudo rechazar', 'error');
    }
  };

  const removeFriend = async (userId: string, friendName?: string) => {
    const ok = await toast.confirm(
      `¿Seguro que quieres eliminar a ${friendName || 'este amigo'} de tu lista de amigos?`,
      { okText: 'Sí, eliminar', cancelText: 'Cancelar' }
    );
    if (!ok) {
      toast.showToast('Operación cancelada', 'info');
      return;
    }

    try {
      await api.delete(`/users/${userId}/friends`);
      toast.showToast('Amigo eliminado', 'info');
      setFriends(prev => prev.filter(f => f._id !== userId));
    } catch {
      toast.showToast('No se pudo eliminar', 'error');
    }
  };

  const dispatch = useDispatch();

  const handleLogout = async () => {
    const ok = await toast.confirm('¿Seguro que quieres cerrar sesión?', {
      okText: 'Sí, cerrar sesión',
      cancelText: 'Cancelar',
    });
    if (!ok) return;
    dispatch(logout());
    navigate('/login');
    toast.showToast('Sesión cerrada', 'info');
  };

  const goProfile = () => {
  if (!profile) return;
  navigate(`/u/${profile._id}`);
};

  if (loading) {
    // Loader mientras carga
    return (
      <div className="p-2 flexcenter" style={{ minHeight: '60vh' }}>
        <div className="loader" /> {/* Usa tu clase CSS loader o un spinner */}
      </div>
    );
  }
  return (
    <div className="p-2 mainlist">
      <h2 className="text-heading">Mi panel</h2>
      {profile && <p className="text-body mb-1">Sesión: <b>{profile.username}</b> ({profile.email})</p>}

      <div className="tag-container">
        <button className={`btn-small ${tab === 'mine' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('mine')}>Mis recetas</button>
        <button className={`btn-small ${tab === 'saved' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('saved')}>Guardadas</button>
        <button className={`btn-small ${tab === 'friends' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('friends')}>Amigos</button>
        <button
          className="btn-small btn-secondary"
          onClick={goProfile }
        >
          Ver perfil público
        </button>
        <button
          className="btn-small btn-secondary"
          onClick={handleLogout}
        >
          Cerrar Sesión
        </button>
      </div>

      {/* MIS RECETAS */}
      {tab === 'mine' && (
        <>
          {myRecipes.length === 0 && <p className="text-body">Todavía no has publicado recetas.</p>}
          <div className="grid profile">
            {myRecipes.map(r => (
              <div key={r._id} className="p-1 mb-2 flex" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
                {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                <p className="text-body">Valoración: {Number(r.avgRating || 0).toFixed(2)} / 5</p>
                <div className="flexlaterl">
                  <button className="btn btn-secondary" onClick={() => navigate(`/recipes/${r._id}/edit`)}>Editar</button>
                  <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* GUARDADAS */}
      {tab === 'saved' && (
        <>
          {saved.length === 0 && <p className="text-body">No tienes recetas guardadas.</p>}
          <div className="grid profile">
            {saved.map(r => (
              <div key={r._id} className="p-1 mb-2 flex" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
                {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                <div className="flexlaterl">
                  <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
                  <button className="btn btn-secondary" onClick={() => removeSaved(r._id)}>Quitar</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* AMIGOS */}
      {tab === 'friends' && (
        <div className="grid" style={{ gridTemplateColumns: '1fr' }}>
          {/* Solicitudes entrantes */}
          <div className="p-1 mb-2" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
            <h3 className="text-subheading">Solicitudes</h3>
            {incoming.length === 0 && <p className="text-body">No tienes solicitudes pendientes.</p>}
            {incoming.map(i => (
              <div key={i.from._id} className="flexlaterl" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="text-body">
                  <span
                    className="link"
                    style={{ cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => navigate(`/u/${i.from._id}`)}
                  >
                    @{i.from.username}
                  </span>
                  <span className="text-small" style={{ marginLeft: 8 }}>
                    {new Date(i.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex">
                  <button className="btn btn-primary" onClick={() => acceptReq(i.from._id)}>Aceptar</button>
                  <button className="btn btn-secondary" onClick={() => rejectReq(i.from._id)}>Rechazar</button>
                </div>
              </div>
            ))}
          </div>

          {/* Mis amigos */}
          <div className="p-1 mb-2" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
            <h3 className="text-subheading">Mis amigos</h3>
            {friends.length === 0 && <p className="text-body">Aún no tienes amigos.</p>}
            {friends.map(f => (
              <div key={f._id} className="flexlaterl panas" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="text-body">
                  <span
                    className="link"
                    style={{ cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => navigate(`/u/${f._id}`)}
                  >
                    @{f.username}
                  </span>
                </div>
                <button className="btn-friend btn-primary" onClick={async () => {
                  const { data: conv } = await api.post(`/chats/with/${f._id}`);
                  navigate(`/chat/${conv._id}`);
                }}>
                  Chatear
                </button>
                <div className="flex">
                  <button className="btn btn-secondary" onClick={() => removeFriend(f._id, f.username)}>Eliminar</button>
                  <button className="btn btn-primary" onClick={() => navigate(`/u/${f._id}`)}>Ver perfil</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
