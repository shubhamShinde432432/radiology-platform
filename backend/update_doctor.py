from app.database import engine
from sqlalchemy import text

try:
    with engine.begin() as conn:
        # Update the doctor's signature and registration
        result = conn.execute(text("""
            UPDATE radiologists 
            SET signature_url = 'http://127.0.0.1:8000/uploads/signature.png', 
                registration_number = 'G-73046' 
            WHERE name LIKE '%Swapnil%';
        """))
        
    print(f"SUCCESS: Doctor updated. Rows affected: {result.rowcount}")
except Exception as e:
    print(f"Error: {e}")