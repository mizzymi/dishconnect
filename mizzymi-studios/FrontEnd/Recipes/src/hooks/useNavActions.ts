import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Handlers de navegación centralizados.
 */
export function useNavActions() {
  const navigate = useNavigate();

  return {
    goHome: useCallback(() => navigate("/recipes"), [navigate]),
    goLogin: useCallback(() => navigate("/login"), [navigate]),
    goRegister: useCallback(() => navigate("/register"), [navigate]),
    goNewRecipe: useCallback(() => navigate("/recipes/new"), [navigate]),
    goPanel: useCallback(() => navigate("/panel"), [navigate]),
    goChats: useCallback(() => navigate("/chats"), [navigate]),
  };
}
