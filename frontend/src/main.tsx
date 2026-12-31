import React from 'react';
import { createRoot } from 'react-dom/client';
import './ui/tokens/primitives.css';
import './ui/tokens/tokens.css';
import './ui/tokens/base.css';
import './ui/primitives/primitives.css';
import './app.css';
import { App } from './App.tsx';

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
