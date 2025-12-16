import { NextResponse } from 'next/server';

export function middleware(request) {
    const token = request.cookies.get('auth_token');
    const { pathname } = request.nextUrl;
    console.log(`[Middleware] Path: ${pathname}, Token: ${token?.value}`);

    // Protect /system-monitor, /api/system-monitor, and home
    if (pathname.startsWith('/system-monitor') || pathname.startsWith('/api/system-monitor') || pathname === '/') {
        if (!token) {
            if (pathname.startsWith('/api/')) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
            return NextResponse.redirect(new URL('/login', request.url));
        }
    }

    // Redirect / to /system-monitor if logged in
    if (pathname === '/' && token) {
        return NextResponse.redirect(new URL('/system-monitor', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/', '/system-monitor/:path*', '/api/system-monitor/:path*'],
};
