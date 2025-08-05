import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import type { Recipe } from '../../models/recipe';

interface RecipeState {
  recipes: string[];
  current: Recipe | null;
  loading: boolean;
  error: string | null;
}

const initialState: RecipeState = {
  recipes: [],
  current: null,
  loading: false,
  error: null,
};

export const fetchRecipe = createAsyncThunk(
  'recipes/fetch',
  async (id: string) => {
    const res = await axios.get(`/api/recipes/${id}`);
    return res.data;
  }
);

export const recipeSlice = createSlice({
  name: 'recipes',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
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
