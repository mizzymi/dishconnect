// src/pages/EditRecipe.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';

type RecipeForm = {
  title: string;
  description: string;
  ingredients: string;   // <- string en edición (separado por comas)
  steps: string;         // <- string en edición (un paso por línea)
  difficulty: string;
  tags: string;          // <- string en edición (separado por comas)
};

export default function EditRecipe() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<RecipeForm | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  // Cargar receta
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/recipes/${id}`);
        const r = res.data;
        setForm({
          title: r.title,
          description: r.description || '',
          ingredients: (r.ingredients || []).join(', '),            // ← a string
          steps: (r.steps || []).join('\n'),                        // ← a string
          difficulty: r.difficulty || 'easy',
          tags: (r.tags || [])
            .map((t: any) => (typeof t === 'string' ? t : t.name))
            .join(', '),                                            // ← a string
        });
      } catch (e: any) {
        const st = e?.response?.status;
        if (st === 403) toast.showToast('No puedes editar esta receta', 'error');
        else toast.showToast('No se pudo cargar la receta', 'error');
        navigate(-1);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const onChange = (key: keyof RecipeForm, value: any) =>
    setForm(prev => (prev ? { ...prev, [key]: value } : prev));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    try {
      setSaving(true);
      // Convertimos a arrays LIMPIOS solo al enviar
      const ingredientsArr = form.ingredients
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      const stepsArr = form.steps
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);

      const tagsArr = form.tags
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);

      // multipart por si hay nueva imagen
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('ingredients', JSON.stringify(ingredientsArr));
      fd.append('steps', JSON.stringify(stepsArr));
      fd.append('difficulty', form.difficulty);
      fd.append('tags', JSON.stringify(tagsArr));
      if (imageFile) fd.append('image', imageFile);

      await api.put(`/recipes/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.showToast('Receta actualizada', 'success');
      navigate(`/recipes/${id}`);
    } catch (e: any) {
      const msg = e?.response?.data?.message || 'No se pudo guardar';
      toast.showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <div className="loader" />;

  return (
    <form onSubmit={submit} className="p-2 recipe-detail mainlist">
      <h2 className="text-heading">Editar receta</h2>

      <input
        className="input"
        value={form.title}
        onChange={(e) => onChange('title', e.target.value)}
        placeholder="Título"
        required
      />

      <textarea
        className="input"
        value={form.description}
        onChange={(e) => onChange('description', e.target.value)}
        placeholder="Descripción"
        rows={3}
      />

      <label className="text-subheading">Ingredientes (separados por comas)</label>
      <textarea
        rows={4}
        className="input"
        value={form.ingredients}                 // ← string editable (permite coma final)
        onChange={(e) => onChange('ingredients', e.target.value)}
        placeholder="Ej: pasta, queso, tomate, albahaca"
      />

      <label className="text-subheading">Pasos (un paso por línea)</label>
      <textarea
        className="input"
        value={form.steps}                       // ← string editable
        onChange={(e) => onChange('steps', e.target.value)}
        placeholder={'Ej:\nHervir pasta\nCortar tomate\nMezclar todo'}
        rows={6}
      />

      <label className="text-subheading">Dificultad</label>
      <select
        className="input"
        value={form.difficulty}
        onChange={(e) => onChange('difficulty', e.target.value)}
      >
        <option value="easy">Fácil</option>
        <option value="medium">Media</option>
        <option value="hard">Difícil</option>
      </select>

      <label className="text-subheading">Etiquetas (separadas por comas)</label>
      <input
        className="input"
        value={form.tags}                         // ← string editable (permite coma final)
        onChange={(e) => onChange('tags', e.target.value)}
        placeholder="pasta, vegetariano, postre…"
      />

      <label className="text-subheading">Imagen (opcional)</label>
      <input
        type="file"
        accept="image/*"
        className="input"
        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
      />

      <div className="tag-container" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
