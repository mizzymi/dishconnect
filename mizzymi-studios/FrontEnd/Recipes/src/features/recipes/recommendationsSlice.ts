import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import api from '../../api/axios'; 
import type { Recipe, FeedbackAction, NotInterestedPayload } from '../../models/recipe';

// --- helpers locales ---
const toTagText = (t: unknown): string => {
  if (typeof t === 'string') return t;
  if (t && typeof t === 'object') {
    const anyTag = t as { name?: unknown; label?: unknown; title?: unknown; value?: unknown };
    return String(anyTag.name ?? anyTag.label ?? anyTag.title ?? anyTag.value ?? '');
  }
  return '';
};

// --- state ---
type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

interface RecommendationsState {
  items: Recipe[];
  status: Status;
  error?: string;
}

const initialState: RecommendationsState = {
  items: [],
  status: 'idle',
};

// --- thunks ---
export const fetchRecommendations = createAsyncThunk<Recipe[]>(
  'recommendations/fetch',
  async () => {
    const { data } = await api.get<Recipe[]>('recommendations/me/recommendations');
    return data;
  }
);

export const sendFeedback = createAsyncThunk(
  'recommendations/sendFeedback',
  async (
    { recipeId, action }: { recipeId: string; action: FeedbackAction },
    { rejectWithValue }
  ) => {
    try {
      if (action === 'view') {
        // Ajusta el payload/endpoint a lo que tu backend espere para registrar una vista
        await api.post(`/recommendations/me/feedback/${recipeId}`, { view: true });
        return { ok: true };
      }

      const body =
        action === 'like'
          ? { like: true, dislike: false }
          : action === 'dislike'
          ? { like: false, dislike: true }
          : { like: false, dislike: false };

      const { data } = await api.post(`/recommendations/me/feedback/${recipeId}`, body);
      return data;
    } catch (e: any) {
      return rejectWithValue(e?.response?.data || 'Error enviando feedback');
    }
  }
);
export const addNotInterested = createAsyncThunk<
  NotInterestedPayload,
  NotInterestedPayload
>(
  'recommendations/notInterested/add',
  async (payload) => {
    await api.post('recommendations/me/not-interested', payload);
    return payload;
  }
);

export const removeNotInterested = createAsyncThunk<
  NotInterestedPayload,
  NotInterestedPayload
>(
  'recommendations/notInterested/remove',
  async (payload) => {
    await api.post('recommendations/me/not-interested/remove', payload);
    return payload;
  }
);

// --- slice ---
const recommendationsSlice = createSlice({
  name: 'recommendations',
  initialState,
  reducers: {
    hideRecipe(state, action: PayloadAction<string>) {
      state.items = state.items.filter(r => r._id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRecommendations.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(sendFeedback.fulfilled, (state, action) => {
        const { recipeId, action: fb } = action.payload;
        if (fb === 'dislike') {
          state.items = state.items.filter(r => r._id !== recipeId);
        }
      })
      .addCase(addNotInterested.fulfilled, (state, { payload }) => {
        const { recipeId, authorId, tag } = payload;

        if (recipeId) {
          state.items = state.items.filter(r => r._id !== recipeId);
        }
        if (authorId) {
          state.items = state.items.filter(r => {
            const a = typeof r.author === 'object' ? r.author?._id : r.author;
            return String(a ?? '') !== String(authorId);
          });
        }
        if (tag) {
          const tagLc = tag.toLowerCase();
          state.items = state.items.filter(r =>
            !((r.tags ?? []).some(t => toTagText(t).toLowerCase() === tagLc))
          );
        }
      });
  },
});

export const { hideRecipe } = recommendationsSlice.actions;
export default recommendationsSlice.reducer;
