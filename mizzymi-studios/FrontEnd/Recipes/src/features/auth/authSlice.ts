import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';

interface AuthState {
  user: any;
  token: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  loading: false,
  error: null,
};

// Helper para decodificar JWT y obtener el payload
const decodeJwt = (token: string): any => {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(b64))));
  } catch {
    return null;
  }
};

export const login = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await fetch('https://backendrecipes.reimii.com/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      const data = await res.json();
      if (!res.ok) return rejectWithValue(data.message);

      // Guarda token en LS
      localStorage.setItem('token', data.token);

      // Intenta guardar UserId desde lo que devuelva el backend
      const userId =
        data?.user?._id ??
        data?.user?.id ??
        data?.userId ??
        data?.id ??
        null;

      if (userId) {
        localStorage.setItem('UserId', String(userId));
      } else {
        // Fallback: leerlo del token
        const payload = decodeJwt(data.token);
        const fromToken = String(payload?.id ?? payload?.userId ?? payload?.sub ?? '').trim();
        if (fromToken) {
          localStorage.setItem('UserId', fromToken);
        }
      }

      return data;
    } catch (err) {
      return rejectWithValue('Error de red');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      localStorage.removeItem('token');
      localStorage.removeItem('UserId');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.token = action.payload.token;

        // Guarda token en LS
        localStorage.setItem('token', action.payload.token);

        // Guarda UserId robustamente
        const userId =
          action.payload?.user?._id ??
          action.payload?.user?.id ??
          action.payload?.userId ??
          action.payload?.id ??
          null;

        if (userId) {
          localStorage.setItem('UserId', String(userId));
        } else {
          // Fallback: desde token
          const payload = decodeJwt(action.payload.token);
          const fromToken = String(payload?.id ?? payload?.userId ?? payload?.sub ?? '').trim();
          if (fromToken) {
            localStorage.setItem('UserId', fromToken);
          }
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
