import asyncio
import math
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
import os

# Haversine distance formula
def haversine(lat1, lon1, lat2, lon2):
    R = 6371000
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)
    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c

def distance_point_to_segment(px, py, ax, ay, bx, by):
    # This is an approximation since haversine is non-euclidean, but for a 10m classroom, flat earth is fine.
    # Convert lat/lon to meters using local projection
    lat_mid = (ay + by) / 2.0
    m_per_deg_lat = 111320.0
    m_per_deg_lon = 40075000.0 * math.cos(math.radians(lat_mid)) / 360.0
    
    px_m, py_m = px * m_per_deg_lon, py * m_per_deg_lat
    ax_m, ay_m = ax * m_per_deg_lon, ay * m_per_deg_lat
    bx_m, by_m = bx * m_per_deg_lon, by * m_per_deg_lat
    
    l2 = (ax_m - bx_m)**2 + (ay_m - by_m)**2
    if l2 == 0:
        return math.sqrt((px_m - ax_m)**2 + (py_m - ay_m)**2)
    t = max(0, min(1, ((px_m - ax_m)*(bx_m - ax_m) + (py_m - ay_m)*(by_m - ay_m)) / l2))
    proj_x = ax_m + t * (bx_m - ax_m)
    proj_y = ay_m + t * (by_m - ay_m)
    return math.sqrt((px_m - proj_x)**2 + (py_m - proj_y)**2)

def distance_to_polygon(px, py, polygon):
    d_min = float('inf')
    for i in range(len(polygon)):
        p1 = polygon[i]
        p2 = polygon[(i+1)%len(polygon)]
        d = distance_point_to_segment(px, py, p1[0], p1[1], p2[0], p2[1])
        if d < d_min:
            d_min = d
    return d_min

async def main():
    engine = create_async_engine(os.environ.get("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@apas-db:5432/apas_db"))
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        from sqlalchemy import text
        result = await session.execute(text("""
            SELECT 
                r.session_id, r.student_id, r.latitude as s_lat, r.longitude as s_lon, r.distance_from_classroom, r.accuracy, r.marked_at,
                s.front_left_latitude, s.front_left_longitude,
                s.front_right_latitude, s.front_right_longitude,
                s.back_left_latitude, s.back_left_longitude,
                s.back_right_latitude, s.back_right_longitude,
                s.latitude as center_lat, s.longitude as center_lon
            FROM attendance_records r
            JOIN attendance_sessions s ON r.session_id = s.id
            WHERE r.validation_mode = 'FALLBACK_CIRCLE'
        """))
        rows = result.fetchall()
        
        print(f"Found {len(rows)} fallback records.")
        for row in rows:
            print("-" * 40)
            print(f"Session: {row.session_id}")
            print(f"Student: {row.student_id}")
            print(f"Accuracy: {row.accuracy}m")
            print(f"Distance to center (DB): {row.distance_from_classroom}m")
            print(f"Marked At: {row.marked_at}")
            
            # polygon corners
            fl = (row.front_left_longitude, row.front_left_latitude)
            fr = (row.front_right_longitude, row.front_right_latitude)
            br = (row.back_right_longitude, row.back_right_latitude)
            bl = (row.back_left_longitude, row.back_left_latitude)
            polygon = [fl, fr, br, bl]
            
            # center
            center_lat, center_lon = row.center_lat, row.center_lon
            
            # calculate dimensions
            front_width = haversine(fl[1], fl[0], fr[1], fr[0])
            back_width = haversine(bl[1], bl[0], br[1], br[0])
            left_length = haversine(fl[1], fl[0], bl[1], bl[0])
            right_length = haversine(fr[1], fr[0], br[1], br[0])
            
            print(f"Front Width: {front_width:.2f}m")
            print(f"Back Width: {back_width:.2f}m")
            print(f"Left Length: {left_length:.2f}m")
            print(f"Right Length: {right_length:.2f}m")
            
            # Diagonals to check for malformation
            diag1 = haversine(fl[1], fl[0], br[1], br[0])
            diag2 = haversine(fr[1], fr[0], bl[1], bl[0])
            print(f"Diagonal FL-BR: {diag1:.2f}m")
            print(f"Diagonal FR-BL: {diag2:.2f}m")
            
            # Distance from student to polygon edge
            dist_poly = distance_to_polygon(row.s_lon, row.s_lat, polygon)
            print(f"Distance to nearest polygon wall: {dist_poly:.2f}m")
            print(f"Student coords: {row.s_lat}, {row.s_lon}")

if __name__ == "__main__":
    asyncio.run(main())
