import React from 'react';
import ReactDOM from 'react-dom/client';
import TimelineApp from './TimelineApp';
import './index.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <TimelineApp />
  </React.StrictMode>,
);
