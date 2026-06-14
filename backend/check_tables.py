import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def main():
    engine = create_async_engine('postgresql+asyncpg://neondb_owner:npg_3qIWY0ptRTCZ@ep-red-rice-aog6vgz0-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb', connect_args={'ssl': 'require'})
    async with engine.begin() as conn:
        res = await conn.execute(text("SELECT tablename FROM pg_tables WHERE schemaname = 'public';"))
        print([r[0] for r in res.fetchall()])
    await engine.dispose()

asyncio.run(main())
