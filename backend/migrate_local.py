from sqlalchemy import create_engine, text

LOCAL_URL = "postgresql+psycopg://postgres:Shubham2006@127.0.0.1:5432/radiology_platform"

engine = create_engine(LOCAL_URL, future=True)
with engine.connect() as conn:
    conn.execute(text("ALTER TABLE patients ADD COLUMN IF NOT EXISTS body_part VARCHAR(60);"))
    conn.commit()
print("SUCCESS: body_part added to local patients")