import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import NavBar from './components/NavBar';
import { Container } from '@mui/material';
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <NavBar />
        <Container sx={{ mt: 4 }}>
          <App />
        </Container>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
