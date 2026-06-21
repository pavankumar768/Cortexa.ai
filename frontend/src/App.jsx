/**
 * App.jsx — Root component for the Chatbot with Memory.
 *
 * Responsibilities:
 * 1. Generate and persist a session_id in localStorage so the backend
 *    can track this browser tab's conversation across page refreshes.
 * 2. Manage the messages array (local state mirrors what's in Supabase).
 * 3. Handle the send flow: optimistic UI update → API call → response update.
 * 4. Provide a "New Conversation" button that clears the session.
 */

import { useState, useCallback } from "react";
import ChatWindow from "./components/ChatWindow";
import InputBar from "./components/InputBar";
import { sendMessage } from "./api";

// ---------------------------------------------------------------------------
// Session ID management
// ---------------------------------------------------------------------------

/**
 * Get or create a session ID.
 *
 * Uses localStorage so the same tab keeps the same session across refreshes.
 * Each new tab (or "New Conversation" click) gets a fresh UUID, which maps
 * to a separate conversation history in Supabase.
 */
function getOrCreateSessionId() {
  let sessionId = localStorage.getItem("chatbot_session_id");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem("chatbot_session_id", sessionId);
  }
  return sessionId;
}

// ---------------------------------------------------------------------------
// App component
// ---------------------------------------------------------------------------

export default function App() {
  const [sessionId, setSessionId] = useState(getOrCreateSessionId);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Handle sending a message.
   *
   * Flow:
   * 1. Immediately show the user's message in the UI (optimistic update).
   * 2. Call the backend API.
   * 3. On success: append the assistant's reply.
   * 4. On failure: show an error toast instead of crashing.
   */
  const handleSend = useCallback(
    async (text) => {
      // Clear any previous error when the user sends a new message
      setError(null);

      // Optimistic UI: show the user's message instantly
      const userMessage = { role: "user", content: text };
      setMessages((prev) => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const reply = await sendMessage(sessionId, text);
        const assistantMessage = { role: "assistant", content: reply };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId]
  );

  /**
   * Start a brand-new conversation.
   *
   * Clears the local state and generates a fresh session_id.
   * The old conversation is still in Supabase (not deleted) — the user
   * just won't see it anymore because they have a new session_id.
   */
  const handleNewConversation = () => {
    const newId = crypto.randomUUID();
    localStorage.setItem("chatbot_session_id", newId);
    setSessionId(newId);
    setMessages([]);
    setError(null);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header" id="app-header">
        <div className="header__brand">
          <div className="header__logo" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div>
            <h1 className="header__title">Cortexa.ai</h1>
            <p className="header__subtitle">Powered by Cortexa.ai</p>
          </div>
        </div>
        <button
          className="header__new-chat"
          id="new-conversation-button"
          onClick={handleNewConversation}
          title="Start a new conversation"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Chat
        </button>
      </header>

      {/* Error banner */}
      {error && (
        <div className="error-banner" id="error-banner" role="alert">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="15" y1="9" x2="9" y2="15"/>
            <line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
          <span>{error}</span>
          <button
            className="error-banner__dismiss"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {/* Chat area */}
      <ChatWindow messages={messages} isLoading={isLoading} />

      {/* Input */}
      <InputBar onSend={handleSend} isLoading={isLoading} />
    </div>
  );
}
