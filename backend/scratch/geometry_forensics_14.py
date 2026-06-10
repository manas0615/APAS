"""
Classroom 14 — Geometry Forensics
Validates polygon properties and simulates APAS check_geofence() logic.
"""

import math

# ── Database coordinates (exact from seed) ──────────
FL = (18.520889, 73.839301)  # Front-Left  (lat, lon)
FR = (18.520797, 73.839348)  # Front-Right
BR = (18.520758, 73.839209)  # Back-Right
BL = (18.520785, 73.839214)  # Back-Left

CENTER = (18.5208073, 73.8392680)
RADIUS = 20

# APAS polygon order: FL → FR → BR → BL (as longitude, latitude)
polygon_lonlat = [
    (FL[1], FL[0]),  # Front-Left
    (FR[1], FR[0]),  # Front-Right
    (BR[1], BR[0]),  # Back-Right
    (BL[1], BL[0]),  # Back-Left
]

print("=" * 60)
print("CLASSROOM 14 — GEOMETRY FORENSICS REPORT")
print("=" * 60)

# ── 1. Polygon Vertices ──────────────────────────────
print("\n1. POLYGON VERTICES (APAS order: FL → FR → BR → BL)")
labels = ["Front-Left", "Front-Right", "Back-Right", "Back-Left"]
coords = [FL, FR, BR, BL]
for label, (lat, lon) in zip(labels, coords):
    print(f"   {label:>12}: ({lat:.6f}, {lon:.6f})")

# ── 2. Cross product for convexity check ─────────────
print("\n2. CONVEXITY CHECK")
def cross_product_2d(o, a, b):
    """Cross product of vectors OA and OB."""
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

n = len(polygon_lonlat)
cross_products = []
for i in range(n):
    o = polygon_lonlat[i]
    a = polygon_lonlat[(i + 1) % n]
    b = polygon_lonlat[(i + 2) % n]
    cp = cross_product_2d(o, a, b)
    cross_products.append(cp)
    print(f"   Cross product at vertex {i} ({labels[i]}): {cp:.12f}")

all_positive = all(cp > 0 for cp in cross_products)
all_negative = all(cp < 0 for cp in cross_products)
is_convex = all_positive or all_negative
print(f"   Convex: {is_convex}")

# ── 3. Self-intersection check ───────────────────────
print("\n3. SELF-INTERSECTION CHECK")
def segments_intersect(p1, p2, p3, p4):
    """Check if line segment p1-p2 intersects p3-p4."""
    def ccw(A, B, C):
        return (C[1]-A[1]) * (B[0]-A[0]) > (B[1]-A[1]) * (C[0]-A[0])
    return (ccw(p1,p3,p4) != ccw(p2,p3,p4)) and (ccw(p1,p2,p3) != ccw(p1,p2,p4))

# Check non-adjacent edges
edges = [(polygon_lonlat[i], polygon_lonlat[(i+1) % n]) for i in range(n)]
has_intersection = False
for i in range(n):
    for j in range(i + 2, n):
        if i == 0 and j == n - 1:
            continue  # Adjacent edges (wrap-around)
        if segments_intersect(edges[i][0], edges[i][1], edges[j][0], edges[j][1]):
            has_intersection = True
            print(f"   INTERSECTION: edge {i}-{(i+1)%n} × edge {j}-{(j+1)%n}")
if not has_intersection:
    print("   No self-intersections detected ✓")

# ── 4. Winding direction ─────────────────────────────
print("\n4. WINDING DIRECTION")
signed_area = 0
for i in range(n):
    x1, y1 = polygon_lonlat[i]
    x2, y2 = polygon_lonlat[(i + 1) % n]
    signed_area += (x1 * y2 - x2 * y1)
signed_area /= 2.0
winding = "COUNTER-CLOCKWISE (CCW)" if signed_area > 0 else "CLOCKWISE (CW)"
print(f"   Signed area (lon/lat space): {signed_area:.12f}")
print(f"   Winding direction: {winding}")

# ── 5. Polygon area in square meters ─────────────────
print("\n5. POLYGON AREA (approximate)")
# Convert to meters using local flat-earth approximation
lat_center = sum(c[0] for c in coords) / 4
lon_center = sum(c[1] for c in coords) / 4
m_per_deg_lat = 111320
m_per_deg_lon = 111320 * math.cos(math.radians(lat_center))

