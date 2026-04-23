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
            role TEXT
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS responses (
            session_id INTEGER,
            bot TEXT,
            answer TEXT,
            score INTEGER,
            remark TEXT
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            candidate TEXT,
            position TEXT,
            answer_count INTEGER DEFAULT 0,
            status TEXT DEFAULT 'pending'
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            department TEXT,
            type TEXT,
            location TEXT,
            description TEXT,
            tags TEXT,
            active INTEGER DEFAULT 1
        )
    """)

    conn.commit()
    c.execute("INSERT OR IGNORE INTO users VALUES (?, ?, ?)", ("hr", "123", "hr"))
    c.execute("INSERT OR IGNORE INTO users VALUES (?, ?, ?)", ("user", "123", "applicant"))
    conn.commit()
    conn.close()