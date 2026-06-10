import asyncio
from sqlalchemy import select
from app.db.engine import async_session
from app.models.classroom import Classroom
from app.services.attendance_service import AttendanceService

async def verify():
    async with async_session() as db:
        result = await db.execute(select(Classroom).where(Classroom.name == "11"))
        existing = result.scalar_one_or_none()
        if not existing:
            print("Classroom not found!")
            return

        print(f"Stored LF: Lat {existing.front_left_latitude}, Lon {existing.front_left_longitude}")
        print(f"Stored RF: Lat {existing.front_right_latitude}, Lon {existing.front_right_longitude}")
        print(f"Stored LB: Lat {existing.back_left_latitude}, Lon {existing.back_left_longitude}")
        print(f"Stored RB: Lat {existing.back_right_latitude}, Lon {existing.back_right_longitude}")

        polygon = [
            (existing.front_left_longitude, existing.front_left_latitude),
            (existing.front_right_longitude, existing.front_right_latitude),
            (existing.back_right_longitude, existing.back_right_latitude),
            (existing.back_left_longitude, existing.back_left_latitude),
        ]
        
        cent_lat = existing.center_latitude
        cent_lon = existing.center_longitude

        # 1. Polygon Convexity
        def cross_product(o, a, b):
            return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

        signs = []
        for i in range(4):
            o = polygon[i]
            a = polygon[(i + 1) % 4]
            b = polygon[(i + 2) % 4]
            cp = cross_product(o, a, b)
            if cp > 0:
                signs.append(1)
            elif cp < 0:
                signs.append(-1)
        
        is_convex = len(set(signs)) == 1
        print(f"Polygon Convexity: {is_convex}")
        print(f"Polygon Self-Intersecting: {not is_convex}")
        print(f"Polygon Winding Order: {'Counter-Clockwise' if sum(signs) > 0 else 'Clockwise'}")
        
        # 2. Centroid Containment
        geom_cent_lon = sum(p[0] for p in polygon) / 4.0
        geom_cent_lat = sum(p[1] for p in polygon) / 4.0
        
        geom_inside = AttendanceService._is_point_in_polygon(geom_cent_lon, geom_cent_lat, polygon)
        stored_inside = AttendanceService._is_point_in_polygon(cent_lon, cent_lat, polygon)
        
        print(f"Geometric Centroid Location: Lat {geom_cent_lat:.6f}, Lon {geom_cent_lon:.6f}")
        print(f"Stored Classroom Center Location: Lat {cent_lat:.6f}, Lon {cent_lon:.6f}")
        
        print(f"Geometric Centroid inside polygon: {geom_inside}")
        print(f"Stored Center inside polygon: {stored_inside}")
        print(f"STRICT_POLYGON_MODE would accept point located at centroid: {stored_inside}")
        
        # 3. SQL Select Area 
        # (A rough check just for output completeness)
        print(f"Stored Radius: {existing.radius_meters}")

if __name__ == "__main__":
    asyncio.run(verify())
