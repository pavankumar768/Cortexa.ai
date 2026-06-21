/**
 * InputBar.jsx — Text input and send button for composing messages.
 *
 * Features:
 * - Disabled while the AI is generating a response (prevents double-sends).
 * - Submits on Enter key (Shift+Enter for new line is not supported here
 *   since the input is a single-line text field — keeps it simple).
 * - Auto-focuses on mount so the user can start typing immediately.
 */

import { useState, useRef, useEffect } from "react";

export default function InputBar({ onSend, isLoading }) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef(null);

  // Auto-focus the input when the component mounts
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Re-focus after loading completes (so user can immediately type again)
  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus();
    }
  }, [isLoading]);

  const handleSubmit = (e) => {
    e.preventDefault();

    const trimmed = inputValue.trim();
    if (!trimmed || isLoading) return;

    onSend(trimmed);
    setInputValue("");
  };

  return (
    <form className="input-bar" onSubmit={handleSubmit} id="input-bar">
      <input
        ref={inputRef}
        type="text"
        className="input-bar__field"
        id="message-input"
        placeholder={isLoading ? "Waiting for response..." : "Type a message..."}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        disabled={isLoading}
        autoComplete="off"
      />
      <button
        type="submit"
        className="input-bar__send"
        id="send-button"
        disabled={isLoading || !inputValue.trim()}
        aria-label="Send message"
      >
        {isLoading ? (
          /* Loading spinner */
          <svg className="spinner" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="12" cy="12" r="10" strokeDasharray="60" strokeDashoffset="15" />
          </svg>
        ) : (
          /* Send arrow icon */
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        )}
      </button>
    </form>
  );
}
