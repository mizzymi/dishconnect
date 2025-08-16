// src/pages/EditRecipe.tsx
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller, useFieldArray } from 'react-hook-form';
import api from '../api/axios';
import { useToast } from '../components/ToastProvider';

type FormValues = {
  title: string;
  description: string;
  difficulty: string;
  tags: string[];
  ingredients: { name: string }[];
  steps: { text: string }[];
  allergens: string[];
};

const difficulties = ['Fácil', 'Media', 'Difícil'];

const ALLERGENS = [
  { id: 'gluten', es: 'Gluten' },
  { id: 'crustaceans', es: 'Crustáceos' },
  { id: 'eggs', es: 'Huevos' },
  { id: 'fish', es: 'Pescado' },
  { id: 'peanuts', es: 'Cacahuetes' },
  { id: 'soybeans', es: 'Soja' },
  { id: 'milk', es: 'Leche' },
  { id: 'nuts', es: 'Frutos secos' },
  { id: 'celery', es: 'Apio' },
  { id: 'mustard', es: 'Mostaza' },
  { id: 'sesame', es: 'Sésamo' },
  { id: 'sulphites', es: 'Sulfitos' },
  { id: 'lupin', es: 'Altramuz' },
  { id: 'molluscs', es: 'Moluscos' },
  { id: 'propolis', es: 'Propóleo' },
  { id: 'corn', es: 'Maíz' },
];

function toCamelCaseFileName(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .split(' ')
    .map((word, idx) =>
      idx === 0
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    )
    .join('');
}

export default function EditRecipe() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'Fácil',
      tags: [],
      ingredients: [],
      steps: [{ text: '' }],
      allergens: [],
    },
  });

  const { fields: stepFields, append: appendStep, remove: removeStep } = useFieldArray({
    control,
    name: 'steps',
  });

  const tags = watch('tags');
  const ingredients = watch('ingredients').map(i => i.name);
  const allergens = watch('allergens');

  // Cargar receta existente
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/recipes/${id}`);
        const r = res.data;
        reset({
          title: r.title,
          description: r.description || '',
          difficulty: r.difficulty || 'Fácil',
          tags: r.tags || [],
          ingredients: (r.ingredients || []).map((name: string) => ({ name })),
          steps: (r.steps || []).map((text: string) => ({ text })),
          allergens: r.allergens || [],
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

  const onSubmit = async (data: FormValues) => {
    const cleanedIngredients = data.ingredients.map(i => i.name.trim()).filter(Boolean);
    const cleanedSteps = data.steps.map(s => s.text.trim()).filter(Boolean);
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('difficulty', data.difficulty);
    formData.append('tags', JSON.stringify(data.tags));
    formData.append('ingredients', JSON.stringify(cleanedIngredients));
    formData.append('steps', JSON.stringify(cleanedSteps));
    formData.append('allergens', JSON.stringify(data.allergens));
    if (imageFile) {
      formData.append('image', imageFile);
    }
    try {
      await api.put(`/recipes/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.showToast('Receta actualizada', 'success');
      navigate(`/recipes/${id}`);
    } catch (e: any) {
      toast.showToast(e?.response?.data?.message || 'No se pudo guardar', 'error');
    }
  };

  if (loading) return <div className="loader" />;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2 mainlist">
      <h2>Editar Receta</h2>

      <h3>Título *</h3>
      <Controller
        name="title"
        control={control}
        rules={{ required: 'Este campo es obligatorio' }}
        render={({ field }) => (
          <>
            <input {...field} placeholder="Título" className="input" />
            {errors.title && <p className="error">{errors.title.message}</p>}
          </>
        )}
      />

      <h3>Descripción *</h3>
      <Controller
        name="description"
        control={control}
        rules={{ required: 'Este campo es obligatorio' }}
        render={({ field }) => (
          <>
            <textarea {...field} rows={3} maxLength={500} placeholder="Descripción" className="input" />
            {errors.description && <p className="error">{errors.description.message}</p>}
          </>
        )}
      />

      <h3>Dificultad *</h3>
      <Controller
        name="difficulty"
        control={control}
        render={({ field }) => (
          <select {...field} className="input">
            {difficulties.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        )}
      />

      <h3>Etiquetas</h3>
      <Controller
        name="tags"
        control={control}
        render={({ field }) => {
          // normaliza para pintar (convierte objetos -> nombre)
          const asStrings = Array.isArray(field.value)
            ? field.value
              .map((t: any) => (typeof t === 'string' ? t : t?.name ?? ''))
              .filter(Boolean)
            : [];

          const handleChange = (raw: string) => {
            // admite comas, punto y coma y saltos de línea
            const parts = raw
              .split(/[,;\n]/)
              .map((s) => s.trim())
              .filter(Boolean);
            // deduplicado case-insensitive preservando el primer casing
            const seen = new Set<string>();
            const deduped = parts.filter((p) => {
              const key = p.toLowerCase();
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
            field.onChange(deduped);
          };

          return (
            <input
              className="input"
              value={asStrings.join(', ')}
              onChange={(e) => handleChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleChange((e.target as HTMLInputElement).value);
                }
              }}
              placeholder="Separadas por comas"
            />
          );
        }}
      />

      <h3>Ingredientes *</h3>
      <Controller
        name="ingredients"
        control={control}
        render={({ field }) => (
          <textarea
            className="input"
            value={field.value.map((i) => i.name).join(', ')}
            onChange={(e) =>
              field.onChange(
                e.target.value.split(',').map((name) => ({ name: name.trim() })).filter((i) => i.name)
              )
            }
            placeholder="Separados por comas"
          />
        )}
      />

      <h3>Alérgenos presentes</h3>
      <Controller
        name="allergens"
        control={control}
        render={({ field }) => (
          <div className="allergen-grid">
            {ALLERGENS.map((a) => (
              <label
                key={a.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  width: 90,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  value={a.id}
                  checked={field.value.includes(a.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      field.onChange([...field.value, a.id]);
                    } else {
                      field.onChange(field.value.filter((val: string) => val !== a.id));
                    }
                  }}
                  style={{ marginBottom: 4 }}
                />
                <img
                  src={`/allergy/${toCamelCaseFileName(a.es)}.png`}
                  alt={a.es}
                  style={{ width: 48, height: 48, objectFit: 'contain' }}
                />
                <span style={{ fontSize: 12, textAlign: 'center' }}>{a.es}</span>
              </label>
            ))}
          </div>
        )}
      />

      <h3>Pasos *</h3>
      {stepFields.map((field, index) => (
        <div key={field.id} className="flex mb-1">
          <Controller
            name={`steps.${index}.text`}
            control={control}
            render={({ field }) => (
              <textarea {...field} placeholder={`Paso ${index + 1}`} className="input" rows={2} />
            )}
          />
          <button type="button" onClick={() => removeStep(index)} className="btn btn-secondary ml-2">
            Eliminar
          </button>
        </div>
      ))}
      <button type="button" onClick={() => appendStep({ text: '' })} className="btn btn-primary mb-2">
        Añadir Paso
      </button>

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
        <button type="submit" className="btn btn-primary">
          Guardar cambios
        </button>
      </div>
    </form>
  );
}
