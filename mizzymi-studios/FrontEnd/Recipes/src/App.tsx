import { Routes, Route, Navigate } from 'react-router-dom';
import { RecipeForm } from './pages/RecipeForm';
import { RecipeDetail } from './pages/RecipeDetail';
import { RecipeList } from './pages/RecipeList';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<RecipeList />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/recipes/:id" element={<RecipeDetail />} />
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
