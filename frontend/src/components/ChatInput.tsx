import React, { useState, KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading, disabled }) => {
  const { t, direction } = useLanguage();
  const [input, setInput] = useState('');

  const handleSend = () => {
    if (input.trim() && !isLoading && !disabled) {
      onSend(input);
      setInput('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex items-end gap-3 p-4 bg-card border-t border-border">
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t('chat.placeholder')}
        disabled={isLoading || disabled}
        className="min-h-[52px] max-h-32 resize-none rounded-2xl border-border bg-background focus-visible:ring-primary/30 focus-visible:ring-offset-0"
        rows={1}
      />
      <Button
        onClick={handleSend}
        disabled={!input.trim() || isLoading || disabled}
        size="icon"
        className="h-[52px] w-[52px] rounded-2xl shrink-0 shadow-soft transition-all hover:shadow-medium disabled:opacity-50"
      >
        <Send className={`w-5 h-5 ${direction === 'rtl' ? 'rotate-180' : ''}`} />
      </Button>
    </div>
  );
};

export default ChatInput;
