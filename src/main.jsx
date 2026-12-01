import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import AppUpdate from './components/AppUpdate';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {import.meta.env.PROD && <AppUpdate />}
    <App />
  </StrictMode>,
);
