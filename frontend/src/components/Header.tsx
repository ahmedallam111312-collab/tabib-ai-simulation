import React from 'react';
import { Languages, Stethoscope } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

const Header: React.FC = () => {
  const { t, toggleLanguage } = useLanguage();

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
      {/* Logo & Title */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-soft">
          <Stethoscope className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-foreground leading-tight">{t('app.title')}</h1>
          <p className="text-xs text-muted-foreground">{t('app.subtitle')}</p>
        </div>
      </div>

      {/* Language Toggle */}
      <Button
        onClick={toggleLanguage}
        variant="outline"
        className="rounded-xl gap-2 border-border hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        <Languages className="w-4 h-4" />
        <span className="font-medium">{t('general.language')}</span>
      </Button>
    </header>
  );
};

export default Header;
