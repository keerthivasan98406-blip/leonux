
import React from 'react';
import { Message, MessageRole } from '../types';

interface MessageItemProps {
  message: Message;
}

export const MessageItem: React.FC<MessageItemProps> = React.memo(({ message }) => {
  const isLeonux = message.role === MessageRole.LEONUX;

  return (
    <div className={`flex w-full mb-6 md:mb-8 group ${isLeonux ? 'justify-start' : 'justify-end'}`}>
      <div className={`flex gap-3 md:gap-4 max-w-full md:max-w-3xl ${isLeonux ? 'flex-row' : 'flex-row-reverse'}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-lg relative overflow-hidden ${
          isLeonux 
            ? 'bg-white border-2 border-emerald-400' 
            : 'bg-white border-2 border-violet-400'
        }`}>
          {isLeonux ? (
            <>
              <div className="absolute inset-0 rounded-full bg-emerald-400 blur-md opacity-40 animate-pulse"></div>
              <img 
                src="/leonux-logo.png" 
                alt="Leonux" 
                className="w-full h-full object-cover rounded-full relative z-10 scale-110"
              />
            </>
          ) : (
            <>
              <div className="absolute inset-0 rounded-full bg-violet-400 blur-md opacity-30"></div>
              <img 
                src="https://i.pinimg.com/736x/c6/87/ac/c687ac9c599804110a216097e2bad94f.jpg" 
                alt="User" 
                className="w-full h-full object-cover rounded-full relative z-10"
              />
            </>
          )}
        </div>

        {/* Message Content */}
        <div className="flex-1 min-w-0">
          {/* Name Label */}
          <div className={`text-xs font-semibold mb-1.5 ${isLeonux ? 'text-emerald-400' : 'text-violet-400'}`}>
            {isLeonux ? 'Leonux AI' : 'You'}
          </div>
          
          {/* Message Bubble */}
          <div className={`relative rounded-2xl px-4 py-3 md:px-5 md:py-3.5 shadow-lg transition-all duration-200 ${
            isLeonux 
              ? 'bg-[#2a2a2a] border border-emerald-500/20 hover:border-emerald-500/40' 
              : 'bg-gradient-to-br from-violet-600 to-purple-700 border border-violet-400/30'
          }`}>
            {/* Corner accent */}
            <div className={`absolute ${isLeonux ? 'left-0 top-0' : 'right-0 top-0'} w-1 h-8 ${
              isLeonux ? 'bg-gradient-to-b from-emerald-400 to-transparent rounded-l-2xl' : 'bg-gradient-to-b from-violet-300 to-transparent rounded-r-2xl'
            }`}></div>
            
            <div className={`text-sm md:text-[15px] leading-6 md:leading-7 break-words whitespace-pre-wrap select-text ${
              isLeonux ? 'text-gray-100' : 'text-white'
            }`} style={{ userSelect: 'text', WebkitUserSelect: 'text' }}>
              {message.content}
              {message.isStreaming && (
                <span className="inline-flex items-center ml-2 gap-0.5">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-100"></span>
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-200"></span>
                </span>
              )}
            </div>

            {/* Copy Button Below Answer - Only for Leonux messages */}
            {isLeonux && !message.isStreaming && (
              <div className="mt-3 flex justify-start gap-2">
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigator.clipboard.writeText(message.content);
                    const btn = e.currentTarget;
                    const originalHTML = btn.innerHTML;
                    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                    setTimeout(() => {
                      btn.innerHTML = originalHTML;
                    }, 2000);
                  }}
                  className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 px-3 py-1.5 rounded-lg text-xs transition-all"
                >
                  <i className="fa-solid fa-copy"></i> Copy
                </button>
              </div>
            )}

            {message.parts?.map((part, idx) => (
              <div key={idx} className="mt-3 md:mt-4 rounded-xl overflow-hidden border border-white/10 shadow-xl">
                {part.image && (
                  <div className="relative group/img">
                    <img src={part.image} alt="Generated" className="w-full h-auto" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity">
                      <button 
                        onClick={() => window.open(part.image, '_blank')} 
                        className="absolute bottom-3 right-3 bg-white/20 backdrop-blur-md hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs text-white transition-all font-medium"
                      >
                        <i className="fa-solid fa-expand mr-1.5"></i> View Full
                      </button>
                    </div>
                  </div>
                )}
                {part.video && (
                  <div className="aspect-video bg-black">
                    <video 
                      src={part.video} 
                      controls 
                      className="w-full h-full"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
          
          {/* Timestamp */}
          <div className={`text-[10px] text-gray-600 mt-1.5 ${isLeonux ? 'text-left' : 'text-right'}`}>
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    </div>
  );
});
