from app.database import engine
from sqlalchemy import text

try:
    with engine.begin() as conn:
        # Add the missing column
        conn.execute(text("ALTER TABLE radiologists ADD COLUMN signature_url VARCHAR(255);"))
        
        # Update the doctor's details
        conn.execute(text("""
            UPDATE radiologists 
            SET signature_url = 'http://127.0.0.1:8000/uploads/signature.png', 
                registration_number = 'G-73046' 
            WHERE name LIKE '%Swapnil%';
        """))
        
    print("SUCCESS: Column added and Doctor updated.")
except Exception as e:
    print(f"Error: {e}")