import { useState } from 'react';
import { useForm, Controller, useFieldArray } from 'react-hook-form';

type FormValues = {
  title: string;
  description: string;
  difficulty: string;
  tags: string[];
  ingredients: { name: string }[];
  steps: { text: string }[];
};

const difficulties = ['Fácil', 'Media', 'Difícil'];

export const RecipeForm = () => {
  const { control, handleSubmit, setValue, watch, reset } = useForm<FormValues>({
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'Fácil',
      tags: [],
      ingredients: [{ name: '' }],
      steps: [{ text: '' }],
    },
  });

  const [tagInput, setTagInput] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const tags = watch('tags');

  const [ingredientInput, setIngredientInput] = useState('');
  const ingredients = watch('ingredients').map(i => i.name);

  const handleAddIngredient = () => {
    const trimmedInput = ingredientInput.trim();
    if (trimmedInput && !ingredients.includes(trimmedInput)) {
      setValue('ingredients', [...ingredients, trimmedInput].map(name => ({ name })));
      setIngredientInput('');
    }
  };

  const handleDeleteIngredient = (ingredientToDelete: string) => {
    setValue(
      'ingredients',
      ingredients.filter((ing) => ing !== ingredientToDelete).map(name => ({ name }))
    );
  };

  const {
    fields: stepFields,
    append: appendStep,
    remove: removeStep,
  } = useFieldArray({ control, name: 'steps' });

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag)) {
      setValue('tags', [...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleDeleteTag = (tagToDelete: string) => {
    setValue(
      'tags',
      tags.filter((tag) => tag !== tagToDelete)
    );
  };

  const onSubmit = async (data: FormValues) => {
    // Limpiar ingredientes vacíos antes de enviar
    const cleanedIngredients = data.ingredients
      .map(i => i.name.trim())
      .filter(name => name !== '');

    const cleanedSteps = data.steps
      .map(s => s.text.trim())
      .filter(text => text !== '');

    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('difficulty', data.difficulty);
    formData.append('ingredients', JSON.stringify(cleanedIngredients));
    formData.append('steps', JSON.stringify(cleanedSteps));
    formData.append('tags', JSON.stringify(data.tags));
    if (imageFile) {
      formData.append('image', imageFile);
    }

    try {
      const res = await fetch('/api/recipes', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Error: ${errorText}`);
      }

      reset(); // limpia el formulario
      setImageFile(null);
    } catch (err) {
      console.error('Error al guardar receta:', err);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      <h2>Crear Receta</h2>
      <div className="flex">
        <Controller
          name="title"
          control={control}
          rules={{ required: 'Título requerido' }}
          render={({ field }) => (
            <input {...field} placeholder="Título" className="input" />
          )}
        />

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <textarea {...field} rows={3} maxLength={500} placeholder="Descripción" className="input" />
          )}
        />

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

        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddTag();
            }
          }}
          placeholder="Añadir etiquetas separadas por un enter"
          className="input"
        />

        <div className="tag-container">
          {tags.map((tag, index) => (
            <span key={index} className="tag">
              {tag}
              <button
                type="button"
                onClick={() => handleDeleteTag(tag)}
                className="tag-delete"
              >
                &times;
              </button>
            </span>
          ))}
        </div>

        <label>Ingredientes</label>
        <input
          type="text"
          value={ingredientInput}
          onChange={(e) => setIngredientInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddIngredient();
            }
          }}
          placeholder="Añadir ingredientes separados por Enter"
          className="input"
        />
        <div className="tag-container">
          {ingredients.filter(i => i.trim() !== '').map((ingredient, index) => (
            <span key={index} className="tag">
              {ingredient}
              <button
                type="button"
                onClick={() => handleDeleteIngredient(ingredient)}
                className="tag-delete"
              >
                &times;
              </button>
            </span>
          ))}
        </div>

        <h3>Pasos</h3>
        {stepFields.map((field, index) => (
          <div key={field.id} className="flex mb-1">
            <Controller
              name={`steps.${index}.text`}
              control={control}
              render={({ field }) => (
                <textarea {...field} placeholder={`Paso ${index + 1}`} className="input" rows={2} />
              )}
            />
            <button
              type="button"
              onClick={() => removeStep(index)}
              className="btn btn-secondary ml-2"
            >
              Eliminar
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => appendStep({ text: '' })}
          className="btn btn-primary mb-2"
        >
          Añadir Paso
        </button>

        <div>
          <label>Imagen:</label>
          <input type="file" accept="image/*" onChange={(e) => {
            if (e.target.files?.[0]) {
              setImageFile(e.target.files[0]);
            }
          }} />
        </div>
      </div>
      <button type="submit" className="btn btn-primary mt-3">
        Enviar Receta
      </button>
    </form>
  );
};
