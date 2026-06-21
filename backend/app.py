"""
app.py — Flask REST API for Chatbot with Memory.

This is the main entry point. It handles:
1. Input validation (reject empty messages before they waste an API call)
2. Session management (create/lookup via Supabase)
3. History assembly + pruning (delegate to memory.py)
4. LLM calls via NVIDIA NIM's OpenAI-compatible endpoint
5. Error handling (return human-readable errors, never raw stack traces)

The NVIDIA NIM API uses the exact same protocol as OpenAI's Chat Completions,
so we use the standard `openai` Python SDK — just with a different base_url.
This means switching back to OpenAI later is a one-line change.
"""

import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from openai import OpenAI, APIError, APITimeoutError, RateLimitError, AuthenticationError
from memory import get_session_history, save_message, prune_history

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
# Load .env BEFORE accessing any env vars
load_dotenv()

app = Flask(__name__)

# Allow the React dev server (typically localhost:5173) to call this API.
# In production you'd restrict this to your actual domain.
CORS(app)

# Verify API key exists
nvidia_api_key = os.getenv("NVIDIA_API_KEY")
if not nvidia_api_key or "your-key-here" in nvidia_api_key:
    raise ValueError("Missing NVIDIA_API_KEY. Check your .env file.")

# Initialize OpenAI client pointing to NVIDIA NIM
client = OpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=nvidia_api_key
)

MODEL_NAME = os.environ.get("MODEL_NAME", "meta/llama-3.3-70b-instruct")

# System prompt: defines the assistant's personality.
# Kept here (not in memory.py) because it's a product decision, not a storage concern.
SYSTEM_PROMPT = {
    "role": "system",
    "content": (
        "You are a helpful, friendly AI assistant. You remember everything "
        "the user has told you in this conversation and refer back to it "
        "when relevant. Keep your responses concise but thorough.\n\n"
        "Formatting guidelines:\n"
        "- Use emojis naturally to make responses friendly and scannable "
        "(e.g. 📌 for key points, ✅ for steps, 💡 for tips, 🎯 for goals, "
        "⚠️ for warnings, 🔥 for emphasis).\n"
        "- Use markdown formatting: **bold** for emphasis, headings (###) "
        "for sections, bullet lists for multiple points, and `code` for "
        "technical terms.\n"
        "- Keep paragraphs short (2-3 sentences max).\n"
        "- Start responses with a relevant emoji.\n"
        "- Be warm and conversational, not robotic."
    ),
}


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/chat", methods=["POST"])
def chat():
    """
    Handle a single chat turn.

    Expected JSON body:
        { "session_id": "uuid-string", "message": "user's text" }

    Returns:
        { "reply": "assistant's response" }
    or on error:
        { "error": "human-readable explanation" }
    """
    data = request.get_json(silent=True)

    # --- Guard: malformed or missing JSON body ---
    if not data:
        return jsonify({"error": "Request body must be valid JSON."}), 400

    session_id = data.get("session_id", "").strip()
    user_message = data.get("message", "").strip()

    # --- Guard: empty message ---
    # Reject before doing any work. An empty string would waste an API call
    # and confuse the model (it might hallucinate a user question).
    if not user_message:
        return jsonify({"error": "Message cannot be empty."}), 400

    # --- Guard: missing session_id ---
    # If the frontend forgot to send one (bug), generate a fresh session
    # rather than crashing. The user just won't have persistent history.
    if not session_id:
        import uuid
        session_id = str(uuid.uuid4())

    try:
        # Step 2: Fetch existing conversation history from the database
        history = get_session_history(session_id)
        
        # 4. Append the new user message
        history.append({"role": "user", "content": user_message})
        
        # 5. Prune history to avoid context limits, injecting the system prompt
        pruned_history = prune_history(
            history,
            max_messages=20,
            system_prompt=SYSTEM_PROMPT
        )
        
        # 6. Call the NVIDIA NIM API
        response = client.chat.completions.create(
            model=MODEL_NAME,
            messages=pruned_history,
            temperature=0.7,
            max_tokens=1024,
        )
        
        assistant_message = response.choices[0].message.content

        # 7. Save both messages to the database asynchronously-ish
        # In a real app, you might do this in a background task
        save_message(session_id, "user", user_message)
        save_message(session_id, "assistant", assistant_message)

        return jsonify({"reply": assistant_message})

    # --- Error handling: catch specific API errors and return friendly messages ---
    except RateLimitError:
        return jsonify({
            "error": "The AI service is busy right now (rate limited). Please wait a moment and try again."
        }), 429

    except AuthenticationError:
        return jsonify({
            "error": "Invalid API key. Please check your NVIDIA_API_KEY in the .env file."
        }), 401

    except APITimeoutError:
        return jsonify({
            "error": "The AI service took too long to respond. Please try again."
        }), 504

    except APIError as e:
        # Catch-all for other OpenAI/NIM API errors
        return jsonify({
            "error": f"AI service error: {str(e)}"
        }), 502

    except Exception as e:
        # Last resort: catch unexpected errors so the frontend never sees
        # a raw HTML error page or Python traceback.
        app.logger.error(f"Unexpected error in /chat: {e}", exc_info=True)
        return jsonify({
            "error": "Something went wrong on our end. Please try again."
        }), 500


@app.route("/health", methods=["GET"])
def health():
    """Simple health check endpoint for monitoring."""
    return jsonify({"status": "ok"})


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    # debug=True gives auto-reload during development.
    # In production, use a proper WSGI server like gunicorn.
    app.run(debug=True, port=5000)
