import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'English' | 'Arabic';
type Direction = 'ltr' | 'rtl';

interface LanguageContextType {
  language: Language;
  direction: Direction;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const translations: Record<string, Record<Language, string>> = {
  // Header
  'app.title': { English: 'Tabib AI', Arabic: 'طبيب AI' },
  'app.subtitle': { English: 'AI Medical Assistant', Arabic: 'المساعد الطبي الذكي' },
  
  // Sidebar
  'sidebar.patientProfile': { English: 'Patient Profile', Arabic: 'ملف المريض' },
  'sidebar.age': { English: 'Age', Arabic: 'العمر' },
  'sidebar.sex': { English: 'Sex', Arabic: 'الجنس' },
  'sidebar.male': { English: 'Male', Arabic: 'ذكر' },
  'sidebar.female': { English: 'Female', Arabic: 'أنثى' },
  'sidebar.symptomTracker': { English: 'Live Symptom Tracker', Arabic: 'متتبع الأعراض المباشر' },
  'sidebar.confirmed': { English: 'Confirmed', Arabic: 'مؤكدة' },
  'sidebar.negated': { English: 'Ruled Out', Arabic: 'مستبعدة' },
  'sidebar.noSymptoms': { English: 'No symptoms tracked yet', Arabic: 'لم يتم تتبع أي أعراض بعد' },
  'sidebar.resetSession': { English: 'Reset Session', Arabic: 'إعادة تعيين الجلسة' },
  
  // Chat
  'chat.placeholder': { English: 'Describe your symptoms...', Arabic: 'صف أعراضك...' },
  'chat.send': { English: 'Send', Arabic: 'إرسال' },
  'chat.thinking': { English: 'Analyzing...', Arabic: 'جاري التحليل...' },
  'chat.welcome': { English: 'Hello! I\'m your AI medical assistant. Please describe your symptoms and I\'ll help analyze them.', Arabic: 'مرحباً! أنا مساعدك الطبي الذكي. يرجى وصف أعراضك وسأساعدك في تحليلها.' },
  
  // Diagnosis Report
  'diagnosis.title': { English: 'Medical Diagnosis Report', Arabic: 'تقرير التشخيص الطبي' },
  'diagnosis.primary': { English: 'Primary Diagnosis', Arabic: 'التشخيص الأولي' },
  'diagnosis.confidence': { English: 'Confidence', Arabic: 'نسبة الثقة' },
  'diagnosis.immediateAction': { English: 'Immediate Action Required', Arabic: 'إجراء فوري مطلوب' },
  'diagnosis.recommendedLabs': { English: 'Recommended Laboratory Tests', Arabic: 'الفحوصات المخبرية الموصى بها' },
  'diagnosis.clinicalReasoning': { English: 'Clinical Reasoning', Arabic: 'التحليل السريري' },
  'diagnosis.startNew': { English: 'Start New Consultation', Arabic: 'بدء استشارة جديدة' },
  
  // General
  'general.language': { English: 'العربية', Arabic: 'English' },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem('tabib-language');
    return (stored === 'Arabic' ? 'Arabic' : 'English') as Language;
  });

  const direction: Direction = language === 'Arabic' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = language === 'Arabic' ? 'ar' : 'en';
    document.documentElement.dir = direction;
    localStorage.setItem('tabib-language', language);
  }, [language, direction]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'English' ? 'Arabic' : 'English');
  };

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, direction, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
