import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

// i18next solo guarda el idioma activo (`i18n.language`, `changeLanguage`). Los
// textos viven en `src/lib/translations.ts` y se leen con `useT()`; nadie pide
// claves a i18next, así que ya no se empaquetan los dos JSON de i18n/ (~62 KB
// sin comprimir) en el primer paquete. Los recursos van vacíos para que el
// arranque siga siendo síncrono.
const savedLang = localStorage.getItem('i18nextLng') || 'es'

i18n.use(initReactI18next).init({
  resources: {
    es: { translation: {} },
    en: { translation: {} },
  },
  lng: savedLang,
  fallbackLng: 'es',
  interpolation: { escapeValue: false },
})

export default i18n
