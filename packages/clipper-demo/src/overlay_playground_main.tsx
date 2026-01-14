import React from 'react';
import ReactDOM from 'react-dom/client';
import OverlayPlaygroundApp from './OverlayPlaygroundApp';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <OverlayPlaygroundApp />
  </React.StrictMode>,
);
