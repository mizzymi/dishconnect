import { useMediaQuery, useTheme } from "@mui/material";

/**
 * Encapsula lógica responsive de MUI: ¿estamos en móvil?
 */
export function useNavbar() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  return { theme, isMobile };
}
