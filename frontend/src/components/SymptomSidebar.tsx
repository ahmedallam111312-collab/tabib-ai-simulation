import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Activity, User2, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SymptomSidebarProps {
  confirmedSymptoms: string[];
  negatedSymptoms: string[];
  onReset: () => void;
}

const SymptomSidebar: React.FC<SymptomSidebarProps> = ({
  confirmedSymptoms,
  negatedSymptoms,
  onReset,
}) => {
  const { t } = useLanguage();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, scale: 0.8 },
    visible: { opacity: 1, scale: 1 },
  };

  return (
    <aside className="w-80 bg-card border-e border-border flex flex-col h-full">
      {/* Patient Profile Section */}
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center">
            <User2 className="w-4 h-4 text-primary" />
          </div>
          <h2 className="font-semibold text-foreground">{t('sidebar.patientProfile')}</h2>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="age" className="text-sm text-muted-foreground">
              {t('sidebar.age')}
            </Label>
            <Input
              id="age"
              type="number"
              placeholder="25"
              min={0}
              max={120}
              className="rounded-xl border-border"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sex" className="text-sm text-muted-foreground">
              {t('sidebar.sex')}
            </Label>
            <Select>
              <SelectTrigger id="sex" className="rounded-xl border-border">
                <SelectValue placeholder={t('sidebar.sex')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">{t('sidebar.male')}</SelectItem>
                <SelectItem value="female">{t('sidebar.female')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Symptom Tracker Section */}
      <div className="flex-1 overflow-auto custom-scrollbar p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center">
            <Activity className="w-4 h-4 text-accent-foreground" />
          </div>
          <h2 className="font-semibold text-foreground">{t('sidebar.symptomTracker')}</h2>
        </div>

        {confirmedSymptoms.length === 0 && negatedSymptoms.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            {t('sidebar.noSymptoms')}
          </p>
        ) : (
          <div className="space-y-5">
            {/* Confirmed Symptoms */}
            {confirmedSymptoms.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-symptom-confirmed" />
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('sidebar.confirmed')}
                  </span>
                </div>
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex flex-wrap gap-2"
                >
                  {confirmedSymptoms.map((symptom, index) => (
                    <motion.span
                      key={`confirmed-${index}`}
                      variants={itemVariants}
                      className="symptom-pill symptom-pill-confirmed"
                    >
                      {symptom}
                    </motion.span>
                  ))}
                </motion.div>
              </div>
            )}

            {/* Negated Symptoms */}
            {negatedSymptoms.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <XCircle className="w-4 h-4 text-symptom-negated" />
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('sidebar.negated')}
                  </span>
                </div>
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex flex-wrap gap-2"
                >
                  {negatedSymptoms.map((symptom, index) => (
                    <motion.span
                      key={`negated-${index}`}
                      variants={itemVariants}
                      className="symptom-pill symptom-pill-negated"
                    >
                      {symptom}
                    </motion.span>
                  ))}
                </motion.div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Reset Button */}
      <div className="p-5 border-t border-border">
        <Button
          onClick={onReset}
          variant="outline"
          className="w-full rounded-xl gap-2 text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="w-4 h-4" />
          {t('sidebar.resetSession')}
        </Button>
      </div>
    </aside>
  );
};

export default SymptomSidebar;
