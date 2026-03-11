import React, { useState, useRef, useEffect } from 'react';
import { SendHorizontal, Mic, MicOff } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, isLoading }) => {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;

        recognitionRef.current.onresult = (event: any) => {
          let interimTranscript = '';
          let finalTranscript = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }

          if (finalTranscript) {
            setInput((prev) => prev + (prev ? ' ' : '') + finalTranscript);
          }
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error', event.error);
          setIsListening(false);
        };

        recognitionRef.current.onend = () => {
          setIsListening(false);
        };
      }
    }
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (input.trim() && !isLoading) {
      onSend(input.trim());
      setInput('');
      if (isListening) {
        recognitionRef.current?.stop();
        setIsListening(false);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  return (
    <div className="border-t border-zinc-100 bg-white/80 backdrop-blur-md p-4">
      <motion.form 
        initial={false}
        animate={{ 
          scale: isFocused ? 1.01 : 1,
          borderColor: isFocused ? "var(--color-zinc-400)" : "var(--color-zinc-200)"
        }}
        onSubmit={handleSubmit}
        className="max-w-3xl mx-auto relative flex items-end gap-2 bg-zinc-50 rounded-2xl border p-2 transition-colors"
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 px-3 text-sm max-h-32 min-h-[40px]"
          disabled={isLoading}
        />
        
        <div className="flex items-center gap-2">
          {recognitionRef.current && (
            <motion.button
              type="button"
              onClick={toggleListening}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={cn(
                "p-2 rounded-xl shadow-sm transition-colors",
                isListening 
                  ? "bg-red-500 text-white hover:bg-red-600 animate-pulse" 
                  : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"
              )}
              title={isListening ? "Stop listening" : "Start voice input"}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </motion.button>
          )}

          <AnimatePresence mode="wait">
            {input.trim() && !isLoading ? (
              <motion.button
                key="send-active"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                className="p-2 rounded-xl bg-zinc-900 text-white hover:bg-zinc-800 shadow-sm"
              >
                <SendHorizontal size={18} />
              </motion.button>
            ) : (
              <motion.button
                key="send-inactive"
                initial={{ opacity: 0.5 }}
                animate={{ opacity: 1 }}
                type="button"
                disabled
                className="p-2 rounded-xl bg-zinc-200 text-zinc-400 cursor-not-allowed"
              >
                <SendHorizontal size={18} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.form>
      <p className="text-[10px] text-zinc-400 text-center mt-2">
        Gemini Chat can make mistakes. Check important info.
      </p>
    </div>
  );
};

