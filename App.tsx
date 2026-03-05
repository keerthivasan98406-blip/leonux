
import React, { useState, useRef, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatContainer } from './components/ChatContainer';
import { Message, MessageRole, AppState, ChatHistoryItem, ChatSession } from './types';
import { chatWithLeonux, generateImageWithLeonux, generateVideoWithLeonux } from './services/geminiService';

// Use the existing global AIStudio type to avoid declaration conflicts
declare global {
  interface Window {
    aistudio: AIStudio;
  }
}

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  
  // Load chat sessions from localStorage
  const loadChatSessions = (): ChatSession[] => {
    try {
      const saved = localStorage.getItem('leonux_chat_sessions');
      if (saved) {
        const sessions = JSON.parse(saved);
        // Auto-delete chats older than 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const filtered = sessions
          .map((s: any) => ({
            ...s,
            createdAt: new Date(s.createdAt),
            updatedAt: new Date(s.updatedAt),
            messages: s.messages.map((m: any) => ({
              ...m,
              timestamp: new Date(m.timestamp)
            }))
          }))
          .filter((s: ChatSession) => new Date(s.updatedAt) >= thirtyDaysAgo);
        
        // Save filtered sessions back
        if (filtered.length !== sessions.length) {
          localStorage.setItem('leonux_chat_sessions', JSON.stringify(filtered));
        }
        
        return filtered;
      }
    } catch (error) {
      console.error('Error loading chat sessions:', error);
    }
    return [];
  };

  const [chatSessions, setChatSessions] = useState<ChatSession[]>(loadChatSessions);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  
  const getWelcomeMessage = (): Message => ({
    id: 'welcome',
    role: MessageRole.LEONUX,
    content: "Leonux Hub Online. Imaging and Motion engines ready. How shall we proceed?",
    timestamp: new Date()
  });

  const [state, setState] = useState<AppState>({
    messages: [getWelcomeMessage()],
    history: [],
    isLoading: false,
    currentInput: ''
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Save current session whenever messages change
  useEffect(() => {
    if (state.messages.length > 1) { // More than just welcome message
      const generateTitle = () => {
        const firstUserMessage = state.messages.find(m => m.role === MessageRole.USER);
        if (firstUserMessage) {
          return firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '');
        }
        return 'New Chat';
      };

      const now = new Date();
      
      if (currentSessionId) {
        // Update existing session
        setChatSessions(prev => {
          const updated = prev.map(session => 
            session.id === currentSessionId
              ? {
                  ...session,
                  messages: state.messages,
                  history: state.history,
                  updatedAt: now
                }
              : session
          );
          localStorage.setItem('leonux_chat_sessions', JSON.stringify(updated));
          return updated;
        });
      } else {
        // Create new session
        const newSession: ChatSession = {
          id: Date.now().toString(),
          title: generateTitle(),
          messages: state.messages,
          history: state.history,
          createdAt: now,
          updatedAt: now
        };
        setCurrentSessionId(newSession.id);
        setChatSessions(prev => {
          const updated = [newSession, ...prev];
          localStorage.setItem('leonux_chat_sessions', JSON.stringify(updated));
          return updated;
        });
      }
    }
  }, [state.messages, state.history]);

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    let hasPlayed = false;
    
    const playMedia = async () => {
      if (hasPlayed) return;
      try {
        if (video && audio) {
          hasPlayed = true;
          await Promise.all([video.play(), audio.play()]);
          video.onended = () => {
            setShowSplash(false);
            audio.pause();
          };
        }
      } catch (error) {
        hasPlayed = false;
        console.log("Autoplay blocked, waiting for user interaction");
      }
    };

    playMedia();

    // Fallback: play on any user interaction
    const handleInteraction = () => {
      if (!hasPlayed && audio && audio.paused) {
        playMedia();
      }
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleInteraction);

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
    };
  }, []);

  const handleNewChat = () => {
    setCurrentSessionId(null);
    setState({
      messages: [getWelcomeMessage()],
      history: [],
      isLoading: false,
      currentInput: ''
    });
  };

  const handleLoadChat = (sessionId: string) => {
    const session = chatSessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionId(sessionId);
      setState({
        messages: session.messages,
        history: session.history,
        isLoading: false,
        currentInput: ''
      });
    }
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [state.messages]);

  const handleSend = async (input: string) => {
    if (!input.trim() || state.isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      content: input,
      timestamp: new Date()
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
      isLoading: true
    }));

    const isVideoRequest = /\b(video|movie|clip|animation|motion|film)\b/i.test(input) && 
                           /\b(create|generate|make|render|draw|imagine)\b/i.test(input);
    
    // More flexible image detection
    const isImageRequest = !isVideoRequest && (
      /\b(image|picture|photo|portrait|artwork|illustration|drawing|painting)\b/i.test(input) ||
      /^(draw|paint|sketch)\b/i.test(input.toLowerCase())
    );

    console.log('Input:', input);
    console.log('Is Image Request:', isImageRequest);

    try {
      if (isVideoRequest) {
        // Check for billing-enabled API key for Veo
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          setState(prev => ({ ...prev, isLoading: false }));
          await window.aistudio.openSelectKey();
          // After returning, try to continue
        }

        const leonuxPlaceholder: Message = {
          id: (Date.now() + 1).toString(),
          role: MessageRole.LEONUX,
          content: "Accessing Motion Sub-routines... Initializing Veo Synthesis.",
          timestamp: new Date(),
          isStreaming: true
        };
        
        setState(prev => ({
          ...prev,
          messages: [...prev.messages, leonuxPlaceholder],
          isLoading: true
        }));

        try {
          const videoUrl = await generateVideoWithLeonux(input, (status) => {
            setState(prev => ({
              ...prev,
              messages: prev.messages.map(m => 
                m.id === leonuxPlaceholder.id ? { ...m, content: status } : m
              )
            }));
          });

          if (videoUrl) {
            setState(prev => ({
              ...prev,
              messages: prev.messages.map(m => 
                m.id === leonuxPlaceholder.id 
                  ? { ...m, content: "Synthesis complete. Motion asset generated:", parts: [{ video: videoUrl }], isStreaming: false }
                  : m
              ),
              isLoading: false
            }));
          } else {
            throw new Error("Generation failed");
          }
        } catch (err: any) {
          if (err.message === "KEY_RESET") {
            await window.aistudio.openSelectKey();
          }
          throw err;
        }

      } else if (isImageRequest) {
        const leonuxPlaceholder: Message = {
          id: (Date.now() + 1).toString(),
          role: MessageRole.LEONUX,
          content: "Generating visual asset...",
          timestamp: new Date(),
          isStreaming: true
        };
        
        setState(prev => ({ ...prev, messages: [...prev.messages, leonuxPlaceholder] }));

        const imageUrl = await generateImageWithLeonux(input);
        console.log('Generated image URL:', imageUrl);
        
        setState(prev => ({
          ...prev,
          messages: prev.messages.map(m => 
            m.id === leonuxPlaceholder.id 
              ? imageUrl 
                ? { ...m, content: "Image generated:", parts: [{ image: imageUrl }], isStreaming: false }
                : { ...m, content: "Image generation failed. Please try again.", isStreaming: false }
              : m
          ),
          isLoading: false
        }));
      } else {
        const leonuxMessageId = (Date.now() + 1).toString();
        setState(prev => ({
          ...prev,
          messages: [...prev.messages, { id: leonuxMessageId, role: MessageRole.LEONUX, content: '', timestamp: new Date(), isStreaming: true }]
        }));

        const finalResponseText = await chatWithLeonux(input, state.history, (fullText) => {
          setState(prev => ({
            ...prev,
            messages: prev.messages.map(m => m.id === leonuxMessageId ? { ...m, content: fullText } : m)
          }));
        });

        const newHistory: ChatHistoryItem[] = [
          ...state.history,
          { role: 'user', parts: [{ text: input }] },
          { role: 'model', parts: [{ text: finalResponseText }] }
        ];

        setState(prev => ({
          ...prev,
          history: newHistory,
          messages: prev.messages.map(m => m.id === leonuxMessageId ? { ...m, isStreaming: false } : m),
          isLoading: false
        }));
      }
    } catch (error) {
      console.error("Leonux System Error:", error);
      
      let errorMessage = "System interruption in Neural Hub. Check connection or project billing for video generation.";
      
      // Handle rate limit errors
      if (error instanceof Error && error.message.includes("429")) {
        errorMessage = "Rate limit exceeded. Please wait a few seconds and try again.";
      } else if (error instanceof Error && error.message.includes("quota")) {
        errorMessage = "API quota exceeded. Please wait a moment or check your API key limits.";
      }
      
      setState(prev => ({
        ...prev,
        isLoading: false,
        messages: [...prev.messages, {
          id: 'error-' + Date.now(),
          role: MessageRole.LEONUX,
          content: errorMessage,
          timestamp: new Date()
        }]
      }));
    }
  };

  return (
    <>
      {showSplash ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
          {/* Background image */}
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: 'url(/splash-bg.png)' }}
          >
            <div className="absolute inset-0 bg-black/20"></div>
          </div>
          {/* Main centered video */}
          <video 
            ref={videoRef}
            className="relative max-w-full max-h-full z-10 rounded-lg shadow-2xl"
            src="/welcome-video.mp4"
            autoPlay
            muted
          />
          {/* Audio for sound effect */}
          <audio 
            ref={audioRef}
            src="/poorartistt-lion-roaring-sound-effect-no-copyright-352860.mp3"
            autoPlay
          />
          <button
            onClick={() => setShowSplash(false)}
            className="absolute bottom-8 right-8 px-6 py-3 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-400 rounded-lg backdrop-blur-sm transition-all duration-300 hover:scale-105 z-20"
          >
            Skip
          </button>
        </div>
      ) : (
        <div className="flex h-screen w-screen overflow-hidden bg-gradient-to-br from-[#1a1a1a] via-[#212121] to-[#1a1a1a] text-gray-100">
          <Sidebar 
            isOpen={isSidebarOpen} 
            setIsOpen={setIsSidebarOpen} 
            onNewChat={handleNewChat}
            onLoadChat={handleLoadChat}
            chatSessions={chatSessions}
            currentSessionId={currentSessionId}
          />
          
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
            {/* Subtle background effects */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl"></div>
              <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl"></div>
            </div>

            {/* Mobile Header */}
            <div className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-emerald-500/10 bg-[#1a1a1a]/80 backdrop-blur-xl relative z-10">
              <button 
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 text-gray-300 hover:text-emerald-400 transition-colors"
              >
                <i className="fa-solid fa-bars text-lg"></i>
              </button>
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
                  <i className="fa-solid fa-sparkles text-white text-xs"></i>
                </div>
                <h1 className="text-sm font-semibold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">Leonux AI</h1>
              </div>
              <div className="w-8"></div>
            </div>

            <ChatContainer 
              messages={state.messages} 
              isLoading={state.isLoading}
              onSend={handleSend}
              chatEndRef={chatEndRef}
            />
          </main>
        </div>
      )}    </>
  );
};

export default App;
