import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import recommendations from '../features/recipes/recommendationsSlice';
import recipeReducer from '../features/recipes/recipeSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    recipes: recipeReducer,
    recommendations,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
