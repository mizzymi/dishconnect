import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import NavBar from './components/NavBar';
import { Container } from '@mui/material';
import './index.css'
import { ToastProvider } from './components/ToastProvider';
import { ChatProvider } from './components/ChatProvider';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <NavBar />
        <Container sx={{ mt: 4 }}>
          <ToastProvider>
            <ChatProvider>
              <App />
            </ChatProvider>
          </ToastProvider>
        </Container>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .catch(err => console.error('Error al registrar Service Worker:', err));
  });
}