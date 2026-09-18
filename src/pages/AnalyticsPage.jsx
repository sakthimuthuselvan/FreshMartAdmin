import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { 
    TrendingUp, 
    ShoppingCart, 
    Coins, 
    Package, 
    Calendar, 
    ArrowUpRight, 
    Loader2, 
    AlertTriangle,
    Award,
    RefreshCw
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid
} from 'recharts';

export default function AnalyticsPage() {
    const [rangeMode, setRangeMode] = useState('week'); // 'today' | 'yesterday' | 'week' | 'custom'
    
    // Default to last 7 days initially
    const getPastDateStr = (daysAgo) => {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        return d.toISOString().split('T')[0];
    };

    const [startDate, setStartDate] = useState(getPastDateStr(6));
    const [endDate, setEndDate] = useState(getPastDateStr(0));

    const formatDateToDMY = (dateString) => {
        if (!dateString) return '';
        const parts = dateString.split('-');
        if (parts.length !== 3) return dateString;
        const [year, month, day] = parts;
        return `${day}/${month}/${year}`;
    };

    // Handle quick preset pills
    const applyPreset = (preset) => {
        setRangeMode(preset);
        const todayStr = getPastDateStr(0);
        
        if (preset === 'today') {
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (preset === 'yesterday') {
            const yesterdayStr = getPastDateStr(1);
            setStartDate(yesterdayStr);
            setEndDate(yesterdayStr);
        } else if (preset === 'week') {
            setStartDate(getPastDateStr(6));
            setEndDate(todayStr);
        }
    };

    // Fetch reports
    const { data: reportData, isLoading, refetch, isFetching } = useQuery({
        queryKey: ['salesReport', startDate, endDate],
        queryFn: async () => {
            const res = await api.get('/admin/sales-report', {
                params: { startDate, endDate }
            });
            return res.data;
        },
        keepPreviousData: true
    });

    const stats = reportData?.stats || {
        totalRevenue: 0,
        totalOrders: 0,
        averageOrderValue: 0,
        codPendingTotal: 0
    };

    const salesTrend = reportData?.salesTrend || [];
    const bestSellers = reportData?.bestSellers || [];
    const lowStock = reportData?.lowStock || [];

    return (
        <div className="p-6 space-y-6">
            
            {/* Header section */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text flex items-center gap-2">
                        📊 Sales & Analytics
                    </h2>
                    <p className="text-xs text-brand-muted mt-1">Super Admin dashboard for sales trends, best sellers, and stock health</p>
                </div>
                
                <button
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="self-start sm:self-auto h-9 px-3 border border-brand-border hover:border-brand-text text-brand-text rounded-lg flex items-center gap-1.5 transition-all text-xs font-semibold cursor-pointer bg-brand-card/40"
                >
                    <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
                    Refresh
                </button>
            </div>

            {/* Filter controls panel */}
            <div className="glass-panel rounded-2xl p-5 space-y-4">
                <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
                    
                    {/* Preset selection buttons */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => applyPreset('today')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                rangeMode === 'today'
                                    ? 'bg-primary border-primary text-zinc-950 shadow-sm shadow-primary/25'
                                    : 'bg-brand-bg text-brand-muted border-brand-border hover:text-brand-text'
                            }`}
                        >
                            Today
                        </button>
                        <button
                            onClick={() => applyPreset('yesterday')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                rangeMode === 'yesterday'
                                    ? 'bg-primary border-primary text-zinc-950 shadow-sm shadow-primary/25'
                                    : 'bg-brand-bg text-brand-muted border-brand-border hover:text-brand-text'
                            }`}
                        >
                            Yesterday
                        </button>
                        <button
                            onClick={() => applyPreset('week')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                rangeMode === 'week'
                                    ? 'bg-primary border-primary text-zinc-950 shadow-sm shadow-primary/25'
                                    : 'bg-brand-bg text-brand-muted border-brand-border hover:text-brand-text'
                            }`}
                        >
                            Last 7 Days
                        </button>
                        <button
                            onClick={() => setRangeMode('custom')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                                rangeMode === 'custom'
                                    ? 'bg-primary border-primary text-zinc-950 shadow-sm shadow-primary/25'
                                    : 'bg-brand-bg text-brand-muted border-brand-border hover:text-brand-text'
                            }`}
                        >
                            Custom Range
                        </button>
                    </div>

                    {/* Date picker inputs */}
                    {rangeMode === 'custom' && (
                        <div className="flex flex-wrap items-center gap-2.5">
                            <div className="relative flex items-center gap-2 bg-brand-bg border border-brand-border hover:border-brand-text rounded-lg px-3 py-2 cursor-pointer transition-all min-h-[2.5rem]">
                                <span className="text-[10px] font-extrabold text-brand-muted uppercase">From</span>
                                <span className="text-xs text-brand-text font-extrabold select-none">
                                    {formatDateToDMY(startDate)}
                                </span>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    style={{ colorScheme: 'dark' }}
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                />
                            </div>
                            <div className="relative flex items-center gap-2 bg-brand-bg border border-brand-border hover:border-brand-text rounded-lg px-3 py-2 cursor-pointer transition-all min-h-[2.5rem]">
                                <span className="text-[10px] font-extrabold text-brand-muted uppercase">To</span>
                                <span className="text-xs text-brand-text font-extrabold select-none">
                                    {formatDateToDMY(endDate)}
                                </span>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    style={{ colorScheme: 'dark' }}
                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Performance Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                {/* Gross Sales */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between border-l-4 border-l-primary">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-brand-muted uppercase tracking-wider">Gross Sales</span>
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            <Coins size={16} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <h3 className="text-2xl font-black text-brand-text">₹{stats.totalRevenue.toLocaleString('en-IN')}</h3>
                        <p className="text-[10px] text-brand-muted mt-1">Excludes cancelled orders</p>
                    </div>
                </div>

                {/* Total Orders */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between border-l-4 border-l-sky-500">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-brand-muted uppercase tracking-wider">Total Orders</span>
                        <div className="w-8 h-8 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-500">
                            <ShoppingCart size={16} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <h3 className="text-2xl font-black text-brand-text">{stats.totalOrders}</h3>
                        <p className="text-[10px] text-brand-muted mt-1">Orders placed in period</p>
                    </div>
                </div>

                {/* AOV */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between border-l-4 border-l-indigo-500">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-brand-muted uppercase tracking-wider">Average Order Value</span>
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                            <TrendingUp size={16} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <h3 className="text-2xl font-black text-brand-text">₹{stats.averageOrderValue}</h3>
                        <p className="text-[10px] text-brand-muted mt-1">Revenue per checkout</p>
                    </div>
                </div>

                {/* COD Pending Handovers */}
                <div className="glass-panel p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between border-l-4 border-l-amber-500">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-brand-muted uppercase tracking-wider">COD Cash Collected</span>
                        <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-500">
                            <Package size={16} />
                        </div>
                    </div>
                    <div className="mt-4">
                        <h3 className="text-2xl font-black text-brand-text">₹{stats.codPendingTotal.toLocaleString('en-IN')}</h3>
                        <p className="text-[10px] text-brand-muted mt-1">Handovers pending count</p>
                    </div>
                </div>
            </div>

            {/* Sales Trend Line Chart Card */}
            <div className="glass-panel rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-sm font-extrabold text-brand-text uppercase tracking-wider">Sales Revenue & Orders Trend</h3>
                        <p className="text-[10px] text-brand-muted mt-0.5">Tracking daily store turnover and order volume</p>
                    </div>
                    <span className="text-[10px] text-brand-muted font-semibold bg-brand-bg px-2 py-0.5 border border-brand-border rounded">
                        {rangeMode === 'today' || rangeMode === 'yesterday' ? 'Hourly View' : 'Daily View'}
                    </span>
                </div>
                
                <div className="h-64 w-full">
                    {isLoading ? (
                        <div className="h-full flex items-center justify-center">
                            <Loader2 className="animate-spin text-primary" size={24} />
                        </div>
                    ) : salesTrend.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-brand-muted text-xs font-semibold">
                            No revenue data available for this range
                        </div>
                    ) : (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={salesTrend}>
                                <defs>
                                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                    </linearGradient>
                                    <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.2}/>
                                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                <XAxis 
                                    dataKey="label" 
                                    stroke="#71717a" 
                                    fontSize={10} 
                                    tickLine={false} 
                                    axisLine={false}
                                />
                                <YAxis 
                                    yAxisId="left"
                                    stroke="#71717a" 
                                    fontSize={10} 
                                    tickLine={false} 
                                    axisLine={false}
                                    tickFormatter={(val) => `₹${val}`}
                                />
                                <YAxis 
                                    yAxisId="right"
                                    orientation="right"
                                    stroke="#71717a" 
                                    fontSize={10} 
                                    tickLine={false} 
                                    axisLine={false}
                                    tickFormatter={(val) => `${val} ord`}
                                />
                                <Tooltip 
                                    contentStyle={{ 
                                        backgroundColor: '#09090b', 
                                        borderColor: '#27272a',
                                        borderRadius: '8px',
                                        fontSize: '11px',
                                        color: '#f4f4f5'
                                    }}
                                />
                                <Area 
                                    yAxisId="left"
                                    type="monotone" 
                                    dataKey="revenue" 
                                    name="Revenue (₹)"
                                    stroke="#10b981" 
                                    strokeWidth={2.5}
                                    fillOpacity={1} 
                                    fill="url(#colorRevenue)" 
                                />
                                <Area 
                                    yAxisId="right"
                                    type="monotone" 
                                    dataKey="ordersCount" 
                                    name="Orders Count"
                                    stroke="#38bdf8" 
                                    strokeWidth={2}
                                    fillOpacity={1} 
                                    fill="url(#colorOrders)" 
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>

            {/* Grid Panels: Best Sellers & Low Stock Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Top 5 Best Sellers */}
                <div className="glass-panel rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-brand-border/40 pb-3">
                        <h3 className="text-xs font-extrabold text-brand-text uppercase tracking-wider flex items-center gap-1.5">
                            <Award className="text-primary" size={16} />
                            Top 5 Best Sellers
                        </h3>
                        <span className="text-[10px] text-brand-muted font-medium">By Volume Sold</span>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="animate-spin text-primary" size={20} />
                        </div>
                    ) : bestSellers.length === 0 ? (
                        <p className="text-center py-10 text-brand-muted text-xs font-semibold">No delivered products found in this date range.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="text-brand-muted font-bold border-b border-brand-border/60">
                                        <th className="py-2.5 px-3">Product</th>
                                        <th className="py-2.5 px-3 text-center">Qty Sold</th>
                                        <th className="py-2.5 px-3 text-right">Revenue</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bestSellers.map((item, idx) => (
                                        <tr key={item._id} className="border-b border-brand-border/30 hover:bg-brand-card/25 transition-colors">
                                            <td className="py-2.5 px-3 flex items-center gap-2">
                                                <span className="font-extrabold text-brand-muted w-4">#{idx+1}</span>
                                                {item.image ? (
                                                    <img src={item.image} className="w-8 h-8 rounded-md object-cover border border-brand-border bg-brand-bg flex-shrink-0" />
                                                ) : (
                                                    <div className="w-8 h-8 rounded-md bg-brand-bg border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                                        <Package size={12} />
                                                    </div>
                                                )}
                                                <span className="font-bold text-brand-text truncate max-w-[150px]">{item.name}</span>
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-brand-text">{item.totalQty}</td>
                                            <td className="py-2.5 px-3 text-right font-black text-primary">₹{item.totalSales.toLocaleString('en-IN')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Low Stock Alerts */}
                <div className="glass-panel rounded-2xl p-5 space-y-4 border border-rose-500/10">
                    <div className="flex items-center justify-between border-b border-brand-border/40 pb-3">
                        <h3 className="text-xs font-extrabold text-rose-500 uppercase tracking-wider flex items-center gap-1.5">
                            <AlertTriangle className="text-rose-500 animate-pulse" size={16} />
                            Low Stock Alerts
                        </h3>
                        <span className="text-[9px] font-black uppercase text-rose-500/70 bg-rose-500/5 px-2 py-0.5 border border-rose-500/10 rounded">
                            Stock &lt; 10
                        </span>
                    </div>

                    {isLoading ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="animate-spin text-primary" size={20} />
                        </div>
                    ) : lowStock.length === 0 ? (
                        <p className="text-center py-10 text-emerald-500 text-xs font-semibold">✅ All products are healthy and well-stocked!</p>
                    ) : (
                        <div className="space-y-2.5">
                            {lowStock.map((prod) => {
                                let urgencyClass = 'bg-amber-500/10 text-amber-500 border-amber-500/20';
                                if (prod.stock === 0) {
                                    urgencyClass = 'bg-rose-500/10 text-rose-500 border-rose-500/20';
                                }
                                return (
                                    <div key={prod._id} className="flex items-center justify-between p-2 rounded-xl bg-brand-bg/50 border border-brand-border/40">
                                        <div className="flex items-center gap-2">
                                            {prod.image ? (
                                                <img src={prod.image} className="w-8 h-8 rounded-md object-cover border border-brand-border bg-brand-bg flex-shrink-0" />
                                            ) : (
                                                <div className="w-8 h-8 rounded-md bg-brand-bg border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                                    <Package size={12} />
                                                </div>
                                            )}
                                            <div>
                                                <div className="text-xs font-bold text-brand-text truncate max-w-[180px]">{prod.name}</div>
                                                <div className="text-[9px] text-brand-muted capitalize">{prod.categoryId?.name || 'Uncategorized'} • {prod.unit}</div>
                                            </div>
                                        </div>
                                        <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold ${urgencyClass}`}>
                                            {prod.stock === 0 ? 'Out of Stock' : `${prod.stock} left`}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

            </div>

        </div>
    );
}
