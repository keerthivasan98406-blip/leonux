import React from 'react';
import { ChatSession } from '../types';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onNewChat: () => void;
  onLoadChat: (sessionId: string) => void;
  chatSessions: ChatSession[];
  currentSessionId: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen, 
  setIsOpen, 
  onNewChat, 
  onLoadChat, 
  chatSessions,
  currentSessionId 
}) => {
  // Group chats by date
  const groupChatsByDate = () => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const lastWeek = new Date(today);
    lastWeek.setDate(lastWeek.getDate() - 7);
    const lastMonth = new Date(today);
    lastMonth.setDate(lastMonth.getDate() - 30);

    const groups: { [key: string]: ChatSession[] } = {
      'Today': [],
      'Yesterday': [],
      'Previous 7 Days': [],
      'Previous 30 Days': []
    };

    chatSessions.forEach(session => {
      const sessionDate = new Date(session.updatedAt);
      if (sessionDate >= today) {
        groups['Today'].push(session);
      } else if (sessionDate >= yesterday) {
        groups['Yesterday'].push(session);
      } else if (sessionDate >= lastWeek) {
        groups['Previous 7 Days'].push(session);
      } else if (sessionDate >= lastMonth) {
        groups['Previous 30 Days'].push(session);
      }
    });

    return groups;
  };

  const groupedChats = groupChatsByDate();

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:relative inset-y-0 left-0 w-64 flex-shrink-0 bg-[#171717] z-50 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex-1 overflow-y-auto p-2">
          {/* New Chat Button */}
          <button 
            onClick={() => {
              onNewChat();
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 mb-2 text-sm text-white hover:bg-[#212121] rounded-lg transition-colors"
          >
            <i className="fa-solid fa-plus text-base"></i>
            <span>New chat</span>
          </button>

          {/* Chat History */}
          <div className="mt-4">
            {Object.entries(groupedChats).map(([groupName, sessions]) => (
              sessions.length > 0 && (
                <div key={groupName} className="mb-4">
                  <h3 className="px-3 py-2 text-xs text-gray-500 font-medium">{groupName}</h3>
                  <div className="space-y-1">
                    {sessions.map(session => (
                      <button
                        key={session.id}
                        onClick={() => {
                          onLoadChat(session.id);
                          setIsOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2.5 text-sm rounded-lg transition-colors truncate group flex items-center justify-between ${
                          currentSessionId === session.id 
                            ? 'bg-[#212121] text-white' 
                            : 'text-gray-300 hover:bg-[#212121]'
                        }`}
                      >
                        <span className="truncate flex-1">{session.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            ))}
          </div>
        </div>

        {/* Bottom Section */}
        <div className="flex-shrink-0 p-2 border-t border-white/10">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-300 hover:bg-[#212121] rounded-lg transition-colors mb-1">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center text-xs text-white font-bold flex-shrink-0">
              K
            </div>
            <div className="flex-1 text-left min-w-0">
              <div className="text-sm truncate">Keerthivasan A</div>
              <div className="text-xs text-gray-500">Free</div>
            </div>
          </button>
          <button className="w-full px-3 py-2.5 text-sm text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors font-medium">
            Upgrade
          </button>
        </div>
      </aside>
    </>
  );
};