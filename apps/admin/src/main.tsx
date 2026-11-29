import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/app';
import { bootstrapAdminApp } from './app/bootstrap';

import '@fontsource-variable/jetbrains-mono/index.css';
import '@fontsource-variable/noto-sans-sc/index.css';
import '@fontsource-variable/noto-sans/index.css';
import './styles/index.css';

bootstrapAdminApp();

const container = document.querySelector('#root');

if (!container) throw new Error('Admin root container is missing.');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
