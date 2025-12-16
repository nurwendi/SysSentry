import { serialize } from 'cookie';
import { NextResponse } from 'next/server';

export async function POST(req) {
  const { username, password } = await req.json();

  let isAuthenticated = false;

  // Linux PAM Authentication
  if (process.platform !== 'win32') {
    try {
        // Dynamically require node-linux-pam to prevent build errors on Windows
        // You must install 'node-linux-pam' on the server: npm install node-linux-pam
        const pam = require('node-linux-pam');
        
        isAuthenticated = await new Promise((resolve) => {
            pam.authenticate(username, password, (err) => {
                if (err) {
                    console.error("PAM Auth Error:", err);
                    resolve(false);
                }
                else resolve(true);
            });
        });
    } catch (e) {
        console.error("PAM module not found or failed:", e);
        return NextResponse.json({ error: 'Authentication module missing on server' }, { status: 500 });
    }
  } else {
    // Development Mock (Windows)
    console.log("Windows Dev Mode: Bypassing PAM");
    isAuthenticated = true; 
  }

  if (isAuthenticated) {
    const cookie = serialize('auth_token', 'true', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24, // 1 day
      path: '/',
    });

    return NextResponse.json({ success: true }, {
      headers: { 'Set-Cookie': cookie },
    });
  }

  return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
}
