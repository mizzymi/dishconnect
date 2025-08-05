import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import type { Recipe } from '../../models/recipe';

interface RecipeState {
  recipes: string[];
  current: Recipe | null;
  loading: boolean;
  error: string | null;
  related: Recipe[];
}

const initialState: RecipeState = {
  recipes: [],
  current: null,
  loading: false,
  error: null,
  related: [],
};

export const fetchRecipe = createAsyncThunk(
  'recipes/fetch',
  async (id: string) => {
    const res = await axios.get(`/api/recipes/${id}`);
    return res.data;
  }
);

export const fetchRelatedRecipes = createAsyncThunk(
  'recipes/fetchRelatedRecipes',
  async (tags: string[]) => {
    const query = tags.map(tag => `tags=${encodeURIComponent(tag)}`).join('&');
    const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/recipes?${query}`);
    if (!response.ok) throw new Error('Error al cargar recomendaciones');
    return await response.json();
  }
);

export const recipeSlice = createSlice({
  name: 'recipes',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchRelatedRecipes.fulfilled, (state, action) => {
        state.related = action.payload.filter(
          (recipe: { _id: string | undefined; }) => recipe._id !== state.current?._id
        ); 
      })

      .addCase(fetchRecipe.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRecipe.fulfilled, (state, action) => {
        state.current = action.payload;
        state.loading = false;
      })
      .addCase(fetchRecipe.rejected, (state) => {
        state.loading = false;
        state.error = 'Failed to fetch recipe';
      });
  }
});

export default recipeSlice.reducer;
