from app.database import engine
from sqlalchemy import text

try:
    with engine.begin() as conn:
        # 1. Force the column to be created if it doesn't exist
        print("Checking column...")
        conn.execute(text("ALTER TABLE radiologists ADD COLUMN IF NOT EXISTS signature_url VARCHAR(255);"))
        print("Column checked/created.")
        
        # 2. Update the URL
        print("Updating URLs...")
        conn.execute(text("""
            UPDATE radiologists 
            SET signature_url = 'http://127.0.0.1:8000/signature';
        """))
        print("URLs updated.")
        
    print("SUCCESS: Everything is fixed!")
except Exception as e:
    print(f"Error: {e}")