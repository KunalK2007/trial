import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const AIMentorChatWidget: React.FC<{ projectId?: string }> = ({ projectId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: string, text: string}[]>([]);
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const { i18n } = useTranslation();

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    const newHistory = [...chatHistory, { role: 'user', text: message }];
    setChatHistory(newHistory);
    setMessage('');
    setLoading(true);

    try {
      const preferredLanguage = i18n.language || 'en';
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/bot/chat`, 
        { message, projectId, preferredLanguage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setChatHistory([...newHistory, { role: 'ai', text: res.data.reply }]);
    } catch (error) {
      setChatHistory([...newHistory, { role: 'ai', text: "Sorry, I'm having trouble connecting right now." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleEscalate = async () => {
    if (!projectId) {
      alert("You need to be in a project context to escalate to a human mentor.");
      return;
    }
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/bot/escalate`, 
        { projectId, chatHistory },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Conversation escalated to your mentor workspace.");
      setIsOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {isOpen ? (
        <div className="bg-white dark:bg-gray-800 w-80 h-96 rounded-lg shadow-xl flex flex-col border border-gray-200 dark:border-gray-700">
          <div className="bg-purple-600 text-white p-3 rounded-t-lg flex justify-between items-center">
            <h3 className="font-semibold">AI Mentor</h3>
            <button onClick={() => setIsOpen(false)} className="text-white hover:text-gray-200">&times;</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chatHistory.length === 0 && (
              <p className="text-sm text-gray-500 text-center mt-4">Ask me anything about your project!</p>
            )}
            {chatHistory.map((msg, i) => (
              <div key={i} className={`text-sm p-2 rounded-lg ${msg.role === 'user' ? 'bg-purple-100 text-purple-900 ml-auto max-w-[80%]' : 'bg-gray-100 dark:bg-gray-700 dark:text-white mr-auto max-w-[80%]'}`}>
                {msg.text}
              </div>
            ))}
            {loading && <div className="text-xs text-gray-400 italic">Thinking...</div>}
          </div>
          <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-2">
            <form onSubmit={sendMessage} className="flex space-x-2">
              <input type="text" value={message} onChange={e => setMessage(e.target.value)} className="flex-1 text-sm rounded border-gray-300 dark:bg-gray-700 dark:border-gray-600 dark:text-white px-2 py-1" placeholder="Type a message..." />
              <button type="submit" className="bg-purple-600 text-white px-3 py-1 rounded text-sm hover:bg-purple-700">Send</button>
            </form>
            <button type="button" onClick={handleEscalate} className="w-full text-xs text-red-600 hover:text-red-700 font-medium text-center">
              Escalate to Human Mentor
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setIsOpen(true)} className="bg-purple-600 text-white rounded-full p-4 shadow-lg hover:bg-purple-700 transition">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
        </button>
      )}
    </div>
  );
};

export default AIMentorChatWidget;
