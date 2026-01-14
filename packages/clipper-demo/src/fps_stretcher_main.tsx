import React from 'react';
import ReactDOM from 'react-dom/client';
import FpsStretcherApp from './FpsStretcherApp';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <FpsStretcherApp />
  </React.StrictMode>,
);
