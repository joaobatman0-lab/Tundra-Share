import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, ChevronLeft, User, Search, Plus, MessageSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Message, Conversation } from '../types';

interface User {
  id: number;
  username: string;
}

export function Messages() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [recipients, setRecipients] = useState<User[]>([]);
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchConversations();
    fetchRecipients();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchMessages(selectedUserId);
      const interval = setInterval(() => fetchMessages(selectedUserId), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedUserId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch('/api/messages/conversations');
      const data = await res.json();
      setConversations(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipients = async () => {
    try {
      const res = await fetch('/api/messages/recipients');
      const data = await res.json();
      setRecipients(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMessages = async (userId: number) => {
    try {
      const res = await fetch(`/api/messages/${userId}`);
      const data = await res.json();
      setMessages(data);
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUserId) return;

    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: selectedUserId, content: newMessage }),
      });
      if (res.ok) {
        setNewMessage('');
        fetchMessages(selectedUserId);
        fetchConversations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const filteredRecipients = recipients.filter(r => 
    r.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (selectedUserId) {
    const otherUser = conversations.find(c => c.other_user_id === selectedUserId) || 
                      recipients.find(r => r.id === selectedUserId);

    return (
      <div className="flex flex-col md:flex-row h-[calc(100vh-180px)] md:h-[calc(100vh-160px)] gap-6">
        {/* Desktop Sidebar (Conversations) */}
        <div className="hidden md:flex flex-col w-80 bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center justify-between">
            <h3 className="font-black text-sm uppercase tracking-widest dark:text-white">Messages</h3>
            <button 
              onClick={() => setShowNewMessageModal(true)}
              className="p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            {conversations.map((conv) => (
              <button 
                key={conv.other_user_id}
                onClick={() => setSelectedUserId(conv.other_user_id)}
                className={`w-full p-3 rounded-2xl flex items-center gap-3 transition-all text-left ${
                  selectedUserId === conv.other_user_id 
                    ? 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/20' 
                    : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.02] border border-transparent'
                }`}
              >
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/20">
                  <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 uppercase">{conv.other_username[0]}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm dark:text-white truncate">{conv.other_username}</p>
                  <p className="text-[10px] text-black/40 dark:text-white/40 truncate">{conv.last_message}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="flex-1 flex flex-col bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-black/5 dark:border-white/5 flex items-center gap-4">
            <button 
              onClick={() => {
                setSelectedUserId(null);
                setMessages([]);
                fetchConversations();
              }}
              className="md:hidden p-2 bg-black/5 dark:bg-white/5 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-5 h-5 dark:text-white" />
            </button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/20">
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 uppercase">{otherUser?.other_username?.[0] || (otherUser as any)?.username?.[0]}</span>
              </div>
              <div>
                <h2 className="text-lg font-black tracking-tight dark:text-white">{otherUser?.other_username || (otherUser as any)?.username}</h2>
                <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Online</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {messages.map((msg) => (
              <div 
                key={msg.id}
                className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl text-sm ${
                  msg.sender_id === user?.id 
                    ? 'bg-emerald-600 text-white rounded-tr-none' 
                    : 'bg-black/[0.02] dark:bg-zinc-800 dark:text-white border border-black/5 dark:border-white/5 rounded-tl-none'
                }`}>
                  {msg.content}
                  <p className={`text-[8px] mt-1 font-bold uppercase opacity-50 ${
                    msg.sender_id === user?.id ? 'text-white' : 'text-black/40 dark:text-white/40'
                  }`}>
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 border-t border-black/5 dark:border-white/5">
            <form onSubmit={sendMessage} className="relative">
              <input 
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="w-full bg-black/[0.02] dark:bg-zinc-800 border border-black/5 dark:border-white/5 rounded-2xl py-4 pl-4 pr-14 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all dark:text-white"
              />
              <button 
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight dark:text-white">Messages</h2>
          <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Chat with friends</p>
        </div>
        <button 
          onClick={() => setShowNewMessageModal(true)}
          className="p-3 bg-emerald-600 text-white rounded-2xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 dark:shadow-none"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 p-12 text-center space-y-4 shadow-sm">
            <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto">
              <MessageSquare className="w-8 h-8 text-black/20 dark:text-white/20" />
            </div>
            <div>
              <p className="font-bold text-black/60 dark:text-white/60">No messages yet</p>
              <p className="text-xs text-black/40 dark:text-white/40 mt-1">Start a conversation with a friend!</p>
            </div>
          </div>
        ) : (
          conversations.map((conv) => (
            <button 
              key={conv.other_user_id}
              onClick={() => setSelectedUserId(conv.other_user_id)}
              className="w-full bg-white dark:bg-zinc-900 rounded-2xl border border-black/5 dark:border-white/5 p-4 flex items-center gap-4 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 hover:border-emerald-100 dark:hover:border-emerald-900/20 transition-all group shadow-sm text-left"
            >
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center border border-emerald-100 dark:border-emerald-900/20 group-hover:bg-white dark:group-hover:bg-zinc-800 transition-colors">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 uppercase">{conv.other_username[0]}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-bold dark:text-white truncate">{conv.other_username}</p>
                  <span className="text-[8px] font-black text-black/20 dark:text-white/20 uppercase">
                    {new Date(conv.last_message_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-black/40 dark:text-white/40 truncate">{conv.last_message}</p>
              </div>
            </button>
          ))
        )}
      </div>

      <AnimatePresence>
        {showNewMessageModal && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNewMessageModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, y: 100, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 100, scale: 0.95 }}
              className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-t-[2rem] sm:rounded-[2rem] p-6 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-black tracking-tight dark:text-white">New Message</h3>
                  <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Select a recipient</p>
                </div>
                <button 
                  onClick={() => setShowNewMessageModal(false)}
                  className="p-2 bg-black/5 dark:bg-white/5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <Plus className="w-5 h-5 dark:text-white rotate-45" />
                </button>
              </div>

              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30 dark:text-white/30" />
                <input 
                  type="text"
                  placeholder="Search friends or community..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/[0.02] dark:bg-white/[0.02] border border-black/5 dark:border-white/5 rounded-2xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all dark:text-white"
                />
              </div>

              <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                {filteredRecipients.length === 0 ? (
                  <p className="text-center py-8 text-sm text-black/40 dark:text-white/40">No recipients found.</p>
                ) : (
                  filteredRecipients.map(recipient => (
                    <button 
                      key={recipient.id}
                      onClick={() => {
                        setSelectedUserId(recipient.id);
                        setShowNewMessageModal(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 bg-black/[0.02] dark:bg-white/[0.02] rounded-xl border border-black/5 dark:border-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 hover:border-emerald-100 dark:hover:border-emerald-900/20 transition-all text-left"
                    >
                      <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center border border-black/5 dark:border-white/5">
                        <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 uppercase">{recipient.username[0]}</span>
                      </div>
                      <span className="font-bold dark:text-white">{recipient.username}</span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
