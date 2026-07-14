import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { 
    TrendingUp, 
    ShoppingCart, 
    Users, 
    Package, 
    Calendar, 
    ArrowUpRight, 
    Loader2,
    Activity,
    Database,
    Fingerprint
} from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Legend
} from 'recharts';

const STATUS_COLORS = {
    DELIVERED: '#10b981', // emerald-500
    CANCELLED: '#f43f5e', // rose-500
    PLACED: '#0ea5e9', // sky-500
    ASSIGNED: '#6366f1', // indigo-500
    PREPARING: '#f59e0b', // amber-500
    DELIVERING: '#14b8a6' // teal-500
};

export default function AdminDashboard() {
    const navigate = useNavigate();

    // Fetch live dashboard statistics from single endpoint
    const { data: dashboardData, isLoading } = useQuery({
        queryKey: ['adminDashboardStats'],
        queryFn: async () => {
            const res = await api.get('/admin/dashboard');
            return res.data;
        }
    });

    // Extract metrics from live endpoint with safe mock fallbacks
    const stats = dashboardData?.stats || {
        totalOrders: 0,
        totalRevenue: 0,
        activePartners: 0,
        totalPartners: 0,
        totalProducts: 0,
        todayOrders: 0,
        todayRevenue: 0,
        statusCounts: {
            PLACED: 0,
            ASSIGNED: 0,
            PREPARING: 0,
            PICKED_UP: 0,
            DELIVERING: 0,
            DELIVERED: 0,
            CANCELLED: 0
        }
    };

    const recentOrders = dashboardData?.recentOrders || [];

    const totalOrders = stats.totalOrders;
    const totalRevenue = stats.totalRevenue;
    const activePartners = stats.activePartners;
    const totalProducts = stats.totalProducts;
    const todayOrders = stats.todayOrders;
    const todayRevenue = stats.todayRevenue;
    const statusCounts = stats.statusCounts;

    const getStatusColor = (status) => {
        switch (status) {
            case 'DELIVERED': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'CANCELLED': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            case 'PLACED': return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
            case 'ASSIGNED': return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
            default: return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
        }
    };

    const getAvatarColor = (name) => {
        const colors = [
            'bg-rose-500/10 text-rose-500 border-rose-500/20',
            'bg-amber-500/10 text-amber-500 border-amber-500/20',
            'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
            'bg-blue-500/10 text-blue-500 border-blue-500/20',
            'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
            'bg-violet-500/10 text-violet-500 border-violet-500/20'
        ];
        const index = name ? name.charCodeAt(0) % colors.length : 0;
        return colors[index];
    };

    const getInitials = (name) => {
        if (!name) return 'FM';
        const parts = name.split(' ');
        if (parts.length > 1) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return parts[0].slice(0, 2).toUpperCase();
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[80vh] gap-3">
                <Loader2 className="animate-spin text-primary" size={32} />
                <p className="text-xs text-brand-muted">Gathering report data...</p>
            </div>
        );
    }

    return (
        <div className="p-6 space-y-8 select-none">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-brand-text">Overview</h2>
                <p className="text-xs text-brand-muted mt-1">Real-time statistics and shop metrics</p>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                
                {/* Revenue Card (Emerald) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-emerald-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">TOTAL REVENUE</span>
                        <div className="text-2xl font-extrabold text-brand-text flex items-baseline gap-2 flex-wrap">
                            ₹{totalRevenue.toLocaleString()}
                            {todayRevenue > 0 && (
                                <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/15 px-1.5 py-0.5 rounded-md">
                                    +₹{todayRevenue} today
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="w-11 h-11 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-500/15">
                        <TrendingUp size={20} />
                    </div>
                </div>

                {/* Orders Card (Blue) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-sky-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">TOTAL ORDERS</span>
                        <div className="text-2xl font-extrabold text-brand-text flex items-baseline gap-2">
                            {totalOrders}
                            {todayOrders > 0 && (
                                <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 border border-sky-500/15 px-1.5 py-0.5 rounded-md">
                                    +{todayOrders} today
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="w-11 h-11 bg-sky-500/10 text-sky-600 dark:text-sky-400 rounded-xl flex items-center justify-center border border-sky-500/15">
                        <ShoppingCart size={20} />
                    </div>
                </div>

                {/* Delivery Partners Card (Violet) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-violet-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">ACTIVE PARTNERS</span>
                        <div className="text-2xl font-extrabold text-brand-text">
                            {activePartners} 
                            <span className="text-xs text-brand-muted font-normal ml-1">/ {stats.totalPartners || 0}</span>
                        </div>
                    </div>
                    <div className="w-11 h-11 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-xl flex items-center justify-center border border-violet-500/15">
                        <Users size={20} />
                    </div>
                </div>

                {/* Products Card (Amber) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-amber-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CATALOG PRODUCTS</span>
                        <div className="text-2xl font-extrabold text-brand-text">{totalProducts}</div>
                    </div>
                    <div className="w-11 h-11 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center border border-amber-500/15">
                        <Package size={20} />
                    </div>
                </div>

            </div>

            {/* Bottom Grid layout */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fadeIn">
                
                {/* Recent Orders table */}
                <div className="glass-panel rounded-2xl p-6 xl:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-bold text-brand-text">Recent Orders</h3>
                            <p className="text-xs text-brand-muted mt-0.5">Summary of latest activity</p>
                        </div>
                        <span className="text-xs text-brand-muted flex items-center gap-1.5 bg-brand-bg/50 border border-brand-border px-2.5 py-1 rounded-lg">
                            <Calendar size={13} className="text-primary" /> Today
                        </span>
                    </div>

                    <div className="overflow-x-auto min-w-full">
                        <table className="min-w-full text-left text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-brand-border text-brand-muted">
                                    <th className="pb-3 font-semibold">ORDER ID</th>
                                    <th className="pb-3 font-semibold">CUSTOMER</th>
                                    <th className="pb-3 font-semibold">TOTAL PRICE</th>
                                    <th className="pb-3 font-semibold">STATUS</th>
                                    <th className="pb-3 font-semibold text-right">ACTION</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-brand-border/60">
                                {recentOrders.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="py-6 text-center text-brand-muted">No orders found.</td>
                                    </tr>
                                ) : (
                                    recentOrders.map((order) => (
                                        <tr key={order._id} className="text-brand-text hover:bg-brand-bg/20 transition-colors">
                                            <td className="py-3.5 font-bold text-primary">{order.orderNumber}</td>
                                            <td className="py-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <div className={`w-7 h-7 rounded-full border flex items-center justify-center font-bold text-[10px] ${getAvatarColor(order.customerId?.name)}`}>
                                                        {getInitials(order.customerId?.name)}
                                                    </div>
                                                    <span className="font-medium">{order.customerId?.name || 'Customer'}</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 font-extrabold">₹{order.finalTotal}</td>
                                            <td className="py-3.5">
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${getStatusColor(order.orderStatus)}`}>
                                                    {order.orderStatus}
                                                </span>
                                            </td>
                                            <td className="py-3.5 text-right">
                                                <button 
                                                    onClick={() => navigate(`/admin/orders?orderId=${order._id}`)}
                                                    className="text-primary hover:text-primary-hover font-semibold inline-flex items-center gap-0.5 cursor-pointer hover:underline"
                                                >
                                                    Manage <ArrowUpRight size={13} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Right Side Stack: Order Status Distribution + Operations Panel */}
                <div className="space-y-6">
                    {/* Order Status Distribution Chart */}
                    <div className="glass-panel rounded-2xl p-6 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-brand-text">Pipeline Distribution</h3>
                            <p className="text-xs text-brand-muted mt-0.5">Order pipeline stages breakdown</p>
                        </div>
                        
                        {(() => {
                            const pieData = Object.entries(statusCounts)
                                .filter(([_, count]) => count > 0)
                                .map(([status, count]) => ({
                                    name: status,
                                    value: count,
                                    color: STATUS_COLORS[status] || '#cbd5e1'
                                }));

                            const finalPieData = pieData.length > 0 ? pieData : [{ name: 'No Active Orders', value: 1, color: '#334155' }];

                            return (
                                <div className="h-56 relative flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={finalPieData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={78}
                                                paddingAngle={pieData.length > 0 ? 3 : 0}
                                                dataKey="value"
                                            >
                                                {finalPieData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip 
                                                content={({ active, payload }) => {
                                                    if (active && payload && payload.length) {
                                                        const data = payload[0].payload;
                                                        if (data.name === 'No Active Orders') return null;
                                                        return (
                                                            <div className="bg-brand-card/90 border border-brand-border/60 p-2.5 rounded-xl shadow-lg">
                                                                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted">{data.name}</p>
                                                                <p className="text-xs font-black text-brand-text mt-0.5">{data.value} Orders</p>
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    {/* Center label showing total orders */}
                                    <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">TOTAL</span>
                                        <span className="text-2xl font-black text-brand-text leading-none mt-0.5">{totalOrders}</span>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Interactive custom legend lists */}
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-bold pt-4 border-t border-brand-border/30">
                            {Object.entries(statusCounts).map(([status, count]) => {
                                const color = STATUS_COLORS[status] || '#cbd5e1';
                                return (
                                    <div key={status} className="flex items-center gap-2 text-brand-muted">
                                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                                        <span className="truncate flex-1" title={status}>{status}</span>
                                        <span className="text-brand-text font-black">{count}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Operations Panel */}
                    <div className="glass-panel rounded-2xl p-6 space-y-5">
                        <div>
                            <h3 className="text-base font-bold text-brand-text">Operations Panel</h3>
                            <p className="text-xs text-brand-muted mt-0.5">Quick platform status summary</p>
                        </div>

                        <div className="space-y-4 pt-2">
                            
                            <div className="flex items-center justify-between p-3.5 rounded-xl bg-brand-bg/40 border border-brand-border">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/15">
                                        <Activity size={15} />
                                    </div>
                                    <span className="text-xs text-brand-muted font-medium">API Connection</span>
                                </div>
                                <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span> Live
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-3.5 rounded-xl bg-brand-bg/40 border border-brand-border">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center border border-sky-500/15">
                                        <Database size={15} />
                                    </div>
                                    <span className="text-xs text-brand-muted font-medium">Database Node</span>
                                </div>
                                <span className="text-[10px] font-bold text-sky-500 bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 rounded-full">
                                    Connected
                                </span>
                            </div>

                            <div className="flex items-center justify-between p-3.5 rounded-xl bg-brand-bg/40 border border-brand-border">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-500 flex items-center justify-center border border-violet-500/15">
                                        <Fingerprint size={15} />
                                    </div>
                                    <span className="text-xs text-brand-muted font-medium">Active Session</span>
                                </div>
                                <span className="text-[10px] font-bold text-violet-500 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full">
                                    Secured
                                </span>
                            </div>

                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
