import asyncio
import json
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.services.admin_service import AdminService
from app.core.config import get_settings

async def main():
    settings = get_settings()
    engine = create_async_engine(str(settings.DATABASE_URL).replace('postgresql://', 'postgresql+asyncpg://'))
    Session = async_sessionmaker(engine)
    async with Session() as session:
        res, tot = await AdminService.get_registered_devices(session)
        print(json.dumps(res, default=str))
        print('TOTAL:', tot)

if __name__ == "__main__":
    asyncio.run(main())
