import { AlertCircle, Loader2, Send, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface EstimatorChatDrawerProps {
  open: boolean;
  onClose: () => void;
  contextSummary: string;
  initialPrompt?: string;
}

const STARTER_PROMPTS = [
  'How much extra waste should I add for an uneven concrete slab?',
  'Explain 4/12 vs 6/12 roof pitch for snow drainage.',
  'When should I order ready-mix concrete instead of 80lb bags?',
  'What rebar spacing and edge clearance works for a 24×24 garage?',
];

export function EstimatorChatDrawer({
  open,
  onClose,
  contextSummary,
  initialPrompt,
}: EstimatorChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'I am your construction estimator assistant. Ask about concrete yields, rebar spacing, waste factors, framing layouts, or your active calculation.',
    },
  ]);
  const [input, setInput] = useState('');
  const [model, setModel] = useState<'gemini-helium' | 'gemini-3.5-flash-lite'>('gemini-helium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, loading]);

  useEffect(() => {
    if (open && initialPrompt) {
      setInput(initialPrompt);
    }
  }, [open, initialPrompt]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text }];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          model,
          contextSummary,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not reach the estimator assistant.');
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong while sending your message.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setError(null);
    setMessages([
      {
        role: 'assistant',
        text: 'Conversation cleared. What project dimensions or material questions can I help you estimate?',
      },
    ]);
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Construction Estimator Chat"
        className="relative w-full max-w-md bg-white dark:bg-[#0B1120] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col h-full"
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Estimator Chat
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Multi-turn takeoff & builder Q&A
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear conversation"
              className="p-2 rounded-md text-slate-500 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="p-2 rounded-md text-slate-500 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Mode Toggle */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-[#F8FAFC] dark:bg-[#0F172A] flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Response Mode</span>
          <div className="inline-flex p-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setModel('gemini-helium')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                model === 'gemini-helium'
                  ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => setModel('gemini-3.5-flash-lite')}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                model === 'gemini-3.5-flash-lite'
                  ? 'bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Quick
            </button>
          </div>
        </div>

        {/* Active Context Strip */}
        {contextSummary && (
          <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 bg-amber-50/70 dark:bg-amber-950/20 text-[11px] text-amber-900 dark:text-amber-200 line-clamp-2">
            Context: {contextSummary}
          </div>
        )}

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#EA580C] dark:bg-[#F59E0B] text-white dark:text-[#0B1120] font-medium'
                    : 'bg-slate-100 dark:bg-[#1E293B] text-[#0F172A] dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm bg-slate-100 dark:bg-[#1E293B] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                <Loader2 className="w-4 h-4 animate-spin text-[#EA580C] dark:text-[#F59E0B]" />
                <span>Calculating advice...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-3 flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {messages.length <= 2 && !loading && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Quick questions:
              </p>
              {STARTER_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="block w-full text-left px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 hover:border-[#EA580C] dark:hover:border-[#F59E0B] text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] flex items-end gap-2"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder="Ask about material counts, specs, or waste %..."
            className="flex-1 resize-none rounded-lg border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0F172A] px-3 py-2 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#EA580C] dark:focus:ring-[#F59E0B]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="h-11 w-11 shrink-0 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] dark:bg-[#F59E0B] dark:hover:bg-[#D97706] disabled:opacity-50 text-white dark:text-[#0B1120] inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
