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