coords_meters = []
for lat, lon in coords:  # FL, FR, BR, BL order
    x = (lon - lon_center) * m_per_deg_lon
    y = (lat - lat_center) * m_per_deg_lat
    coords_meters.append((x, y))

# Shoelface formula in meters
area = 0
nm = len(coords_meters)
for i in range(nm):
    x1, y1 = coords_meters[i]
    x2, y2 = coords_meters[(i + 1) % nm]
    area += x1 * y2 - x2 * y1
area = abs(area) / 2.0
print(f"   Area: {area:.2f} m²")

# ── 6. Centroid ──────────────────────────────────────
print("\n6. CENTROID")
cx = sum(c[1] for c in coords) / 4  # average longitude
cy = sum(c[0] for c in coords) / 4  # average latitude
print(f"   Centroid (lat, lon): ({cy:.7f}, {cx:.7f})")
print(f"   Seeded center:      ({CENTER[0]:.7f}, {CENTER[1]:.7f})")
dist_center = math.sqrt(
    ((cy - CENTER[0]) * m_per_deg_lat)**2 + 
    ((cx - CENTER[1]) * m_per_deg_lon)**2
)
print(f"   Distance centroid→center: {dist_center:.2f} m")

# ── 7. APAS Point-in-Polygon Simulation ─────────────
print("\n7. APAS check_geofence() SIMULATION (Ray Casting)")
print("   Using exact APAS _is_point_in_polygon() implementation")

def is_point_in_polygon(x, y, polygon):
    """Exact copy of APAS AttendanceService._is_point_in_polygon()"""
    inside = False
    n = len(polygon)
    p1x, p1y = polygon[0]
    for i in range(n + 1):
        p2x, p2y = polygon[i % n]
        if y > min(p1y, p2y):
            if y <= max(p1y, p2y):
                if x <= max(p1x, p2x):
                    if p1y != p2y:
                        xinters = (y - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                    if p1x == p2x or x <= xinters:
                        inside = not inside
        p1x, p1y = p2x, p2y
    return inside

test_points = [
    ("A. Centroid",       cx, cy),
    ("B. Front-Left",     FL[1], FL[0]),
    ("C. Front-Right",    FR[1], FR[0]),
    ("D. Back-Left",      BL[1], BL[0]),
    ("E. Back-Right",     BR[1], BR[0]),
    ("F. Seeded Center",  CENTER[1], CENTER[0]),
]

def haversine_distance(lat1, lon1, lat2, lon2):
    R = 6371000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi/2)**2 + math.cos(phi1)*math.cos(phi2)*math.sin(dlam/2)**2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))

print(f"\n   {'Test Point':<20} {'In Polygon':<12} {'Dist→Center (m)':<18} {'Fallback (<{RADIUS}m)'}")
print(f"   {'─'*20} {'─'*12} {'─'*18} {'─'*18}")
for label, lon, lat in test_points:
    in_poly = is_point_in_polygon(lon, lat, polygon_lonlat)
    dist = haversine_distance(lat, lon, CENTER[0], CENTER[1])
    fallback = dist <= RADIUS
    status = "INSIDE ✓" if in_poly else ("FALLBACK ✓" if fallback else "OUTSIDE ✗")
    print(f"   {label:<20} {str(in_poly):<12} {dist:<18.2f} {str(fallback):<18} → {status}")

# ── 8. Edge-case: slightly inside each corner ────────
print("\n8. CORNER BUFFER TEST (1m inward from each corner)")
# Nudge each corner 1m toward the centroid
for label, (lat, lon) in zip(labels, coords):
    dx = (cx - lon) * m_per_deg_lon
    dy = (cy - lat) * m_per_deg_lat
    dist = math.sqrt(dx**2 + dy**2)
    if dist > 0:
        nx = lon + (1.0 / dist) * (cx - lon)
        ny = lat + (1.0 / dist) * (cy - lat)
    else:
        nx, ny = lon, lat
    in_poly = is_point_in_polygon(nx, ny, polygon_lonlat)
    print(f"   {label:>12} +1m inward: in_polygon={in_poly}")

print("\n" + "=" * 60)
print("FORENSICS COMPLETE")
print("=" * 60)
