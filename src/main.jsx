import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.jsx';
import PortalApp from './portal/PortalApp.jsx';
import './index.css';

/**
 * Root routing:
 * - /portal/* → ERP Administration Portal (PortalApp with its own React Router routes)
 * - /* → Public Harrington House website (App — completely unchanged)
 *
 * The public website (App.jsx) handles its own internal navigation via pushState/history.
 * PortalApp uses React Router's <Routes> system internally beneath the /portal prefix.
 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/portal/*" element={<PortalApp />} />
        <Route path="/*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
