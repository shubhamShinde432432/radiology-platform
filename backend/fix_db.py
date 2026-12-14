from app.database import engine
from sqlalchemy import text

try:
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE patients ADD COLUMN status VARCHAR(30) DEFAULT 'SENT'"))
        conn.execute(text("ALTER TABLE patients ADD COLUMN priority VARCHAR(20) DEFAULT 'ROUTINE'"))
    print("SUCCESS: Columns added successfully.")
except Exception as e:
    print("Error (might already exist):", e)