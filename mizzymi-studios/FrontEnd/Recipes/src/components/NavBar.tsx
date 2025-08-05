import { AppBar, Toolbar, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const NavBar = () => {
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <AppBar
      position="static"
      sx={{
        backgroundColor: 'var(--primary-color)',
        padding: '0.5rem 1rem',
        boxShadow: 'none',
      }}
    >
      <Toolbar
        disableGutters
        sx={{
          display: 'flex',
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
          }}
        >
          Recetas
        </Typography>

        <div style={{ display: 'flex', gap: '1rem' }}>
          {!token ? (
            <>
              <button className="btn btn-secondary" onClick={() => navigate('/login')}>
                Iniciar Sesión
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/register')}>
                Registrar
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-secondary" onClick={() => navigate('/recipes/new')}>
                Nueva receta
              </button>
              <button className="btn btn-primary" onClick={handleLogout}>
                Cerrar Sesión
              </button>
            </>
          )}
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default NavBar;
