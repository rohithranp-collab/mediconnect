import { BookOpen, MessageSquare, Plus, Trash2, X } from 'lucide-react';

export default function ChatSidebar({
  conversations,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClearCurrentChat,
  approvedSubjects = [],
  onCloseMobile,
}) {
  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile?.();
          }}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold px-3.5 py-2.5 text-xs shadow-xs transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </button>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100"
            aria-label="Close conversation history"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Conversation History */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        <div className="px-2 pb-1 flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Conversation History
          </span>
          <button
            type="button"
            onClick={onClearCurrentChat}
            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 transition-colors"
          >
            Clear Chat
          </button>
        </div>

        {conversations.length === 0 ? (
          <p className="text-xs text-slate-400 px-2 py-4">
            No conversations yet. Start asking Healthcare!
          </p>
        ) : (
          conversations.map((chat) => {
            const active = chat.id === activeChatId;
            return (
              <div
                key={chat.id}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition-all cursor-pointer ${
                  active
                    ? 'bg-teal-50 text-teal-900 border border-teal-200 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 border border-transparent'
                }`}
                onClick={() => {
                  onSelectChat(chat.id);
                  onCloseMobile?.();
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onSelectChat(chat.id);
                    onCloseMobile?.();
                  }
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-teal-600' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{chat.title || 'New Conversation'}</span>
                </div>

                {conversations.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChat(chat.id);
                    }}
                    title="Delete conversation"
                    className="opacity-60 group-hover:opacity-100 p-1 rounded-md hover:bg-rose-100 hover:text-rose-600 transition-colors shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Approved Knowledge Base Subjects */}
      {approvedSubjects.length > 0 && (
        <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-teal-600" />
            Approved Education Base
          </p>
          <div className="flex flex-wrap gap-1">
            {approvedSubjects.map((sub) => (
              <span
                key={sub}
                className="text-[10px] font-medium rounded-md bg-white border border-slate-200 px-2 py-0.5 text-slate-600"
              >
                {sub}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
