export const openingLabels = {
  ar: {
    section: 'بداية الصفحة',
    storeLogo: 'شعار المتجر',
    darkMode: 'الوضع الداكن',
    switchLanguage: 'التبديل إلى الإنجليزية',
    chooseLanguage: 'اختيار اللغة',
  },
  en: {
    section: 'Page introduction',
    storeLogo: 'Store logo',
    darkMode: 'Dark mode',
    switchLanguage: 'Switch to Arabic',
    chooseLanguage: 'Choose language',
  },
} as const;

export const closingLabels = {
  ar: {
    section: 'نهاية الصفحة', storeLogo: openingLabels.ar.storeLogo, links: 'روابط مهمة',
    whatsapp: 'تواصل عبر واتساب', email: 'راسلنا بالبريد الإلكتروني', phone: 'اتصل بنا',
  },
  en: {
    section: 'Page closing', storeLogo: openingLabels.en.storeLogo, links: 'Important links',
    whatsapp: 'Chat on WhatsApp', email: 'Email us', phone: 'Call us',
  },
} as const;
