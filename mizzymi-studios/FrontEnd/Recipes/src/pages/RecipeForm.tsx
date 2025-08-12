import { Padding } from '@mui/icons-material';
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
    },
  });

  const [tagInput, setTagInput] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const tags = watch('tags');
  const ingredients = watch('ingredients').map(i => i.name);
  const [ingredientInput, setIngredientInput] = useState('');

  // ----------- INGREDIENTES ------------
  const handleAddIngredient = () => {
    const input = ingredientInput.trim();
    if (!input) return;

    const inputParts = input
      .split(',')
      .map(part => part.trim())
      .filter(part => part.length > 0);

    const existing = ingredients.map(i => i.toLowerCase());

    const newIngredients = inputParts
      .filter(name => !existing.includes(name.toLowerCase()))
      .map(name => ({ name }));

    if (newIngredients.length > 0) {
      const updated = [
        ...ingredients.map(name => ({ name })),
        ...newIngredients,
      ];
      setValue('ingredients', updated);
      setIngredientInput('');
    }
  };

  const handleIngredientInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (value.includes(',')) {
      const parts = value
        .split(',')
        .map(part => part.trim())
        .filter(part => part.length > 0 && !ingredients.includes(part));

      if (parts.length > 0) {
        const updated = [
          ...ingredients.map(name => ({ name })),
          ...parts.map(name => ({ name })),
        ];
        setValue('ingredients', updated);
      }

      setIngredientInput('');
    } else {
      setIngredientInput(value);
    }
  };

  const handleDeleteIngredient = (ingredientToDelete: string) => {
    const updated = ingredients
      .filter(ing => ing !== ingredientToDelete)
      .map(name => ({ name }));

    setValue('ingredients', updated);
  };

  // ---------- TAGS --------------
  const handleAddTag = () => {
    const input = tagInput.trim();
    if (!input) return;

    const inputParts = input
      .split(',')
      .map(part => part.trim())
      .filter(part => part.length > 0);

    const newTags = inputParts.filter(tag => !tags.includes(tag));

    if (newTags.length > 0) {
      setValue('tags', [...tags, ...newTags]);
      setTagInput('');
    }
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (value.includes(',')) {
      const parts = value
        .split(',')
        .map(part => part.trim())
        .filter(part => part.length > 0 && !tags.includes(part));

      if (parts.length > 0) {
        setValue('tags', [...tags, ...parts]);
      }

      setTagInput('');
    } else {
      setTagInput(value);
    }
  };

  const handleDeleteTag = (tagToDelete: string) => {
    setValue('tags', tags.filter(tag => tag !== tagToDelete));
  };

  // ---------- PASOS ----------
  const {
    fields: stepFields,
    append: appendStep,
    remove: removeStep,
  } = useFieldArray({ control, name: 'steps' });

  const onSubmit = async (data: FormValues) => {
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
      const res = await fetch('https://backendrecipes.reimii.com/api/recipes', {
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

      reset();
      setImageFile(null);
    } catch (err) {
      console.error('Error al guardar receta:', err);
    }
  };


  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2 mainlist">
      <h2>Crear Receta</h2>

      <h3>Titulo *</h3>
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
        rules={{ required: 'Este campo es obligatorio' }}
        render={({ field }) => (
          <>
            <select {...field} className="input">
              {difficulties.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
            {errors.difficulty && <p className="error">{errors.difficulty.message}</p>}
          </>
        )}
      />

      <h3>Tags *</h3>
      <input
        type="text"
        value={tagInput}
        onChange={handleTagInputChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleAddTag();
          }
        }}
        placeholder="Añadir etiquetas separadas por enter o comas"
        className="input"
      />
      {/* No es obligatorio, no requiere validación */}
      <div className="tag-container">
        {tags.map((tag, index) => (
          <span key={index} className="tag">
            {tag}
            <button type="button" onClick={() => handleDeleteTag(tag)} className="tag-delete">
              &times;
            </button>
          </span>
        ))}
      </div>

      <h3>Ingredientes *</h3>
      <input
        type="text"
        value={ingredientInput}
        onChange={handleIngredientInputChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleAddIngredient();
          }
        }}
        placeholder="Añadir ingredientes separados por enter o comas"
        className="input"
      />
      {ingredients.length === 0 && <p className="error">Debes añadir al menos un ingrediente</p>}

      <div className="tag-container">
        {ingredients
          .filter(i => i.trim() !== '')
          .map((ingredient, index) => (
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

      <h3>Pasos *</h3>
      {stepFields.map((field, index) => (
        <div key={field.id} className="flex mb-1">
          <Controller
            name={`steps.${index}.text`}
            control={control}
            rules={{ required: 'Este campo es obligatorio' }}
            render={({ field }) => (
              <>
                <textarea {...field} placeholder={`Paso ${index + 1}`} className="input" rows={2} />
                {errors.steps?.[index]?.text && (
                  <p className="error">{errors.steps[index]?.text?.message}</p>
                )}
              </>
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

      <div className='flex p-1'>
        <h3>Imagen *</h3>
        <br />
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            if (e.target.files?.[0]) {
              setImageFile(e.target.files[0]);
            }
          }}
        />
      </div>
      <p className='p-1'>Por favor después de mandar su receta espere hasta que se vacie el formulario. Gracias</p>
      <button
        type="submit"
        className="btn btn-primary mt-3"
        disabled={
          !!errors.title ||
          !!errors.description ||
          !!errors.difficulty ||
          stepFields.some((_, idx) => !!errors.steps?.[idx]) ||
          ingredients.length === 0
        }
      >
        Enviar Receta
      </button>
    </form>
  );
};