'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function Gauge({ value, title, color }) {
    return (
        <div className="bg-white dark:bg-black border dark:border-neutral-800 p-4 rounded-lg shadow-none flex flex-col items-center">
            <h3 className="text-neutral-500 dark:text-neutral-400 text-sm font-medium uppercase">{title}</h3>
            <div className="relative w-32 h-32 mt-2">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                    <path
                        className="text-neutral-200 dark:text-neutral-900"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.8"
                    />
                    <path
                        className={`${color} transition-all duration-500 ease-out`}
                        strokeDasharray={`${value}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.8"
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-bold dark:text-white">{Math.round(value)}%</span>
                </div>
            </div>
        </div>
    );
}

export default function MonitorPage() {
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'ports' | 'processes' | 'users'
    const [stats, setStats] = useState(null);
    const [ports, setPorts] = useState([]);
    const [usersData, setUsersData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const router = useRouter();

    const fetchStats = async () => {
        try {
            const res = await fetch('/api/system-monitor/stats');
            if (res.status === 401) return router.push('/login');
            if (!res.ok) throw new Error('Failed to fetch stats');
            const data = await res.json();
            setStats(data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchPorts = async () => {
        try {
            const res = await fetch('/api/system-monitor/ports');
            if (res.status === 401) return router.push('/login');
            const data = await res.json();
            setPorts(data.ports || []);
        } catch (err) {
            setError(err.message);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await fetch('/api/system-monitor/users');
            if (res.status === 401) return router.push('/login');
            const data = await res.json();
            setUsersData(data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        // Initial fetch
        Promise.all([fetchStats(), fetchPorts(), fetchUsers()]).then(() => setLoading(false));

        // Polling interval
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchStats();
                // Refresh users data periodically too
                if (activeTab === 'users') fetchUsers();
            }
        }, 2000);

        return () => clearInterval(interval);
    }, [activeTab]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
    };

    if (loading && !stats) return <div className="p-8 text-center">Loading System Stats...</div>;

    return (
        <div className="min-h-screen bg-neutral-50 dark:bg-black text-neutral-900 dark:text-neutral-100 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="flex justify-between items-center mb-8 bg-white dark:bg-black border dark:border-neutral-800 p-4 rounded-lg shadow-none">
                    <div className="flex items-center space-x-4">
                        <img src="/logo.png" alt="SysSentry" className="w-12 h-12" />
                        <div>
                            <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-500">SysSentry</h1>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400">Your System's Silent Guardian</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded border border-red-700">
                        Logout
                    </button>
                </header>

                {/* Dashboard Cards */}
                {stats && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <Gauge value={stats.cpu?.active || 0} title="CPU Load" color="text-blue-500" />
                        <Gauge value={stats.mem?.usePercent || 0} title="Memory Usage" color="text-purple-500" />

                        <div className="bg-white dark:bg-black border dark:border-neutral-800 p-4 rounded-lg shadow-none">
                            <h3 className="text-neutral-500 dark:text-neutral-400 text-sm font-medium uppercase mb-4">Storage</h3>
                            {stats.storage?.map((drive, i) => (
                                <div key={i} className="mb-4 last:mb-0">
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-mono text-neutral-700 dark:text-neutral-300">{drive.mount}</span>
                                        <span className="text-neutral-500 dark:text-neutral-500">{formatBytes(drive.used)} / {formatBytes(drive.size)}</span>
                                    </div>
                                    <div className="w-full bg-neutral-200 dark:bg-neutral-900 rounded-full h-2.5">
                                        <div className="bg-green-600 h-2.5 rounded-full" style={{ width: `${drive.usePercent}%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Tabs */}
                <div className="flex space-x-1 bg-neutral-200 dark:bg-neutral-900 p-1 rounded-lg mb-6 w-fit border dark:border-neutral-800">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'overview' ? 'bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'}`}
                    >
                        Overview & Ports
                    </button>
                    <button
                        onClick={() => setActiveTab('processes')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'processes' ? 'bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'}`}
                    >
                        Top Processes
                    </button>
                    <button
                        onClick={() => setActiveTab('users')}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'users' ? 'bg-white dark:bg-neutral-800 text-black dark:text-white shadow-sm' : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'}`}
                    >
                        Users & Logins
                    </button>
                </div>

                {/* Content */}
                {activeTab === 'overview' && (
                    <div className="bg-white dark:bg-black border dark:border-neutral-800 shadow-none rounded-lg overflow-hidden">
                        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 flex justify-between items-center">
                            <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Active Listening Ports</h2>
                            <button onClick={fetchPorts} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm border border-blue-700">Refresh Ports</button>
                        </div>
                        <div className="overflow-x-auto max-h-[500px]">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-neutral-50 dark:bg-neutral-900 sticky top-0">
                                    <tr>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Port</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Proto</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Address</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Description</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm">
                                    {ports.map((p, idx) => (
                                        <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                                            <td className="p-4 font-mono text-blue-600 dark:text-blue-400">{p.port}</td>
                                            <td className="p-4 text-neutral-700 dark:text-neutral-300">{p.protocol}</td>
                                            <td className="p-4 font-mono text-neutral-500 dark:text-neutral-500">{p.address}</td>
                                            <td className="p-4 text-neutral-700 dark:text-neutral-300">{p.description}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'processes' && stats?.processes && (
                    <div className="bg-white dark:bg-black border dark:border-neutral-800 shadow-none rounded-lg overflow-hidden">
                        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
                            <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Top Processes by CPU</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-neutral-50 dark:bg-neutral-900">
                                    <tr>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">PID</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Name</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">User</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">CPU %</th>
                                        <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Mem %</th>
                                    </tr>
                                </thead>
                                <tbody className="text-sm">
                                    {stats.processes.list.map((proc, idx) => (
                                        <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                                            <td className="p-4 font-mono text-neutral-700 dark:text-neutral-300">{proc.pid}</td>
                                            <td className="p-4 font-medium text-neutral-800 dark:text-neutral-200">{proc.name}</td>
                                            <td className="p-4 text-neutral-500">{proc.user}</td>
                                            <td className="p-4 text-green-600 font-bold">{proc.cpu.toFixed(1)}%</td>
                                            <td className="p-4 text-purple-600">{proc.mem.toFixed(1)}%</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'users' && usersData && (
                    <div className="space-y-6">
                        {/* Active Users */}
                        <div className="bg-white dark:bg-black border dark:border-neutral-800 shadow-none rounded-lg overflow-hidden">
                            <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
                                <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100 flex items-center">
                                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                                    Active Sessions ({usersData.active?.length || 0})
                                </h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-neutral-50 dark:bg-neutral-900">
                                        <tr>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">User</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">TTY</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">IP Address</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Login Time</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {usersData.active?.length > 0 ? usersData.active.map((u, idx) => (
                                            <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                                                <td className="p-4 font-bold text-neutral-800 dark:text-neutral-200">{u.user}</td>
                                                <td className="p-4 font-mono text-neutral-600 dark:text-neutral-400">{u.tty}</td>
                                                <td className="p-4 font-mono text-blue-600 dark:text-blue-400">{u.ip}</td>
                                                <td className="p-4 text-neutral-500">{u.date} {u.time}</td>
                                            </tr>
                                        )) : (
                                            <tr><td colSpan="4" className="p-4 text-center text-neutral-500">No active users found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Login History */}
                        <div className="bg-white dark:bg-black border dark:border-neutral-800 shadow-none rounded-lg overflow-hidden">
                            <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
                                <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">Recent Login History</h2>
                            </div>
                            <div className="overflow-x-auto max-h-[400px]">
                                <table className="w-full text-left border-collapse">
                                    <thead className="bg-neutral-50 dark:bg-neutral-900 sticky top-0">
                                        <tr>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">User</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">TTY</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Source IP</th>
                                            <th className="p-4 border-b border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">Time / Duration</th>
                                        </tr>
                                    </thead>
                                    <tbody className="text-sm">
                                        {usersData.history?.length > 0 ? usersData.history.map((h, idx) => (
                                            <tr key={idx} className="border-b border-neutral-100 dark:border-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                                                <td className="p-4 font-medium text-neutral-800 dark:text-neutral-200">{h.user}</td>
                                                <td className="p-4 font-mono text-neutral-600 dark:text-neutral-400">{h.tty}</td>
                                                <td className="p-4 font-mono text-neutral-600 dark:text-neutral-400">{h.ip}</td>
                                                <td className="p-4 text-neutral-500">{h.time}</td>
                                            </tr>
                                        )) : (
                                            <tr><td colSpan="4" className="p-4 text-center text-neutral-500">No history found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
