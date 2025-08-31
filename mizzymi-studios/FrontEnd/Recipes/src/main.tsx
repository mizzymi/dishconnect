import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { Container } from '@mui/material';
import './index.css'
import { ChatProvider, NavBar, ToastProvider } from './components';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <Provider store={store}>
    <BrowserRouter>
      <NavBar />
      <Container sx={{ padding: '0 0.2rem !important', margin: '0 auto !important', display: 'flex', flexDirection: 'column', width: 'calc(100vw - 1rem) !important', maxWidth: 'calc(100vw - 1rem) !important'}}>
        <ToastProvider>
          <ChatProvider>
            <App />
          </ChatProvider>
        </ToastProvider>
      </Container>
    </BrowserRouter>
  </Provider>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .catch(err => console.error('Error al registrar Service Worker:', err));
  });
}