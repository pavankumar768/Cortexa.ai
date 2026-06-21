"""
memory.py — Handles database operations using local SQLite.
This file replaces the Supabase implementation.
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "chat.db")

def get_db():
    """Get a database connection and ensure tables exist."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    
    # Create tables if they don't exist
    conn.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
        )
    ''')
    conn.commit()
    return conn

def get_session_history(session_id):
    """
    Retrieves the chat history for a given session.
    Returns a list of dicts: [{"role": "...", "content": "..."}, ...]
    """
    conn = get_db()
    cursor = conn.execute(
        "SELECT role, content FROM messages WHERE session_id = ? ORDER BY created_at ASC, id ASC",
        (session_id,)
    )
    rows = cursor.fetchall()
    conn.close()
    
    return [{"role": row["role"], "content": row["content"]} for row in rows]

def save_message(session_id, role, content):
    """
    Saves a single message to the database.
    Creates the session if it doesn't exist.
    """
    conn = get_db()
    
    # Ensure session exists
    conn.execute(
        "INSERT OR IGNORE INTO sessions (id) VALUES (?)",
        (session_id,)
    )
    
    # Save message
    conn.execute(
        "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
        (session_id, role, content)
    )
    conn.commit()
    conn.close()

def prune_history(history, max_messages=20, system_prompt=None):
    """
    Limits the history length to stay within LLM context windows,
    always keeping the system prompt at the beginning if provided.
    
    Args:
        history (list): The list of message dicts.
        max_messages (int): Maximum number of messages to keep (excluding system prompt).
        system_prompt (dict, optional): The system prompt dict to inject at index 0.
        
    Returns:
        list: The pruned history ready for the LLM.
    """
    # Exclude any existing system prompts from the raw history
    filtered = [m for m in history if m["role"] != "system"]
    
    # Keep only the last `max_messages`
    pruned = filtered[-max_messages:]
    
    # Prepend the system prompt if provided
    if system_prompt:
        pruned.insert(0, system_prompt)
        
    return pruned
