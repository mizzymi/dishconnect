import React from "react";
import MobileNavBar from "./MobileNavBar";
import DesktopNavBar from "./DesktopNavBar";
import { useAuthToken, useNavActions, useNavbar } from "../../hooks";

const NavBar: React.FC = () => {
  const { isAuthenticated } = useAuthToken("token");
  const { isMobile } = useNavbar();
  const { goHome, goLogin, goRegister, goNewRecipe, goPanel, goChats } = useNavActions();

  if (isMobile) {
    return (
      <MobileNavBar
        isAuthenticated={isAuthenticated}
        onHome={goHome}
        onLogin={goLogin}
        onRegister={goRegister}
        onNewRecipe={goNewRecipe}
        onPanel={goPanel}
        onChats={goChats}
      />
    );
    }

  return (
    <DesktopNavBar
      isAuthenticated={isAuthenticated}
      onHome={goHome}
      onLogin={goLogin}
      onRegister={goRegister}
      onNewRecipe={goNewRecipe}
      onPanel={goPanel}
      onChats={goChats}
    />
  );
};

export default NavBar;
