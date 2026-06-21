/**
 * MessageBubble.jsx — Renders a single chat message with distinct styling
 * for user vs. assistant messages.
 *
 * User messages appear right-aligned with an accent gradient (plain text).
 * Assistant messages appear left-aligned with a dark glass effect and
 * full markdown rendering (headings, bold, lists, code blocks, emojis).
 */

import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";

export default function MessageBubble({ role, content }) {
  const isUser = role === "user";
  const [visible, setVisible] = useState(false);

  // Trigger the entrance animation after mount
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      className={`message-row ${isUser ? "message-row--user" : "message-row--assistant"} ${visible ? "message-row--visible" : ""}`}
    >
      {/* Avatar icon */}
      {!isUser && (
        <div className="avatar avatar--assistant" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4z"/>
            <path d="M20 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M4 21v-2a4 4 0 0 1 3-3.87"/>
            <circle cx="12" cy="14" r="4"/>
          </svg>
        </div>
      )}

      <div className={`bubble ${isUser ? "bubble--user" : "bubble--assistant"}`}>
        {isUser ? (
          /* User messages: plain text, no markdown needed */
          content.split("\n").map((line, i) => (
            <span key={i}>
              {line}
              {i < content.split("\n").length - 1 && <br />}
            </span>
          ))
        ) : (
          /* Assistant messages: full markdown rendering */
          <div className="markdown-body">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </div>

      {isUser && (
        <div className="avatar avatar--user" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
      )}
    </div>
  );
}
