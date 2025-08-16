import { Routes, Route, Navigate } from 'react-router-dom';
import UserPanel from './pages/UserPanel';
import UserProfile from './pages/UserProfile';
import { initPush } from './push/initPush';
import { useEffect } from 'react';
import { ProtectedRoute } from './components';
import { ChatList, ChatRoom, EditRecipe, Login, RecipeDetail, RecipeForm, RecipeList, Register } from './pages';

const App = () => {
  useEffect(() => { initPush(); }, []);
  return (
    <Routes>
      <Route path="/" element={<RecipeList />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/recipes/:id" element={<RecipeDetail />} />
      <Route path="/u/:id" element={<UserProfile />} />
      <Route path="/chats" element={
        <ProtectedRoute>
          <ChatList />
        </ProtectedRoute>} />
      <Route path="/chat/:convId" element={
        <ProtectedRoute>
          <ChatRoom />
        </ProtectedRoute>} />
      <Route
        path="/panel"
        element={
          <ProtectedRoute>
            <UserPanel />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recipes/:id/edit"
        element={
          <ProtectedRoute>
            <EditRecipe />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recipes/new"
        element={
          <ProtectedRoute>
            <RecipeForm />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
