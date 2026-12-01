import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import am from './locales/am.json';
import om from './locales/om.json';
import ti from './locales/ti.json';
import en from './locales/en.json';

i18n.use(initReactI18next).init({
  resources: {
    am: { translation: am },
    om: { translation: om },
    ti: { translation: ti },
    en: { translation: en },
  },
  lng: 'am', // Amharic prioritized by default
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
