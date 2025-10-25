import { useEffect, useRef, useState } from 'react';
import { connectWS } from './ws';

export default function App() {
    const timer = useRef(null);
    const socket = useRef(null);
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);
    const [userName, setUserName] = useState('');
    const [showNamePopup, setShowNamePopup] = useState(true);
    const [inputName, setInputName] = useState('');
    const [typers, setTypers] = useState([]);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [darkMode, setDarkMode] = useState(false);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
        }
    }, [text]);

    useEffect(() => {
        socket.current = connectWS();

        socket.current.on('connect', () => {
            socket.current.on('roomNotice', (userName) => {
                // Add system message for user join
                const systemMsg = {
                    id: Date.now(),
                    type: 'system',
                    text: `${userName} joined the chat`,
                    ts: Date.now(),
                };
                setMessages(prev => [...prev, systemMsg]);
            });

            socket.current.on('userLeft', (userName) => {
                // Add system message for user leave
                const systemMsg = {
                    id: Date.now(),
                    type: 'system',
                    text: `${userName} left the chat`,
                    ts: Date.now(),
                };
                setMessages(prev => [...prev, systemMsg]);
            });

            socket.current.on('chatMessage', (msg) => {
                setMessages((prev) => [...prev, msg]);
            });

            socket.current.on('typing', (userName) => {
                setTypers((prev) => {
                    const isExist = prev.find((typer) => typer === userName);
                    if (!isExist) {
                        return [...prev, userName];
                    }
                    return prev;
                });
            });

            socket.current.on('stopTyping', (userName) => {
                setTypers((prev) => prev.filter((typer) => typer !== userName));
            });
        });

        return () => {
            socket.current.off('roomNotice');
            socket.current.off('userLeft');
            socket.current.off('chatMessage');
            socket.current.off('typing');
            socket.current.off('stopTyping');
        };
    }, []);

    useEffect(() => {
        if (text) {
            socket.current.emit('typing', userName);
            clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => {
            socket.current.emit('stopTyping', userName);
        }, 1000);

        return () => {
            clearTimeout(timer.current);
        };
    }, [text, userName]);

    // Apply dark mode class to body
    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [darkMode]);

    // FORMAT TIMESTAMP TO HH:MM FOR MESSAGES
    function formatTime(ts) {
        const d = new Date(ts);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${hh}:${mm}`;
    }

    // SUBMIT NAME TO GET STARTED
    function handleNameSubmit(e) {
        e.preventDefault();
        const trimmed = inputName.trim();
        if (!trimmed) return;

        // join room
        socket.current.emit('joinRoom', trimmed);

        setUserName(trimmed);
        setShowNamePopup(false);
    }

    // SEND MESSAGE FUNCTION
    function sendMessage() {
        const t = text.trim();
        if (!t) return;

        // USER MESSAGE
        const msg = {
            id: Date.now(),
            sender: userName,
            text: t,
            ts: Date.now(),
        };
        setMessages((m) => [...m, msg]);

        // emit
        socket.current.emit('chatMessage', msg);

        setText('');
    }

    // HANDLE ENTER KEY TO SEND MESSAGE
    function handleKeyDown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4 font-inter transition-colors duration-200">
            {/* ENTER YOUR NAME TO START CHATTING */}
            {showNamePopup && (
                <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8 transform transition-all duration-300 scale-100">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome to Chat</h1>
                            <p className="text-gray-500 dark:text-gray-400 mt-2">
                                Enter your name to start chatting with others
                            </p>
                        </div>
                        <form onSubmit={handleNameSubmit} className="space-y-4">
                            <div>
                                <input
                                    autoFocus
                                    value={inputName}
                                    onChange={(e) => setInputName(e.target.value)}
                                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all duration-200"
                                    placeholder="Your name (e.g. John Doe)"
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full py-3 px-4 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl transition-all duration-200 transform hover:scale-105 focus:scale-105 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-50">
                                Start Chatting
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* CHAT WINDOW */}
            {!showNamePopup && (
                <div className="w-full max-w-4xl h-[90vh] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200">
                    {/* CHAT HEADER */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                    G
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 border-2 border-white dark:border-gray-800 rounded-full"></div>
                            </div>
                            <div className="flex-1">
                                <div className="text-lg font-semibold text-gray-900 dark:text-white">
                                    Group Chat
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {typers.length > 0 ? (
                                        <div className="flex items-center gap-1">
                                            <div className="flex space-x-1">
                                                <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce"></div>
                                                <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                                <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                            </div>
                                            <span>{typers.join(', ')} {typers.length === 1 ? 'is' : 'are'} typing...</span>
                                        </div>
                                    ) : (
                                        'Online • 5 members'
                                    )}
                                </div>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-4">
                            <div className="text-sm text-gray-500 dark:text-gray-400 hidden sm:block">
                                Signed in as{' '}
                                <span className="font-semibold text-gray-900 dark:text-white capitalize">
                                    {userName}
                                </span>
                            </div>
                            
                            {/* Dark Mode Toggle */}
                            <button
                                onClick={() => setDarkMode(!darkMode)}
                                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors duration-200"
                            >
                                {darkMode ? (
                                    <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* CHAT MESSAGE LIST */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
                        {messages.map((m) => {
                            const mine = m.sender === userName;
                            const isSystem = m.type === 'system';
                            
                            if (isSystem) {
                                return (
                                    <div key={m.id} className="flex justify-center">
                                        <div className="bg-gray-200 dark:bg-gray-700 px-4 py-2 rounded-full">
                                            <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                                                {m.text}
                                            </span>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={m.id}
                                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                                    <div
                                        className={`max-w-[70%] p-4 rounded-2xl shadow-sm transition-all duration-200 ${
                                            mine
                                                ? 'bg-green-500 text-white rounded-br-md'
                                                : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-bl-md'
                                        }`}>
                                        {!mine && (
                                            <div className="text-xs font-semibold mb-1 text-gray-600 dark:text-gray-300 capitalize">
                                                {m.sender}
                                            </div>
                                        )}
                                        <div className={`break-words whitespace-pre-wrap leading-relaxed ${
                                            mine ? 'text-white' : 'text-gray-900 dark:text-white'
                                        }`}>
                                            {m.text}
                                        </div>
                                        <div className={`flex justify-end items-center mt-2 ${
                                            mine ? 'text-green-100' : 'text-gray-500 dark:text-gray-400'
                                        }`}>
                                            <div className="text-xs">
                                                {formatTime(m.ts)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* CHAT INPUT */}
                    <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                        <div className="flex items-end gap-3">
                            <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-2xl transition-all duration-200 focus-within:ring-2 focus-within:ring-green-500 focus-within:bg-white dark:focus-within:bg-gray-600">
                                <textarea
                                    ref={textareaRef}
                                    rows={1}
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Type a message..."
                                    className="w-full resize-none px-4 py-3 bg-transparent text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 outline-none text-sm max-h-32"
                                />
                            </div>
                            <button
                                onClick={sendMessage}
                                disabled={!text.trim()}
                                className={`p-3 rounded-full transition-all duration-200 transform ${
                                    text.trim() 
                                        ? 'bg-green-500 hover:bg-green-600 hover:scale-105 shadow-lg' 
                                        : 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed'
                                }`}>
                                <svg 
                                    className={`w-5 h-5 ${text.trim() ? 'text-white' : 'text-gray-500'}`} 
                                    fill="none" 
                                    stroke="currentColor" 
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}