import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';

let saved = 'en';
try { saved = localStorage.getItem('samadhan_language') || 'en'; } catch (_) {}

if (!['en', 'hi', 'kn'].includes(saved)) saved = 'en';

try { document.documentElement.lang = saved; } catch (_) {}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, hi: { translation: hi }, kn: { translation: kn } },
  lng: saved,
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
});

export default i18n;
