import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  FlaskConical, 
  Brain,
  RotateCcw
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { DiagnosisData } from '@/hooks/useChat';

interface DiagnosisReportProps {
  data: DiagnosisData;
  onStartNew: () => void;
}

const DiagnosisReport: React.FC<DiagnosisReportProps> = ({ data, onStartNew }) => {
  const { t, language } = useLanguage();
  const [isReasoningOpen, setIsReasoningOpen] = useState(false);

  const diseaseName = language === 'Arabic' && data.name_user_lang 
    ? data.name_user_lang 
    : data.name_english;

  const immediateAction = language === 'Arabic' && data.management?.immediate_user_lang
    ? data.management.immediate_user_lang
    : data.management?.immediate_english;

  // 🛠️ FIX APPLIED HERE:
  // The backend sends 0-100 (e.g., 95), so we use it directly.
  const confidencePercent = data.confidence || 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="flex-1 overflow-auto custom-scrollbar p-6"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <FileText className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t('diagnosis.title')}</h1>
        </div>

        {/* Primary Diagnosis Card */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-muted-foreground">{t('diagnosis.primary')}</h2>
          </div>
          
          <h3 className="text-2xl font-bold text-foreground mb-4">{diseaseName}</h3>
          
          {/* Confidence Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('diagnosis.confidence')}</span>
              <span className="font-medium text-foreground">{confidencePercent.toFixed(0)}%</span>
            </div>
            <Progress value={confidencePercent} className="h-2" />
          </div>
        </div>

        {/* Immediate Action Alert */}
        {immediateAction && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-destructive/10 border border-destructive/20 rounded-2xl p-5"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <h3 className="font-semibold text-destructive mb-1">
                  {t('diagnosis.immediateAction')}
                </h3>
                <p className="text-sm text-foreground/80">{immediateAction}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Recommended Labs */}
        {data.labs && data.labs.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <FlaskConical className="w-5 h-5 text-primary" />
              <h2 className="font-semibold text-foreground">{t('diagnosis.recommendedLabs')}</h2>
            </div>
            <ul className="space-y-2">
              {data.labs.map((lab, index) => (
                <li 
                  key={index}
                  className="flex items-center gap-3 text-sm text-foreground/80"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  {lab}
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Clinical Reasoning (Collapsible) */}
        {data.thought_process && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card overflow-hidden"
          >
            <button
              onClick={() => setIsReasoningOpen(!isReasoningOpen)}
              className="w-full p-5 flex items-center justify-between text-start hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                <h2 className="font-semibold text-foreground">{t('diagnosis.clinicalReasoning')}</h2>
              </div>
              {isReasoningOpen ? (
                <ChevronUp className="w-5 h-5 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              )}
            </button>
            
            <motion.div
              initial={false}
              animate={{ height: isReasoningOpen ? 'auto' : 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="px-5 pb-5">
                <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                  {data.thought_process}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Start New Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="pt-4"
        >
          <Button
            onClick={onStartNew}
            className="w-full rounded-2xl h-12 gap-2 shadow-soft hover:shadow-medium transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            {t('diagnosis.startNew')}
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default DiagnosisReport;