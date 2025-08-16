import React from "react";
import { AppBar, Toolbar, Box, IconButton, Tooltip } from "@mui/material";
import { ChatBubbleRounded } from "@mui/icons-material";
import BrandTitle from "./BrandTitle";
import NavButtons from "./NavButtons";
import { NotificationBell } from "../notifications";
import s from "./MobileNavBar.module.css";

type Props = {
  isAuthenticated: boolean;
  onHome: () => void;
  onLogin: () => void;
  onRegister: () => void;
  onNewRecipe: () => void;
  onPanel: () => void;
  onChats: () => void;
};

const MobileNavBar: React.FC<Props> = ({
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
        <Box className={s.topRow}>
          <Box className={s.leftGroup}>
            <NotificationBell />
          </Box>

          <BrandTitle onClick={onHome} mobile />

          <Tooltip title="Mis chats">
            <IconButton color="inherit" aria-label="Mis chats" onClick={onChats}>
              <ChatBubbleRounded />
            </IconButton>
          </Tooltip>
        </Box>

        <Box className={s.navBarmovile}>
          <Box className={s.bottomInner}>
            <NavButtons
              isAuthenticated={isAuthenticated}
              variant="mobile"
              onHome={onHome}
              onLogin={onLogin}
              onRegister={onRegister}
              onNewRecipe={onNewRecipe}
              onPanel={onPanel}
              onChats={onChats}
            />
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default MobileNavBar;
