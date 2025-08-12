import {
  AppBar,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
  IconButton,
  Tooltip,
  Box,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import NotificationBell from './NotificationBell';

// ICONOS MUI
import HomeIcon from '@mui/icons-material/Home';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import LoginIcon from '@mui/icons-material/Login';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { ChatBubbleRounded, Person2Rounded } from '@mui/icons-material';

const NavBar = () => {
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  // ----- MENÚ MÓVIL CON ICONOS -----
  if (isMobile) {
    return (
      <AppBar
        position="static"
        sx={{
          backgroundColor: 'var(--primary-color)',
          boxShadow: 'none',
          userSelect: 'none',
          padding: '0.25rem 0.5rem',
        }}
      >
        <Toolbar
          disableGutters
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            gap: '0.25rem',
          }}
        >
          <Box sx={{ display: 'flex', flex: '1', alignItems: 'center', gap: '0.25rem' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              {/* Campana de notificaciones */}
              <NotificationBell />
            </Box>
            <Typography
              onClick={() => navigate('/recipes')}
              sx={{
                fontSize: '1.5rem',
                fontWeight: 600,
                color: 'white',
                cursor: 'pointer',
                textAlign: 'center',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
              }}
            >
              <RestaurantMenuIcon sx={{ fontSize: '1.4rem' }} />
              DishConnect
            </Typography>
            <Tooltip title="Mis chats">
              <IconButton
                color="inherit"
                aria-label="Mis chats"
                onClick={() => navigate('/chats')}
              >
                <ChatBubbleRounded />
              </IconButton>
            </Tooltip>
          </Box>
          <Box
            className="nav-barmovile"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '0.25rem' }}>
              <Tooltip title="Inicio">
                <IconButton
                  color="inherit"
                  aria-label="Inicio"
                  onClick={() => navigate('/recipes')}
                >
                  <HomeIcon />
                </IconButton>
              </Tooltip>

              {!token ? (
                <>
                  <Tooltip title="Iniciar sesión">
                    <IconButton
                      color="inherit"
                      aria-label="Iniciar sesión"
                      onClick={() => navigate('/login')}
                    >
                      <LoginIcon />
                    </IconButton>
                  </Tooltip>
                </>
              ) : (
                <>
                  <Tooltip title="Nueva receta">
                    <IconButton
                      color="inherit"
                      aria-label="Nueva receta"
                      onClick={() => navigate('/recipes/new')}
                    >
                      <AddCircleOutlineIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Mi Panel">
                    <IconButton
                      color="inherit"
                      aria-label="Mi Panel"
                      onClick={() => navigate('/panel')}
                    >
                      <Person2Rounded />
                    </IconButton>
                  </Tooltip>
                </>
              )}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>
    );
  }

  // ----- MENÚ ESCRITORIO (PC) ORIGINAL -----
  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: 'var(--primary-color)',
        padding: '0.5rem 1rem',
        boxShadow: 'none',
        userSelect: 'none',
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '2rem',
        }}
      >
        <Typography
          onClick={() => navigate('/recipes')}
          sx={{
            fontSize: '2rem',
            fontWeight: 600,
            color: 'white',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <RestaurantMenuIcon sx={{ fontSize: '1.4rem' }} />
          DishConnect
        </Typography>

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '0.5rem',
            width: 'auto',
          }}
        >
          {!token ? (
            <div className='grid'>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/login')}
              >
                Iniciar Sesión
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/register')}
              >
                Registrar
              </button>
            </div>
          ) : (
            <>
              <Tooltip title="Nueva receta">
                <IconButton
                  color="inherit"
                  aria-label="Nueva receta"
                  onClick={() => navigate('/recipes/new')}
                >
                  <AddCircleOutlineIcon />
                </IconButton>
              </Tooltip>
              <Tooltip title="Mis chats">
                <IconButton
                  color="inherit"
                  aria-label="Mis chats"
                  onClick={() => navigate('/chats')}
                >
                  <ChatBubbleRounded />
                </IconButton>
              </Tooltip>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/panel')}
              >
                Mi Panel
              </button>
              <div style={{ marginRight: 12 }}>
                <NotificationBell />
              </div>
            </>
          )}
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default NavBar;
