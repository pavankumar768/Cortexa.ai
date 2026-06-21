/**
 * ChatWindow.jsx — Scrollable container that displays the conversation.
 *
 * Key behavior: auto-scrolls to the bottom whenever new messages arrive,
 * so the user always sees the latest response without manual scrolling.
 * Uses a ref on an invisible "anchor" div at the bottom of the list.
 */

import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

export default function ChatWindow({ messages, isLoading }) {
  const bottomRef = useRef(null);

  // Scroll to bottom whenever messages change or loading state changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  return (
    <div className="chat-window" id="chat-window">
      {/* Empty state: shown when there are no messages yet */}
      {messages.length === 0 && !isLoading && (
        <div className="empty-state">
          <div className="empty-state__icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <h2 className="empty-state__title">Welcome to Cortexa.ai</h2>
          <p className="empty-state__subtitle">
            Send a message to begin chatting. I'll remember everything you tell me in this session.
          </p>
        </div>
      )}

      {/* Message list: skip system messages (they're for the AI, not the user) */}
      {messages
        .filter((msg) => msg.role !== "system")
        .map((msg, index) => (
          <MessageBubble key={index} role={msg.role} content={msg.content} />
        ))}

      {/* Typing indicator: shown while waiting for the AI's response */}
      {isLoading && (
        <div className="message-row message-row--assistant message-row--visible">
          <div className="avatar avatar--assistant" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"/>
              <path d="M20 21v-2a4 4 0 0 0-3-3.87"/>
              <path d="M4 21v-2a4 4 0 0 1 3-3.87"/>
              <circle cx="12" cy="14" r="4"/>
            </svg>
          </div>
          <div className="bubble bubble--assistant typing-indicator">
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
        </div>
      )}

      {/* Invisible anchor: scrollIntoView targets this element */}
      <div ref={bottomRef} />
    </div>
  );
}
