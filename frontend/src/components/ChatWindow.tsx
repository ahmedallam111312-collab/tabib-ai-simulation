import React from 'react';
import { motion } from 'framer-motion';
import { Stethoscope } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import ChatMessage from './ChatMessage';
import ThinkingIndicator from './ThinkingIndicator';
import ChatInput from './ChatInput';
import type { Message } from '@/hooks/useChat';

interface ChatWindowProps {
  messages: Message[];
  isLoading: boolean;
  onSend: (message: string) => void;
  disabled?: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement>;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  isLoading,
  onSend,
  disabled,
  messagesEndRef,
}) => {
  const { t } = useLanguage();

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-background">
      {/* Chat Messages Area */}
      <div className="flex-1 overflow-auto custom-scrollbar p-6">
        {messages.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full text-center px-4"
          >
            <div className="w-20 h-20 rounded-3xl bg-accent flex items-center justify-center mb-6 shadow-soft">
              <Stethoscope className="w-10 h-10 text-accent-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-3">
              {t('app.title')}
            </h2>
            <p className="text-muted-foreground max-w-md leading-relaxed">
              {t('chat.welcome')}
            </p>
          </motion.div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading && <ThinkingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Chat Input */}
      {!disabled && (
        <ChatInput onSend={onSend} isLoading={isLoading} disabled={disabled} />
      )}
    </div>
  );
};

export default ChatWindow;
