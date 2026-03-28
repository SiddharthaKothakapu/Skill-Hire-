import sqlite3

def get_db():
    return sqlite3.connect("database.db")

def init_db():
    conn = get_db()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT,
            role     TEXT
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            candidate    TEXT,
            position     TEXT,
            email        TEXT,
            phone        TEXT,
            resume_text  TEXT DEFAULT '',
            decision     TEXT DEFAULT 'pending',
            final_score  REAL DEFAULT 0
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS responses (
            session_id INTEGER,
            bot        TEXT,
            answer     TEXT,
            score      REAL,
            remark     TEXT,
            is_ai      INTEGER DEFAULT 0,
            ai_reason  TEXT    DEFAULT ''
        )
    """)

    conn.commit()

    c.execute("INSERT OR IGNORE INTO users VALUES (?,?,?)", ("hr",   "123", "hr"))
    c.execute("INSERT OR IGNORE INTO users VALUES (?,?,?)", ("user", "123", "applicant"))
    conn.commit()
    conn.close()