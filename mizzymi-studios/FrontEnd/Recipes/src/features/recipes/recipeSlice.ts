import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Recipe } from '../../models/recipe';
import axios from '../../api/axios';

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
    const res = await axios.get(`/recipes/${id}`);
    return res.data;
  }
);

export const fetchRelatedRecipes = createAsyncThunk(
  'recipes/fetchRelatedRecipes',
  async (tags: string[]) => {
    const query = tags.map(tag => `tags=${encodeURIComponent(tag)}`).join('&');
    const res = await axios.get(`/recipes?${query}`);
    const data = res.data;
    // Normalizamos: si viene { items, total } usamos items, si ya es array lo usamos tal cual
    return Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
  }
);

export const recipeSlice = createSlice({
  name: 'recipes',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchRelatedRecipes.fulfilled, (state, action) => {
        const arr = Array.isArray(action.payload) ? action.payload : [];
        state.related = arr.filter(
          recipe => recipe._id !== state.current?._id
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
      .addCase(fetchRecipe.rejected, state => {
        state.loading = false;
        state.error = 'Failed to fetch recipe';
      });
  }
});

export default recipeSlice.reducer;
