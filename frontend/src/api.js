/**
 * api.js — Fetch wrapper for the Flask backend's /chat endpoint.
 *
 * Centralizes all backend communication in one place so that:
 * 1. Component code stays clean (no fetch() calls scattered around).
 * 2. The backend URL is defined once, not duplicated in every component.
 * 3. Error handling is consistent — network errors, non-200 responses,
 *    and JSON parse failures all get caught and surfaced uniformly.
 */

// In development, the Flask backend runs on port 5000.
// Vite's dev server runs on 5173, so we need the full URL (CORS handles it).
const API_BASE_URL = "http://localhost:5000";

/**
 * Send a user message to the backend and get the assistant's reply.
 *
 * @param {string} sessionId  — UUID identifying this browser tab's conversation
 * @param {string} message    — The user's text input
 * @returns {Promise<string>} — The assistant's reply text
 * @throws {Error}            — With a user-friendly message on any failure
 */
export async function sendMessage(sessionId, message) {
  try {
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        message: message,
      }),
    });

    const data = await response.json();

    // The backend returns {error: "..."} on validation or API failures.
    // We throw so the calling component can catch and display it.
    if (!response.ok) {
      throw new Error(data.error || `Server error (${response.status})`);
    }

    return data.reply;
  } catch (error) {
    // Re-throw backend errors as-is (they already have good messages).
    // Wrap network errors (e.g. backend not running) in a friendly message.
    if (error.message.includes("Failed to fetch") || error.message.includes("NetworkError")) {
      throw new Error(
        "Can't reach the server. Make sure the Flask backend is running on port 5000."
      );
    }
    throw error;
  }
}
