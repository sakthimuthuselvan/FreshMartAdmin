import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
    Fingerprint,
    Coins,
    Wallet,
    Bike
} from 'lucide-react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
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
    const queryClient = useQueryClient();
    const [reconcilePartner, setReconcilePartner] = useState(null);

    const reconcileMutation = useMutation({
        mutationFn: async (partnerId) => {
            const res = await api.patch(`/admin/partners/${partnerId}/reconcile`);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminDashboardStats'] });
            setReconcilePartner(null);
        }
    });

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
        codPendingTotal: 0,
        partnersList: [],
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
        <div className="p-6 space-y-8">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-brand-text">Overview</h2>
                <p className="text-xs text-brand-muted mt-1">Real-time statistics and shop metrics</p>
            </div>

            {/* KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                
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

                {/* Cash Held to Reconcile Card (Gold/Amber) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-amber-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CASH TO COLLECT</span>
                        <div className="text-2xl font-extrabold text-brand-text">
                            ₹{stats.codPendingTotal?.toLocaleString() || 0}
                        </div>
                    </div>
                    <div className="w-11 h-11 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl flex items-center justify-center border border-amber-500/15">
                        <Wallet size={20} />
                    </div>
                </div>

                {/* Products Card (Blue/Indigo) */}
                <div className="glass-panel p-5 rounded-2xl flex items-center justify-between hover:border-indigo-500/30 transition-all duration-300 transform hover:-translate-y-0.5 bg-gradient-to-b from-brand-card to-brand-card/80">
                    <div className="space-y-1">
                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CATALOG PRODUCTS</span>
                        <div className="text-2xl font-extrabold text-brand-text">{totalProducts}</div>
                    </div>
                    <div className="w-11 h-11 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center border border-indigo-500/15">
                        <Package size={20} />
                    </div>
                </div>

            </div>

            {/* Bottom Grid layout */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fadeIn">
                
                {/* Left Column: Recent Orders + Company Riders Settlement */}
                <div className="xl:col-span-2 space-y-6">
                    
                    {/* Last 7 Days Sales Trend Area Chart */}
                    <div className="glass-panel p-6 rounded-2xl space-y-4 animate-fadeIn">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-bold text-brand-text">Revenue & Orders Trend</h3>
                                <p className="text-xs text-brand-muted mt-0.5">Daily gross sales performance for the last 7 days</p>
                            </div>
                            <span className="text-[10px] text-brand-muted flex items-center gap-1.5 bg-brand-bg/50 border border-brand-border px-2.5 py-1 rounded-lg font-bold">
                                <Activity size={12} className="text-primary animate-pulse" /> Live Metrics
                            </span>
                        </div>

                        <div className="h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={stats.dailySales || []}
                                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="var(--color-primary, #a3e635)" stopOpacity={0.2}/>
                                            <stop offset="95%" stopColor="var(--color-primary, #a3e635)" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis 
                                        dataKey="label" 
                                        stroke="#94a3b8" 
                                        fontSize={9} 
                                        tickLine={false} 
                                        axisLine={false} 
                                        dy={10}
                                    />
                                    <YAxis 
                                        stroke="#94a3b8" 
                                        fontSize={9} 
                                        tickLine={false} 
                                        axisLine={false} 
                                        tickFormatter={(val) => `₹${val}`}
                                        dx={-5}
                                    />
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                const data = payload[0].payload;
                                                return (
                                                    <div className="bg-brand-card/95 border border-brand-border/60 p-3 rounded-xl shadow-lg space-y-1">
                                                        <p className="text-[9px] font-bold uppercase tracking-wider text-brand-muted">{data.date}</p>
                                                        <p className="text-xs font-extrabold text-primary leading-none">₹{data.revenue.toLocaleString()}</p>
                                                        <p className="text-[9px] text-brand-text font-bold">{data.orders} Orders</p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="revenue" 
                                        stroke="var(--color-primary, #a3e635)" 
                                        strokeWidth={2.5}
                                        fillOpacity={1} 
                                        fill="url(#colorRevenue)" 
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Recent Orders table */}
                    <div className="glass-panel rounded-2xl p-6 space-y-4">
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

                    {/* Company Riders & Cash Settlement Panel */}
                    <div className="glass-panel rounded-2xl p-6 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-brand-text">Company Riders & Cash Settlement</h3>
                            <p className="text-xs text-brand-muted mt-0.5">Monitor active workers, track today's deliveries, and reconcile collected COD cash</p>
                        </div>

                        <div className="overflow-x-auto min-w-full">
                            <table className="min-w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-brand-border text-brand-muted">
                                        <th className="pb-3 font-semibold">RIDER</th>
                                        <th className="pb-3 font-semibold">VEHICLE</th>
                                        <th className="pb-3 font-semibold text-center">DUTY STATUS</th>
                                        <th className="pb-3 font-semibold text-center">DELIVERIES TODAY</th>
                                        <th className="pb-3 font-semibold text-right">UNRECONCILED COD CASH</th>
                                        <th className="pb-3 font-semibold text-right">ACTION</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-brand-border/60">
                                    {!stats.partnersList || stats.partnersList.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="py-6 text-center text-brand-muted">No active delivery partners registered.</td>
                                        </tr>
                                    ) : (
                                        stats.partnersList.map((partner) => (
                                            <tr key={partner._id} className="text-brand-text hover:bg-brand-bg/20 transition-colors">
                                                <td className="py-3.5">
                                                    <div>
                                                        <div className="font-bold text-brand-text text-xs">{partner.name}</div>
                                                        <div className="text-[10px] text-brand-muted mt-0.5">{partner.phone}</div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 capitalize font-medium text-brand-muted">
                                                    <span className="flex items-center gap-1">
                                                        <Bike size={12} className="text-primary" /> {partner.vehicleType}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 text-center">
                                                    <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[9px] font-bold ${
                                                        partner.isAvailable 
                                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' 
                                                            : 'bg-zinc-500/10 text-brand-muted border-brand-border'
                                                    }`}>
                                                        {partner.isAvailable ? 'On Duty' : 'Off Duty'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 text-center font-bold text-brand-text">
                                                    {partner.todayDelivered} orders
                                                </td>
                                                <td className="py-3.5 text-right font-extrabold text-brand-text">
                                                    <span className={partner.pendingCash > 0 ? 'text-amber-500 bg-amber-500/10 border border-amber-500/15 px-2 py-0.5 rounded-md' : 'text-brand-muted'}>
                                                        ₹{partner.pendingCash.toLocaleString()}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 text-right">
                                                    {partner.pendingCash > 0 ? (
                                                        <button 
                                                            onClick={() => setReconcilePartner(partner)}
                                                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-zinc-950 text-[10px] font-bold rounded-lg cursor-pointer transition-all shadow-sm flex items-center gap-1 ml-auto"
                                                        >
                                                            <Coins size={10} /> Reconcile
                                                        </button>
                                                    ) : (
                                                        <span className="text-[10px] text-brand-muted italic pr-2">Settled</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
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

                    {/* Payment Splits Donut Chart */}
                    <div className="glass-panel rounded-2xl p-6 space-y-4">
                        <div>
                            <h3 className="text-base font-bold text-brand-text">Payment Splits</h3>
                            <p className="text-xs text-brand-muted mt-0.5">Share of sales by transaction method</p>
                        </div>

                        {(() => {
                            const codData = stats.paymentSplit?.COD || { totalAmount: 0, count: 0 };
                            const onlineData = stats.paymentSplit?.ONLINE || { totalAmount: 0, count: 0 };
                            
                            const splitData = [
                                { name: 'Cash on Delivery', value: codData.totalAmount, count: codData.count, color: '#f59e0b' },
                                { name: 'Online Payments', value: onlineData.totalAmount, count: onlineData.count, color: '#10b981' }
                            ].filter(item => item.value > 0);

                            const finalSplitData = splitData.length > 0 ? splitData : [
                                { name: 'No Payments', value: 1, count: 0, color: '#334155' }
                            ];

                            const grandTotal = splitData.reduce((acc, curr) => acc + curr.value, 0);

                            return (
                                <div className="h-56 relative flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={finalSplitData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={78}
                                                paddingAngle={splitData.length > 0 ? 3 : 0}
                                                dataKey="value"
                                            >
                                                {finalSplitData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip 
                                                content={({ active, payload }) => {
                                                    if (active && payload && payload.length) {
                                                        const data = payload[0].payload;
                                                        if (data.name === 'No Payments') return null;
                                                        return (
                                                            <div className="bg-brand-card/90 border border-brand-border/60 p-2.5 rounded-xl shadow-lg">
                                                                <p className="text-[10px] font-bold uppercase tracking-wider text-brand-muted">{data.name}</p>
                                                                <p className="text-xs font-black text-brand-text mt-0.5">₹{data.value.toLocaleString()}</p>
                                                                <p className="text-[9px] text-brand-muted">{data.count} orders</p>
                                                            </div>
                                                        );
                                                    }
                                                    return null;
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>

                                    {/* Center label showing total earnings */}
                                    <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">EARNINGS</span>
                                        <span className="text-lg font-black text-brand-text leading-none mt-0.5">₹{grandTotal.toLocaleString()}</span>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Payment Method Legends */}
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-bold pt-4 border-t border-brand-border/30">
                            <div className="flex items-center gap-2 text-brand-muted">
                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 bg-amber-500" />
                                <div className="truncate flex-1">
                                    <div className="text-brand-muted">COD (Cash)</div>
                                    <div className="text-brand-text font-black">
                                        ₹{(stats.paymentSplit?.COD?.totalAmount || 0).toLocaleString()}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-brand-muted">
                                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 bg-emerald-500" />
                                <div className="truncate flex-1">
                                    <div className="text-brand-muted">Online</div>
                                    <div className="text-brand-text font-black">
                                        ₹{(stats.paymentSplit?.ONLINE?.totalAmount || 0).toLocaleString()}
                                    </div>
                                </div>
                            </div>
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

            {/* Cash Reconciliation Confirmation Modal */}
            {reconcilePartner && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                        onClick={() => !reconcileMutation.isLoading && setReconcilePartner(null)}
                    />
                    
                    {/* Modal Content */}
                    <div className="glass-panel w-full max-w-sm rounded-2xl p-6 relative z-10 space-y-4">
                        <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/15 text-amber-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
                            <Coins size={22} />
                        </div>
                        <div className="text-center space-y-1">
                            <h3 className="text-sm font-bold text-brand-text">Reconcile COD Cash?</h3>
                            <p className="text-xs text-brand-muted">
                                Confirm physical collection of <span className="font-extrabold text-primary">₹{reconcilePartner.pendingCash.toLocaleString()}</span> from <span className="font-bold text-brand-text">{reconcilePartner.name}</span>.
                            </p>
                            <p className="text-[10px] text-brand-muted pt-1 text-left leading-normal p-2.5 bg-brand-bg/40 border border-brand-border/60 rounded-xl">
                                This will reset the rider's pending balance to ₹0 and mark their delivered COD orders as completed in the database ledger.
                            </p>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setReconcilePartner(null)}
                                disabled={reconcileMutation.isLoading}
                                className="h-9 px-3 border border-brand-border hover:bg-brand-card rounded-lg text-xs font-semibold text-brand-text cursor-pointer disabled:opacity-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => reconcileMutation.mutate(reconcilePartner._id)}
                                disabled={reconcileMutation.isLoading}
                                className="h-9 px-4 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-sm transition-all"
                            >
                                {reconcileMutation.isLoading ? <Loader2 className="animate-spin" size={12} /> : null}
                                Confirm Collection
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
