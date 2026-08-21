import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../locales/translations.js';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  // Initialize from localStorage or default to English
  const [language, setLanguageState] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    if (langParam === 'ar' || langParam === 'fr' || langParam === 'en') {
      localStorage.setItem('harrington_lang', langParam);
      return langParam;
    }

    const search = window.location.search;
    if (search.includes('ar')) {
      localStorage.setItem('harrington_lang', 'ar');
      return 'ar';
    }
    if (search.includes('fr')) {
      localStorage.setItem('harrington_lang', 'fr');
      return 'fr';
    }
    if (search.includes('en')) {
      localStorage.setItem('harrington_lang', 'en');
      return 'en';
    }
    return localStorage.getItem('harrington_lang') || 'en';
  });

  const isRtl = language === 'ar';

  const setLanguage = (lang) => {
    setLanguageState(lang);
    localStorage.setItem('harrington_lang', lang);
    
    const newRelativePathQuery = window.location.pathname + '?lang=' + lang;
    window.history.replaceState(null, '', newRelativePathQuery);
  };

  useEffect(() => {
    // Update HTML attributes for RTL/LTR and language code
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language, isRtl]);

  // Translation helper function
  // Supports dot-notation, e.g., t('welcome.hero_title')
  const t = (keyPath) => {
    const keys = keyPath.split('.');
    let result = translations[language];
    
    for (const key of keys) {
      if (result && result[key] !== undefined) {
        result = result[key];
      } else {
        // Fallback to English if Arabic is missing
        let fallback = translations['en'];
        for (const fKey of keys) {
          if (fallback && fallback[fKey] !== undefined) {
            fallback = fallback[fKey];
          } else {
            fallback = null;
            break;
          }
        }
        return fallback || keyPath; // Return the path if key is not found
      }
    }
    
    return result;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isRtl }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
