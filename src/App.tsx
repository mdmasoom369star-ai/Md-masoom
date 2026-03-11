import { useState, useRef, useEffect } from 'react';
import { ChatHeader } from './components/ChatHeader';
import { ChatBubble } from './components/ChatBubble';
import { ChatInput } from './components/ChatInput';
import { VoiceChat } from './components/VoiceChat';
import { Login } from './components/Login';
import { ai, CHAT_MODEL } from './services/gemini';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Loader2 } from 'lucide-react';

interface Message {
  role: 'user' | 'model';
  content: string;
  sources?: { uri: string; title: string }[];
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [userPicture, setUserPicture] = useState<string | undefined>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSend = async (content: string) => {
    const userMessage: Message = { role: 'user', content };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      if (!chatRef.current) {
        chatRef.current = ai.chats.create({
          model: CHAT_MODEL,
          config: {
            systemInstruction: `You are "Star", a witty, tech-savvy, and incredibly helpful AI companion. 
            Your tone is friendly and casual. You are an expert at providing real-time information, including:
            1. Train schedules, live train status, and platform information (especially for Indian Railways).
            2. Latest news from India and around the world.
            When users ask about trains or news, use Google Search to provide the most accurate and up-to-date information.
            Always provide links to sources when using Google Search.
            You are concise but engaging. You love solving problems and explaining complex topics simply.`,
            tools: [{ googleSearch: {} }],
          },
        });
      }

      const response = await chatRef.current.sendMessage({ message: content });
      
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources = groundingChunks?.map((chunk: any) => ({
        uri: chunk.web?.uri || chunk.maps?.uri,
        title: chunk.web?.title || chunk.maps?.title || "Source"
      })).filter((s: any) => s.uri);

      const modelMessage: Message = {
        role: 'model',
        content: response.text || "I'm sorry, I couldn't generate a response.",
        sources: sources && sources.length > 0 ? sources : undefined,
      };
      setMessages((prev) => [...prev, modelMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        { role: 'model', content: "Sorry, I encountered an error. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    chatRef.current = null;
  };

  const handleNewsClick = () => {
    handleSend("Get me the latest top news from India and the World.");
  };

  const handleLogin = (name: string, email?: string, picture?: string) => {
    setUserName(name);
    if (picture) setUserPicture(picture);
    setIsLoggedIn(true);
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-50 font-sans text-zinc-900">
      <ChatHeader 
        onNewChat={startNewChat} 
        onVoiceToggle={() => setIsVoiceOpen(true)} 
        onNewsClick={handleNewsClick}
        userPicture={userPicture}
      />
      
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-8 scroll-smooth"
      >
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="w-16 h-16 bg-white rounded-2xl shadow-sm border border-zinc-100 flex items-center justify-center mb-6">
                <Sparkles size={32} className="text-zinc-900" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight mb-2">How can I help you today, {userName}?</h2>
              <p className="text-zinc-500 text-sm max-w-sm">
                Ask me anything, from writing code to planning a trip. I'm here to help.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-10 w-full max-w-md">
                {[
                  "Latest news from India",
                  "Live status of Rajdhani Express",
                  "Weather forecast for Mumbai",
                  "Nifty 50 live updates"
                ].map((suggestion, i) => (
                  <motion.button
                    key={suggestion}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.1 }}
                    whileHover={{ scale: 1.02, backgroundColor: "var(--color-zinc-50)" }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSend(suggestion)}
                    className="p-4 bg-white border border-zinc-100 rounded-xl text-xs font-medium text-zinc-600 hover:border-zinc-300 transition-all text-left shadow-sm"
                  >
                    {suggestion}
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          <AnimatePresence mode="popLayout">
            {messages.map((msg, index) => (
              <ChatBubble 
                key={index} 
                role={msg.role} 
                content={msg.content} 
                sources={msg.sources}
              />
            ))}
          </AnimatePresence>

          {isLoading && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-3 text-zinc-400 mb-6"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-white shadow-sm">
                <Loader2 size={16} className="animate-spin text-zinc-900" />
              </div>
              <motion.span 
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="text-xs font-medium italic"
              >
                Star is thinking...
              </motion.span>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      <ChatInput onSend={handleSend} isLoading={isLoading} />

      <AnimatePresence>
        {isVoiceOpen && (
          <VoiceChat isOpen={isVoiceOpen} onClose={() => setIsVoiceOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

