
import React, { useState, useEffect, useRef } from 'react';
import { GameMode } from '../types';

interface ChatProps {
  onCommand: (command: string, args: string[]) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const Chat: React.FC<ChatProps> = ({ onCommand, isOpen, setIsOpen }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) {
        setIsOpen(false);
        return;
    }

    if (input.startsWith('/')) {
        const [cmd, ...args] = input.slice(1).split(' ');
        onCommand(cmd, args);
        setMessages(prev => [...prev, `> Executando comando: ${input}`]);
    } else {
        setMessages(prev => [...prev, `[Player]: ${input}`]);
    }

    setInput('');
    setIsOpen(false);
  };

  if (!isOpen && messages.length === 0) return null;

  return (
    <div className={`absolute bottom-32 left-8 w-80 z-50 transition-opacity ${!isOpen ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
      <div className="bg-black/50 p-2 rounded mb-2 max-h-48 overflow-y-auto flex flex-col gap-1 minecraft-font text-[10px] text-white">
        {messages.map((m, i) => (
          <div key={i} className="drop-shadow-sm">{m}</div>
        ))}
      </div>
      {isOpen && (
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-black/70 border-2 border-white/20 text-white p-2 minecraft-font text-xs outline-none focus:border-white/50"
            placeholder="Pressione Enter para enviar..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </form>
      )}
    </div>
  );
};

export default Chat;
