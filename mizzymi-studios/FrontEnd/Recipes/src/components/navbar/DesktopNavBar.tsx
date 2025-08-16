import React from "react";
import { AppBar, Toolbar } from "@mui/material";
import BrandTitle from "./BrandTitle";
import NavButtons from "./NavButtons";
import { NotificationBell } from "../notifications";
import s from "./DesktopNavBar.module.css";

type Props = {
  isAuthenticated: boolean;
  onHome: () => void;
  onLogin: () => void;
  onRegister: () => void;
  onNewRecipe: () => void;
  onPanel: () => void;
  onChats: () => void;
};

const DesktopNavBar: React.FC<Props> = ({
  isAuthenticated,
  onHome,
  onLogin,
  onRegister,
  onNewRecipe,
  onPanel,
  onChats,
}) => {
  return (
    <AppBar position="static" className={s.appBar}>
      <Toolbar disableGutters className={s.toolbar}>
        <BrandTitle onClick={onHome} />

        <NavButtons
          isAuthenticated={isAuthenticated}
          variant="desktop"
          onHome={onHome}
          onLogin={onLogin}
          onRegister={onRegister}
          onNewRecipe={onNewRecipe}
          onPanel={onPanel}
          onChats={onChats}
        />

        {isAuthenticated && (
          <div className={s.rightExtra}>
            <NotificationBell />
          </div>
        )}
      </Toolbar>
    </AppBar>
  );
};

export default DesktopNavBar;
