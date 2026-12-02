import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import am from './locales/am.json';
import en from './locales/en.json';
import om from './locales/om.json';
import ti from './locales/ti.json';

i18n.use(initReactI18next).init({
  resources: {
    am: { translation: am },
    en: { translation: en },
    om: { translation: om },
    ti: { translation: ti },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
