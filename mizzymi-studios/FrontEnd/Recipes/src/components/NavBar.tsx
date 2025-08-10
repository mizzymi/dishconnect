import {
  AppBar,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import NotificationBell from './NotificationBell';

const NavBar = () => {
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const dispatch = useDispatch();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: 'var(--primary-color)',
        padding: isMobile ? '0.5rem' : '0.5rem 1rem',
        boxShadow: 'none',
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          justifyContent: 'space-between',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: isMobile ? '0.5rem' : '2rem',
        }}
      >
        <Typography
          onClick={() => navigate('/recipes')}
          sx={{
            fontSize: isMobile ? '1.5rem' : '2rem',
            fontWeight: 600,
            color: 'white',
            cursor: 'pointer',
            textAlign: isMobile ? 'center' : 'left',
          }}
        >
          Recetas
        </Typography>

        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            gap: '0.5rem',
            width: isMobile ? '100%' : 'auto',
          }}
        >
          {!token? (
            <>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/login')}
                style={{ width: isMobile ? '100%' : 'auto' }}
              >
                Iniciar Sesión
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/register')}
                style={{ width: isMobile ? '100%' : 'auto' }}
              >
                Registrar
              </button>
            </>
          ) : (
            <>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/recipes/new')}
                style={{ width: isMobile ? '100%' : 'auto' }}
              >
                Nueva receta
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/panel')}
                style={{ width: isMobile ? '100%' : 'auto' }}
              >
                Mi Panel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleLogout}
                style={{ width: isMobile ? '100%' : 'auto' }}
              >
                Cerrar Sesión
              </button>
              <div style={{ marginRight: 12 }}><NotificationBell /></div>
            </>
          )}
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default NavBar;
