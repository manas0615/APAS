import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function middleware(request: NextRequest) {
  // Zustand persist middleware stores data in localStorage by default,
  // which is not accessible in Next.js Edge Middleware.
  // We can do a lightweight check via cookies if we used them, 
  // but since we are relying on localStorage, we will let the client handle strict auth
  // or use a simple cookie if set. For now, we will just allow the request to proceed,
  // and handle unauthenticated redirection in a client-side layout or let Axios interceptors handle it.
  
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
