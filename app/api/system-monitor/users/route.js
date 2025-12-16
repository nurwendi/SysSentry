import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import si from 'systeminformation';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token');

    if (!token) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        // 1. Get Active Users
        const users = await si.users();

        // 2. Get Login History (using 'last' command on Linux)
        let history = [];
        if (process.platform === 'linux') {
            try {
                const { stdout } = await execPromise('last -n 20 --time-format iso');
                // Parse 'last' output. Example line:
                // root     pts/0        192.168.1.5      Tue Dec 16 10:00   still logged in
                // user     tty1                          Tue Dec 15 14:00 - 18:00  (04:00)

                history = stdout.split('\n')
                    .filter(line => line.trim() !== '' && !line.startsWith('wtmp begins'))
                    .map(line => {
                        const parts = line.split(/\s+/);
                        if (parts.length < 4) return null;
                        return {
                            user: parts[0],
                            tty: parts[1],
                            ip: parts[2], // Might be a timestamp part if no IP, but usually IP is 3rd col if remote
                            time: parts.slice(3).join(' ') // Crude join, frontend can format/clean
                        };
                    })
                    .filter(item => item !== null);
            } catch (e) {
                console.error("Failed to run 'last':", e);
            }
        } else {
            // Mock for Windows Dev
            history = [
                { user: 'admin', tty: 'pts/0', ip: '192.168.1.105', time: new Date().toISOString() },
                { user: 'root', tty: 'tty1', ip: '127.0.0.1', time: new Date(Date.now() - 3600000).toISOString() },
                { user: 'guest', tty: 'pts/2', ip: '10.0.0.5', time: new Date(Date.now() - 86400000).toISOString() }
            ];
        }

        return NextResponse.json({
            active: users,
            history: history
        });

    } catch (error) {
        console.error("Users API Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
