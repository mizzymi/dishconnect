import React from "react";
import { Box, IconButton, Tooltip } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import LoginIcon from "@mui/icons-material/Login";
import { ChatBubbleRounded, Person2Rounded } from "@mui/icons-material";
import s from "./NavButtons.module.css";
import btn from "@/components/ui/Button.module.css";

type Props = {
  isAuthenticated: boolean;
  variant: "mobile" | "desktop";
  onNewRecipe: () => void;
  onLogin: () => void;
  onRegister?: () => void; 
  onPanel: () => void;
  onChats: () => void;
  onHome?: () => void;
};

const NavButtons: React.FC<Props> = ({
  isAuthenticated,
  variant,
  onNewRecipe,
  onLogin,
  onRegister,
  onPanel,
  onChats,
  onHome,
}) => {
  if (variant === "mobile") {
    return (
      <Box className={s.mobileNavBarContainer}>
        <Tooltip title="Inicio">
          <IconButton color="inherit" aria-label="Inicio" onClick={onHome}>
            <HomeIcon />
          </IconButton>
        </Tooltip>
        {!isAuthenticated ? (
          <>

            <Tooltip title="Iniciar sesión">
              <IconButton color="inherit" aria-label="Iniciar sesión" onClick={onLogin}>
                <LoginIcon />
              </IconButton>
            </Tooltip>
          </>
        ) : (
          <>
            <Tooltip title="Nueva receta">
              <IconButton color="inherit" aria-label="Nueva receta" onClick={onNewRecipe}>
                <AddCircleOutlineIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Mi Panel">
              <IconButton color="inherit" aria-label="Mi Panel" onClick={onPanel}>
                <Person2Rounded />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Box>
    );
  }

  return (
    <div className={s.desktopContainer}>
      {!isAuthenticated ? (
        <div className={s.gridAuth}>
          <button className={`${btn.btn} ${btn.secondary}`} onClick={onLogin}>
            Iniciar Sesión
          </button>
          <button className={`${btn.btn} ${btn.secondary}`} onClick={onRegister}>
            Registrar
          </button>
        </div>
      ) : (
        <>
          <Tooltip title="Nueva receta">
            <IconButton color="inherit" aria-label="Nueva receta" onClick={onNewRecipe}>
              <AddCircleOutlineIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Mis chats">
            <IconButton color="inherit" aria-label="Mis chats" onClick={onChats}>
              <ChatBubbleRounded />
            </IconButton>
          </Tooltip>
          <button className={`${btn.small} ${btn.secondary}`} onClick={onPanel}>
            Mi Panel
          </button>
        </>
      )}
    </div>
  );
};

export default NavButtons;
