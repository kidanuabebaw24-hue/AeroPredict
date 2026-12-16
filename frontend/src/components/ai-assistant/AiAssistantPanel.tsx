import React, { useState, useRef, useEffect } from 'react';
import { useFleetStore } from '../../store/useFleetStore';
import { MockAiAssistantService, ChatMessage } from '../../services/aiAssistantService';
import { Badge } from '../ui/Badge';
import { 
  Bot, 
  User, 
  Send, 
  X, 
  Sparkles, 
  Trash2, 
  MessageSquare, 
  ChevronRight,
  Plane,
  ShieldCheck,
  AlertTriangle,
  Wrench,
  Activity,
  Maximize2,
  Minimize2
} from 'lucide-react';

import copilotApi from '../../api/copilotApi';

const aiService = new MockAiAssistantService();

const QUICK_QUESTIONS = [
  'Why is Aircraft ET-ATY at high risk?',
  'Show critical aircraft.',
  'Which component is most likely to fail?',
  'What maintenance should be performed?',
  'Show aircraft with low health scores.',
  'Which engine has abnormal vibration?',
  'Summarize today\'s alerts.',
  'Show fleet overview statistics.'
];

export const AiAssistantPanel: React.FC = () => {
  const fleet = useFleetStore((s) => s.fleet);
  const predictions = useFleetStore((s) => s.predictions);
  const alerts = useFleetStore((s) => s.alerts);
  const maintenanceTasks = useFleetStore((s) => s.maintenanceTasks);
  const sensors = useFleetStore((s) => s.sensors);
  const selectedAircraftId = useFleetStore((s) => s.selectedAircraftId);

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: `Hello! I am **AeroCopilot AI**, your Ethiopian Airlines MRO Operations Assistant.\n\nI can analyze real-time telemetry, failure probability models, and maintenance schedules for the Ethiopian fleet.\n\nHow can I assist you today?`
    }
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom of conversation
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isThinking, isOpen]);

  const handleSendMessage = async (promptToSend?: string) => {
    const text = promptToSend || inputPrompt;
    if (!text.trim() || isThinking) return;

    const userTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: userTimestamp
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptToSend) setInputPrompt('');
    setIsThinking(true);

    try {
      // Try backend Copilot API first
      const targetAircraftId = selectedAircraftId || fleet[0]?.id || 'AP-001';
      const copilotRes = await copilotApi.ask(targetAircraftId, text);

      if (copilotRes && copilotRes.success && copilotRes.data?.answer) {
        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          text: copilotRes.data.answer,
          relatedTailNumber: targetAircraftId,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        // Fallback to local rule-based engine
        const aiMsg = await aiService.generateResponse(text, {
          fleet,
          predictions,
          alerts,
          tasks: maintenanceTasks,
          sensors
        });
        setMessages((prev) => [...prev, aiMsg]);
      }
    } catch (err) {
      // Fallback on network/API failure
      try {
        const aiMsg = await aiService.generateResponse(text, {
          fleet,
          predictions,
          alerts,
          tasks: maintenanceTasks,
          sensors
        });
        setMessages((prev) => [...prev, aiMsg]);
      } catch (fallbackErr) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'ai',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            text: '⚠️ An error occurred while parsing telemetry data. Please try again.'
          }
        ]);
      }
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: `Chat history cleared. How can I assist you with the Ethiopian fleet?`
      }
    ]);
  };

  // Simple Markdown Renderer for headers, bolding, and bullet lists
  const renderFormattedMarkdown = (text: string) => {
    const lines = text.split('\n');

    return lines.map((line, idx) => {
      if (line.startsWith('### ')) {
        return (
          <h4 key={idx} className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider mt-2 mb-1 flex items-center space-x-1.5">
            <span>{line.replace('### ', '')}</span>
          </h4>
        );
      }

      // Convert **bold** tags
      const formattedParts = line.split(/(\*\*.*?\*\*)/g).map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-extrabold text-slate-900 dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*')) {
          return (
            <em key={pIdx} className="italic text-slate-600 dark:text-slate-300">
              {part.slice(1, -1)}
            </em>
          );
        }
        return part;
      });

      if (line.startsWith('• ')) {
        return (
          <div key={idx} className="flex items-start space-x-2 my-0.5 pl-1">
            <span className="text-emerald-500 font-bold text-xs select-none">•</span>
            <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {formattedParts}
            </span>
          </div>
        );
      }

      return (
        <p key={idx} className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed my-0.5">
          {formattedParts}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Toggle Action Button (FAB) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 p-3 sm:p-3.5 bg-gradient-to-tr from-emerald-600 via-emerald-700 to-yellow-500 hover:from-emerald-500 hover:to-yellow-400 text-white rounded-2xl shadow-2xl shadow-emerald-600/40 border border-emerald-400/40 transition-all duration-300 flex items-center space-x-2 group hover:scale-105"
        title="Open AeroCopilot AI Assistant"
        aria-label="Open AeroCopilot AI Assistant"
      >
        <div className="relative">
          <Sparkles className="w-5 h-5 animate-pulse" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-yellow-400 border-2 border-slate-900" />
        </div>
        <span className="text-xs font-bold font-mono tracking-wide hidden sm:inline">
          {isOpen ? 'Close Copilot' : 'AeroCopilot AI'}
        </span>
      </button>

      {/* Slide-over Drawer Panel */}
      {isOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 md:w-[420px] bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-xl border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between transition-all duration-300">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-yellow-500 to-red-600 flex items-center justify-center text-white shadow-md ring-1 ring-yellow-400/40">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center space-x-1.5 leading-none">
                  <span>AeroCopilot AI</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/30">
                    OP-v2.4
                  </span>
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-1">
                  Ethiopian MRO Operations Assistant
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={handleClearChat}
                title="Clear Chat History"
                className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close Assistant"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Conversation Message Stream */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';

              return (
                <div
                  key={msg.id}
                  className={`flex items-start space-x-2.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
                >
                  {/* Avatar */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 font-bold ${
                      isUser
                        ? 'bg-blue-600 text-white'
                        : 'bg-emerald-600 text-white shadow'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  {/* Message Container */}
                  <div
                    className={`max-w-[82%] p-3.5 rounded-2xl text-xs space-y-2 transition-all ${
                      isUser
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                        : 'bg-slate-100 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-sm'
                    }`}
                  >
                    {/* Header info for AI messages */}
                    {!isUser && msg.riskBadge && (
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-1.5 mb-1">
                        <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">
                          {msg.relatedTailNumber ? `TARGET: ${msg.relatedTailNumber}` : 'SYSTEM ATTRIBUTION'}
                        </span>
                        <Badge level={msg.riskBadge} size="sm" />
                      </div>
                    )}

                    <div className="space-y-1">
                      {isUser ? <p className="leading-relaxed">{msg.text}</p> : renderFormattedMarkdown(msg.text)}
                    </div>

                    <div className={`text-[9px] font-mono text-right ${isUser ? 'text-blue-100' : 'text-slate-400'}`}>
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Thinking Animated Indicator */}
            {isThinking && (
              <div className="flex items-center space-x-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center space-x-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    AeroCopilot analyzing telemetry...
                  </span>
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Chips & Input Footer */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3">
            {/* Quick Chips Horizontal Scroll */}
            <div className="flex space-x-1.5 overflow-x-auto pb-1 no-scrollbar">
              {QUICK_QUESTIONS.map((q, qIdx) => (
                <button
                  key={qIdx}
                  onClick={() => handleSendMessage(q)}
                  className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-500/10 border border-slate-200 dark:border-slate-700 hover:border-emerald-500/40 text-[10px] font-medium text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 whitespace-nowrap transition-all shadow-sm"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input Box */}
            <div className="relative flex items-center">
              <input
                ref={inputRef}
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask AeroCopilot about ET-ATY, critical risk, RUL..."
                disabled={isThinking}
                className="w-full pl-3.5 pr-10 py-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium shadow-inner"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!inputPrompt.trim() || isThinking}
                className="absolute right-2 p-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-lg transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
