import React from 'react';
import { useTranslation } from 'react-i18next';

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const change = lang => {
    i18n.changeLanguage(lang);
    try { localStorage.setItem('samadhan_language', lang); } catch (_) {}
    document.documentElement.lang = lang;
  };
  return (
    <div style={{ display: 'flex', gap: '2px', background: '#F3F4F6', borderRadius: '8px', padding: '2px' }}>
      {[['en','EN'],['hi','हिन्दी'],['kn','ಕನ್ನಡ']].map(([code,label]) => (
        <button key={code} lang={code} aria-pressed={i18n.language === code} type="button" onClick={() => change(code)} style={{ border: 'none', borderRadius: '6px', padding: '6px 8px', cursor: 'pointer', background: i18n.language === code ? '#FFF' : 'transparent', color: i18n.language === code ? '#FF6B1A' : '#6B7280', fontWeight: 700, fontSize: '11px' }}>{label}</button>
      ))}
    </div>
  );
};

export default LanguageSwitcher;
