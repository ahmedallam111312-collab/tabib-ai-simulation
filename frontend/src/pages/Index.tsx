import React from 'react';
import { LanguageProvider, useLanguage } from '@/contexts/LanguageContext';
import { useChat } from '@/hooks/useChat';
import Header from '@/components/Header';
import SymptomSidebar from '@/components/SymptomSidebar';
import ChatWindow from '@/components/ChatWindow';
import DiagnosisReport from '@/components/DiagnosisReport';

const TabibApp: React.FC = () => {
  const { language, direction } = useLanguage();
  const {
    messages,
    confirmedSymptoms,
    negatedSymptoms,
    diagnosisData,
    isDiagnosisReady,
    isLoading,
    sendMessage,
    resetSession,
    messagesEndRef,
  } = useChat(language);

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header />
      
      <div className={`flex-1 flex min-h-0 ${direction === 'rtl' ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Sidebar */}
        <SymptomSidebar
          confirmedSymptoms={confirmedSymptoms}
          negatedSymptoms={negatedSymptoms}
          onReset={resetSession}
        />

        {/* Main Content */}
        {isDiagnosisReady && diagnosisData ? (
          <DiagnosisReport data={diagnosisData} onStartNew={resetSession} />
        ) : (
          <ChatWindow
            messages={messages}
            isLoading={isLoading}
            onSend={sendMessage}
            disabled={isDiagnosisReady}
            messagesEndRef={messagesEndRef}
          />
        )}
      </div>
    </div>
  );
};

const Index: React.FC = () => {
  return (
    <LanguageProvider>
      <TabibApp />
    </LanguageProvider>
  );
};

export default Index;
