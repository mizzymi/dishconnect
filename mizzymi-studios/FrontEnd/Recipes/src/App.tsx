import { Routes, Route, Navigate } from 'react-router-dom';
import { RecipeForm } from './pages/RecipeForm';
import { RecipeDetail } from './pages/RecipeDetail';
import { RecipeList } from './pages/RecipeList';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import UserPanel from './pages/UserPanel';
import EditRecipe from './pages/EditRecipe';
import UserProfile from './pages/UserProfile';
import ChatRoom from './pages/ChatRoom';
import ChatList from './pages/ChatList';
import { initPush } from './push/initPush';
import { useEffect } from 'react';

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
