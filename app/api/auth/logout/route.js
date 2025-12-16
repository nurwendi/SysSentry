import { serialize } from 'cookie';
import { NextResponse } from 'next/server';

export async function POST() {
    const cookie = serialize('auth_token', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        expires: new Date(0),
        path: '/',
    });

    return NextResponse.json({ success: true }, {
        headers: { 'Set-Cookie': cookie },
    });
}
