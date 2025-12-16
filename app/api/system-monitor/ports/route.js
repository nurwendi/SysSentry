import { exec } from 'child_process';
import { promisify } from 'util';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const execAsync = promisify(exec);

const PORT_DESCRIPTIONS = {
    21: 'FTP',
    22: 'SSH',
    23: 'Telnet',
    25: 'SMTP',
    53: 'DNS',
    80: 'HTTP',
    110: 'POP3',
    143: 'IMAP',
    443: 'HTTPS',
    445: 'SMB',
    3306: 'MySQL',
    5432: 'PostgreSQL',
    6379: 'Redis',
    8080: 'HTTP Alt',
    3000: 'Dev Server',
    27017: 'MongoDB',
    750: 'Monitor Server'
};

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token');

    if (!token) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const isWin = process.platform === 'win32';
        const command = isWin ? 'netstat -an' : 'ss -tuln';

        // Windows: netstat -an
        //   Proto  Local Address          Foreign Address        State
        //   TCP    0.0.0.0:135            0.0.0.0:0              LISTENING

        // Linux: ss -tuln
        // Netid  State   Recv-Q  Send-Q   Local Address:Port   Peer Address:Port
        // tcp    LISTEN  0       128      0.0.0.0:22           *:*

        const { stdout } = await execAsync(command);
        const lines = stdout.trim().split('\n');

        const ports = [];

        // Skip header lines
        const startIdx = isWin ? 4 : 1;

        for (let i = startIdx; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const parts = line.split(/\s+/);
            let proto, localAddr, state;

            if (isWin) {
                proto = parts[0]; // TCP/UDP
                localAddr = parts[1]; // 0.0.0.0:135
                state = parts[3] || 'UNKNOWN'; // LISTENING

                // Filter only listening/active
                if (proto === 'TCP' && state !== 'LISTENING') continue;
            } else {
                // ss output
                proto = parts[0]; // tcp/udp
                state = parts[1]; // LISTEN/UNCONN
                localAddr = parts[4]; // 0.0.0.0:22
            }

            // Clean localAddr
            // Windows: 0.0.0.0:80
            // Linux: 0.0.0.0:22 or [::]:22 or *:22

            const lastColonIndex = localAddr.lastIndexOf(':');
            const portStr = localAddr.substring(lastColonIndex + 1);
            const port = parseInt(portStr, 10);

            if (isNaN(port)) continue;

            const description = PORT_DESCRIPTIONS[port] || 'Unknown Service';

            ports.push({
                protocol: proto.toUpperCase(),
                address: localAddr,
                port: port,
                state: state.toUpperCase(),
                description: description
            });
        }

        // Remove duplicates based on port/proto
        const uniquePorts = ports.filter((v, i, a) => a.findIndex(t => (t.port === v.port && t.protocol === v.protocol)) === i);

        // Sort by port
        uniquePorts.sort((a, b) => a.port - b.port);

        return NextResponse.json({ ports: uniquePorts });

    } catch (error) {
        console.error("Monitor API Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
