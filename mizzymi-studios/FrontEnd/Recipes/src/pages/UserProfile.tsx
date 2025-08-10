import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';
import FriendButton from '../components/FriendButton';

type PublicUser = { _id: string; username: string; email?: string };
type RecipeLite = { _id: string; title: string; description?: string; imageUrl?: string; avgRating?: number; createdAt?: string };

export default function UserProfile() {
    const { id } = useParams<{ id: string }>();
    const [user, setUser] = useState<PublicUser | null>(null);
    const [recipes, setRecipes] = useState<RecipeLite[]>([]);
    const toast = useToast();
    const navigate = useNavigate();
    const backendBaseUrl = 'https://backendrecipes.reimii.com';
    const isObjectId = (v: string) => /^[0-9a-fA-F]{24}$/.test(v);

    useEffect(() => {
        (async () => {
            try {
                const base = isObjectId(id!)
                    ? `/users/${id}`
                    : `/users/${encodeURIComponent(id!)}`;
                const [u, r] = await Promise.all([
                    api.get(`${base}/public`),
                    api.get(`${base}/recipes`),
                ]);

                setUser(u.data);
                setRecipes(r.data || []);
            } catch (e) {
                toast.showToast('No se pudo cargar el perfil', 'error');
                navigate(-1);
            }
        })();
    }, [id]);

    if (!user) return <div className="loader" />;

    return (
        <div className="p-2">
            <div className="recipe-detail">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <h2 className="text-heading">@{user.username}</h2>
                    <FriendButton targetUserId={user._id} />
                </div>
            </div>

            <h3 className="text-subheading">Recetas de {user.username}</h3>
            <div className="grid">
                {recipes.map(r => (
                    <div key={r._id} className="p-1 mb-2 flex" style={{ background: '#fff', borderRadius: '.5rem', boxShadow: '0 2px 8px rgb(0 0 0 / 0.1)' }}>
                        {r.imageUrl && <img src={`${backendBaseUrl}${r.imageUrl}`} alt={r.title} className="recipe-img" />}
                        <h3 className="text-subheading">{r.title}</h3>
                        <p className="text-body">{r.description}</p>
                        <p className="text-small">⭐ {(Number(r.avgRating) || 0).toFixed(2)}</p>
                        <button className="btn btn-primary" onClick={() => navigate(`/recipes/${r._id}`)}>Ver</button>
                    </div>
                ))}
            </div>
            {recipes.length === 0 && <p className="text-body">Este usuario aún no tiene recetas.</p>}
        </div>
    );
}
