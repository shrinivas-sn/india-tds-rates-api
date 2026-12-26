import '@fontsource/libre-franklin/latin-400.css';
import '@fontsource/libre-franklin/latin-600.css';
import '@fontsource/libre-franklin/latin-800.css';
import '@fontsource/dm-mono/latin-400.css';
import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { DEFAULT_SITE_URL } from './content/site';
import './styles/app.css';

hydrateRoot(
  document.getElementById('root'),
  <StrictMode>
    <BrowserRouter>
      <App origin={DEFAULT_SITE_URL} />
    </BrowserRouter>
  </StrictMode>,
);
