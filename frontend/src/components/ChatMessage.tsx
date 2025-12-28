import React from 'react';
import { motion } from 'framer-motion';
import { Stethoscope, User } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Message } from '@/hooks/useChat';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const { direction } = useLanguage();
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`flex items-end gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div 
        className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center shadow-soft ${
          isUser 
            ? 'bg-primary text-primary-foreground' 
            : 'bg-accent text-accent-foreground'
        }`}
      >
        {isUser ? (
          <User className="w-4 h-4" />
        ) : (
          <Stethoscope className="w-4 h-4" />
        )}
      </div>

      {/* Message Bubble */}
      <div 
        className={`chat-bubble ${isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    </motion.div>
  );
};

export default ChatMessage;
