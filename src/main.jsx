import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.jsx';
import PortalApp from './portal/PortalApp.jsx';
import VerifyTeacherCertificate from './portal/pages/teachers/VerifyTeacherCertificate.jsx';
import { wakeUpSupabase, SUPABASE_URL, SUPABASE_ANON_KEY } from './lib/supabaseClient.js';
import './index.css';

// Silently warm up the Supabase project on first load so it isn't cold when
// the user first tries to log in or enroll a student.
wakeUpSupabase(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Root routing:
 * - /portal/* → ERP Administration Portal (PortalApp with its own React Router routes)
 * - /verify/teacher/:certNumber → Public official verification page for embassies and administrations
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
        <Route path="/verify/teacher/:certNumber" element={<VerifyTeacherCertificate />} />
        <Route path="/*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
