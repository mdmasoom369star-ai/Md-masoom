import React from 'react';
import { Sparkles, Trash2, Mic, Newspaper } from 'lucide-react';
import { motion } from 'motion/react';

interface ChatHeaderProps {
  onNewChat: () => void;
  onVoiceToggle: () => void;
  onNewsClick: () => void;
  userPicture?: string;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({ onNewChat, onVoiceToggle, onNewsClick, userPicture }) => {
  return (
    <motion.header 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="h-16 border-b border-zinc-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10"
    >
      <div className="flex items-center gap-2.5">
        <motion.div 
          whileHover={{ rotate: 15, scale: 1.1 }}
          className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center cursor-pointer"
        >
          <Sparkles size={18} className="text-white" />
        </motion.div>
        <div>
          <h1 className="text-sm font-semibold text-zinc-900">Star Chat</h1>
          <div className="flex items-center gap-1.5">
            <motion.span 
              animate={{ 
                scale: [1, 1.2, 1],
                opacity: [1, 0.5, 1]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="w-1.5 h-1.5 bg-emerald-500 rounded-full" 
            />
            <span className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">Online</span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onNewsClick}
          className="flex items-center gap-2 text-xs font-medium text-zinc-600 hover:text-blue-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-blue-50"
          title="Get latest news"
        >
          <Newspaper size={14} />
          <span>AI News</span>
        </motion.button>
        <div className="w-px h-4 bg-zinc-200 mx-1" />
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onVoiceToggle}
          className="flex items-center gap-2 text-xs font-medium text-zinc-600 hover:text-emerald-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-emerald-50"
          title="Start voice conversation"
        >
          <Mic size={14} />
          <span>Live Voice</span>
        </motion.button>
        <div className="w-px h-4 bg-zinc-200 mx-1" />
        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onNewChat}
          className="flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-red-600 transition-colors px-3 py-1.5 rounded-lg hover:bg-red-50"
          title="Clear conversation history"
        >
          <Trash2 size={14} />
          <span>Clear History</span>
        </motion.button>
        {userPicture && (
          <>
            <div className="w-px h-4 bg-zinc-200 mx-1" />
            <img src={userPicture} alt="User" className="w-8 h-8 rounded-full border border-zinc-200" referrerPolicy="no-referrer" />
          </>
        )}
      </div>
    </motion.header>
  );
};




