import { MessageSquarePlus, MoreHorizontal, Settings, Trash2 } from "lucide-react";

import type { Conversation } from "../types/voice";

interface Props {
  conversations: Conversation[];
  activeId?: string;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onSettings: () => void;
}

export function ConversationSidebar({
  conversations, activeId, onNew, onOpen, onDelete, onSettings,
}: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">V</div>
        <span>Voice AI</span>
      </div>
      <button className="new-chat" onClick={onNew}>
        <MessageSquarePlus size={18} />
        <span>New conversation</span>
      </button>
      <nav className="history" aria-label="Conversation history">
        <p className="history-label">Recent</p>
        {conversations.map((item) => (
          <div className={`history-row ${activeId === item.id ? "active" : ""}`} key={item.id}>
            <button className="history-item" onClick={() => onOpen(item.id)}>
              {item.title}
            </button>
            <button className="delete-item" aria-label="Delete conversation" onClick={() => onDelete(item.id)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <button onClick={onSettings}><Settings size={18} /><span>Settings</span></button>
        <div className="profile">
          <div className="avatar">JD</div>
          <div><strong>Guest user</strong><small>Local session</small></div>
          <MoreHorizontal size={18} />
        </div>
      </div>
    </aside>
  );
}
