# Cortexa.ai — Chatbot with Memory

A full-stack conversational AI web app that proves a stateless LLM API can hold a coherent multi-turn conversation through server-managed session state.

**Stack:** React (Vite) · Flask · NVIDIA NIM · SQLite

---

## Features

- 🧠 **Persistent Memory** — Conversations are stored in local SQLite (`chat.db`) and survive server restarts.
- 🆔 **Session Identity** — Each browser tab gets a unique UUID, allowing multiple simultaneous conversations.
- ✂️ **Sliding Window Pruning** — Keeps the last 20 messages (always preserving the system prompt) to stay within model context limits.
- 🛡️ **Input Validation** — Rejects empty/whitespace messages before they reach the API.
- ⚠️ **Error Handling** — Friendly error messages for rate limits, auth failures, and timeouts.
- 🎨 **Premium UI** — Dark glassmorphism theme with smooth animations, Markdown rendering, and emoji support.

---

## How to Get Your API Key

To run this app locally, you need a free NVIDIA NIM API key:
1. Go to the home page (https://build.nvidia.com/) and login / sign up.
2. Click on the profile icon at the top right corner.
3. In the drop-down box, click **API Key**.
4. Click **Generate API Key** and copy the API key.
5. In the `backend` folder, create a `.env` file.
6. Copy the code from `.env.example` and paste it into `.env`.
7. In place of `"nvapi-your-key-here"`, paste your copied API key.

---

## Quickstart

### 1. Backend Setup

```bash
cd backend

# Create virtual environment and install dependencies
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Run the Flask server:
```bash
python app.py
```
*(The SQLite database `chat.db` will be created automatically when you send the first message.)*

The Flask API will start on `http://localhost:5000`.

### 2. Frontend Setup

Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```

The React app will start on `http://localhost:5173`.

---

## Memory Exam (Acceptance Test)

1. Send: **"My name is Pavan"** → Expect a short acknowledgment.
2. Send: **"Write a 200-word essay about robotics"** → Expect a long, unrelated response.
3. Send: **"What's my name?"** → Expect **"Pavan"**.

If step 3 fails, the history isn't being persisted — check `backend/chat.db`.

---

## Project Structure

```text
Cortexa/
├── backend/
│   ├── app.py              # Flask routes + NVIDIA NIM integration
│   ├── memory.py           # SQLite-backed session store + prune_history()
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Template for environment variables
└── frontend/
    ├── src/
    │   ├── App.jsx          # Main component (state + session management)
    │   ├── api.js           # Fetch wrapper for /chat endpoint
    │   ├── index.css        # Premium dark theme styles + Markdown CSS
    │   └── components/
    │       ├── ChatWindow.jsx    # Scrollable message container
    │       ├── MessageBubble.jsx # Individual message styling (ReactMarkdown)
    │       └── InputBar.jsx      # Text input + send button
    ├── index.html
    └── package.json
```

---
<img width="940" height="1301" alt="image" src="https://github.com/user-attachments/assets/bc05ca57-a2a6-47e7-9be4-9d8b47aa8bef" />
## Security Notes

- **API keys** are stored only in `.env` (gitignored). They never reach the frontend.
- When sharing this project, share the **Git repo** + `.env.example`. Anyone cloning it will use their own API keys.
