import asyncio
from app.db.engine import engine
from sqlalchemy import text

async def main():
    async with engine.begin() as conn:
        print('---Admins---')
        print((await conn.execute(text('SELECT force_password_change, count(*) FROM admins GROUP BY force_password_change'))).fetchall())
        print('---Faculty---')
        print((await conn.execute(text('SELECT force_password_change, count(*) FROM faculty GROUP BY force_password_change'))).fetchall())
        print('---Students---')
        print((await conn.execute(text('SELECT force_password_change, count(*) FROM students GROUP BY force_password_change'))).fetchall())

if __name__ == "__main__":
    asyncio.run(main())
