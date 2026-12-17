from sqlalchemy import create_engine, text

EXTERNAL_URL = "postgresql://radiology_user:Vfx6BsHmYoV1YD0COCuxYvU6t6dici6D@dpg-dcg3td6tlv9c73co4stg-a.singapore-postgres.render.com/radiology_vszg?sslmode=require"

engine = create_engine(EXTERNAL_URL, future=True)
with engine.connect() as conn:
    conn.execute(text("ALTER TABLE patients ADD COLUMN IF NOT EXISTS body_part VARCHAR(60);"))
    conn.commit()
print("SUCCESS: body_part added to Render patients")
