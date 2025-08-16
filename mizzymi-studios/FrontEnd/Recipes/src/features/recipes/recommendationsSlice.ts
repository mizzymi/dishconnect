import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import api from '../../api/axios';
import type {
  Recipe,
  NotInterestedPayload,
  FetchRecommendationsResponse,
  SendFeedbackRequest,
  SendFeedbackResponse,
} from '../../types';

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
export const fetchRecommendations = createAsyncThunk<FetchRecommendationsResponse>(
  'recommendations/fetch',
  async () => {
    const { data } = await api.get<FetchRecommendationsResponse>('/recommendations/me/recommendations');
    return data;
  }
);

/**
 * POST /recommendations/me/feedback
 * body: { recipeId, action, ...(rating si action === 'rate') }
 * devolvemos { recipeId, action } para simplificar el reducer
 */
export const sendFeedback = createAsyncThunk<
  SendFeedbackResponse,
  SendFeedbackRequest,
  { rejectValue: any }
>(
  'recommendations/sendFeedback',
  async (payload, { rejectWithValue }) => {
    try {
      const body: any = { recipeId: payload.recipeId, action: payload.action };
      if (payload.action === 'rate') body.rating = payload.rating;
      await api.post('/recommendations/me/feedback', body);
      return { recipeId: payload.recipeId, action: payload.action };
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
    await api.post('/recommendations/me/not-interested', payload);
    return payload;
  }
);

export const removeNotInterested = createAsyncThunk<
  NotInterestedPayload,
  NotInterestedPayload
>(
  'recommendations/notInterested/remove',
  async (payload) => {
    await api.post('/recommendations/me/not-interested/remove', payload);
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
      // Fetch
      .addCase(fetchRecommendations.pending, (state) => {
        state.status = 'loading';
        state.error = undefined;
      })
      .addCase(fetchRecommendations.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchRecommendations.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'No se pudieron cargar las recomendaciones';
      })

      // Feedback: si es "dislike", ocultamos la receta
      .addCase(sendFeedback.fulfilled, (state, action) => {
        const { recipeId, action: fb } = action.payload;
        if (fb === 'dislike') {
          state.items = state.items.filter(r => r._id !== recipeId);
        }
      })

      // Not interested: filtramos según recipe/autor/tag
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
      })

      // removeNotInterested normalmente no altera la lista actual
      .addCase(removeNotInterested.fulfilled, (state) => state);
  },
});

export const { hideRecipe } = recommendationsSlice.actions;
export default recommendationsSlice.reducer;
