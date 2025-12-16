import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import si from 'systeminformation';

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token');

    if (!token) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const [cpu, mem, fsSize, processes] = await Promise.all([
            si.currentLoad(),
            si.mem(),
            si.fsSize(),
            si.processes()
        ]);

        return NextResponse.json({
            cpu: {
                active: cpu.currentLoad,
                cores: cpu.cpus.map(c => c.load)
            },
            mem: {
                total: mem.total,
                active: mem.active,
                available: mem.available,
                usePercent: (mem.active / mem.total) * 100
            },
            storage: fsSize.map(drive => ({
                fs: drive.fs,
                type: drive.type,
                size: drive.size,
                used: drive.used,
                usePercent: drive.use,
                mount: drive.mount
            })),
            processes: {
                all: processes.all,
                running: processes.running,
                list: processes.list.sort((a, b) => b.cpu - a.cpu).slice(0, 20) // Top 20 by CPU
            }
        });

    } catch (error) {
        console.error("Stats API Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
