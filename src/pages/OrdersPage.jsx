import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { io } from 'socket.io-client';
import DataTable from '../components/DataTable';
import { 
    ClipboardList, 
    User, 
    MapPin, 
    ShoppingBag, 
    Calendar, 
    Clock, 
    Truck, 
    Loader2, 
    ArrowUpRight,
    AlertCircle,
    UserCheck,
    Copy,
    Check,
    Download,
    Package,
    XCircle,
    CheckCircle
} from 'lucide-react';

export default function OrdersPage() {
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const [activeTab, setActiveTab] = useState('NEW'); // 'NEW' | 'PREPARING' | 'ASSIGNED' | 'DELIVERING' | 'HISTORY'
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sortOrder, setSortOrder] = useState('desc');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [assigneeId, setAssigneeId] = useState('');
    const [assignError, setAssignError] = useState('');
    const [copied, setCopied] = useState(false);

    const prevOrderIdsRef = useRef(null);
    const [newOrderHighlight, setNewOrderHighlight] = useState(null);

    const playNotificationChime = () => {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            const ctx = new AudioContextClass();
            
            // First beep (High D5)
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(587.33, ctx.currentTime);
            gain1.gain.setValueAtTime(0.08, ctx.currentTime);
            gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
            osc1.connect(gain1);
            gain1.connect(ctx.destination);
            osc1.start();
            osc1.stop(ctx.currentTime + 0.4);

            // Second beep (Harmonic A5, slightly delayed for double chime)
            setTimeout(() => {
                const osc2 = ctx.createOscillator();
                const gain2 = ctx.createGain();
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(880, ctx.currentTime);
                gain2.gain.setValueAtTime(0.08, ctx.currentTime);
                gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
                osc2.connect(gain2);
                gain2.connect(ctx.destination);
                osc2.start();
                osc2.stop(ctx.currentTime + 0.6);
            }, 120);
        } catch (e) {
            console.error('Audio chime failed', e);
        }
    };

    const queryOrderId = searchParams.get('orderId');

    // 1. Fetch Orders (Polling enabled)
    const { data: responseData, isLoading: ordersLoading } = useQuery({
        queryKey: ['adminOrdersList', startDate, endDate],
        queryFn: async () => {
            const params = {};
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;
            const res = await api.get('/orders/admin', { params });
            return res.data;
        },
        keepPreviousData: true
    });
    const orders = responseData?.orders || [];
    const totalEarnings = responseData?.totalEarnings || 0;

    // Setup Socket.io client listener
    useEffect(() => {
        const socketUrl = api.defaults.baseURL.replace('/api', '');
        const socket = io(socketUrl, {
            transports: ['websocket']
        });

        socket.emit('join', 'admins');

        socket.on('newOrder', (newOrder) => {
            console.log('🔌 WebSocket: newOrder received', newOrder);
            queryClient.invalidateQueries({ queryKey: ['adminOrdersList'] });
            playNotificationChime();
            setNewOrderHighlight(newOrder._id);
            setTimeout(() => {
                setNewOrderHighlight(null);
            }, 10000);
        });

        socket.on('orderUpdated', (updatedOrder) => {
            console.log('🔌 WebSocket: orderUpdated received', updatedOrder);
            queryClient.invalidateQueries({ queryKey: ['adminOrdersList'] });
            setSelectedOrder(prev => {
                if (prev && prev._id === updatedOrder._id) {
                    return updatedOrder;
                }
                return prev;
            });
        });

        return () => {
            socket.disconnect();
            console.log('🔌 WebSocket: disconnected');
        };
    }, [queryClient]);

    // Handle deep linked order search params selection
    useEffect(() => {
        if (queryOrderId && orders.length > 0) {
            const found = orders.find(o => o._id === queryOrderId);
            if (found) {
                setSelectedOrder(found);
                if (found.orderStatus === 'PLACED') {
                    setActiveTab('NEW');
                } else if (found.orderStatus === 'PREPARING') {
                    setActiveTab('PREPARING');
                } else if (found.orderStatus === 'ASSIGNED') {
                    setActiveTab('ASSIGNED');
                } else if (['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(found.orderStatus)) {
                    setActiveTab('DELIVERING');
                } else {
                    setActiveTab('HISTORY');
                }
                searchParams.delete('orderId');
                setSearchParams(searchParams, { replace: true });
            }
        }
    }, [queryOrderId, orders, searchParams, setSearchParams]);

    // Handle deep linked status / attention query parameters
    useEffect(() => {
        const queryStatus = searchParams.get('status');
        const queryAttention = searchParams.get('attention');

        if (queryStatus) {
            if (queryStatus === 'PLACED') {
                setActiveTab('NEW');
            } else if (queryStatus === 'PREPARING') {
                setActiveTab('PREPARING');
            } else if (queryStatus === 'ASSIGNED') {
                setActiveTab('ASSIGNED');
            } else if (['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(queryStatus)) {
                setActiveTab('DELIVERING');
            } else if (['DELIVERED', 'CANCELLED', 'HISTORY'].includes(queryStatus)) {
                setActiveTab('HISTORY');
            }
            searchParams.delete('status');
            setSearchParams(searchParams, { replace: true });
        } else if (queryAttention) {
            if (queryAttention === 'unassigned') {
                setActiveTab('NEW');
            } else if (queryAttention === 'pending_prep') {
                setActiveTab('NEW');
            } else if (queryAttention === 'delayed') {
                setActiveTab('NEW');
            } else if (queryAttention === 'cod_pending') {
                setActiveTab('HISTORY');
            }
            searchParams.delete('attention');
            setSearchParams(searchParams, { replace: true });
        }
    }, [searchParams, setSearchParams]);

    // Split orders into pipeline categories
    const newOrders = orders.filter(o => o.orderStatus === 'PLACED');
    const preparingOrders = orders.filter(o => o.orderStatus === 'PREPARING');
    const assignedOrders = orders.filter(o => o.orderStatus === 'ASSIGNED');
    const deliveringOrders = orders.filter(o => ['PICKED_UP', 'OUT_FOR_DELIVERY'].includes(o.orderStatus));
    const historyOrders = orders.filter(o => ['DELIVERED', 'CANCELLED'].includes(o.orderStatus));

    const filteredOrders = activeTab === 'NEW' ? newOrders
                         : activeTab === 'PREPARING' ? preparingOrders
                         : activeTab === 'ASSIGNED' ? assignedOrders
                         : activeTab === 'DELIVERING' ? deliveringOrders
                         : historyOrders;

    const sortedOrders = [...filteredOrders].sort((a, b) => {
        const dateA = new Date(a.createdAt);
        const dateB = new Date(b.createdAt);
        return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
    });

    const formatDateToDMY = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const formatDateTimeToDMY = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        
        let hours = date.getHours();
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        const strHours = String(hours).padStart(2, '0');
        
        return `${day}/${month}/${year} ${strHours}:${minutes} ${ampm}`;
    };

    const handleExportCSV = () => {
        if (orders.length === 0) return;

        const headers = ["Order Number", "Customer Name", "Customer Phone", "Date & Time", "Items Count", "Subtotal", "Delivery Charge", "Grand Total", "Status", "Delivery Agent"];
        const rows = orders.map(order => [
            order.orderNumber,
            order.customerId?.name || "N/A",
            order.customerId?.phone || "N/A",
            formatDateTimeToDMY(order.createdAt),
            order.items?.length || 0,
            `₹${order.totalPrice}`,
            `₹${order.deliveryCharge}`,
            `₹${order.finalTotal}`,
            order.orderStatus,
            order.deliveryPartnerId?.name || "Unassigned"
        ]);

        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(","), ...rows.map(e => e.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(","))].join("\n");
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `FreshMart_Orders_Report_${startDate || 'All'}_to_${endDate || 'All'}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Fetch Active Partners
    const { data: partnersData } = useQuery({
        queryKey: ['adminActivePartners'],
        queryFn: async () => {
            const res = await api.get('/admin/partners', { params: { status: 'active' } });
            return res.data.partners;
        }
    });
    const activePartners = partnersData || [];

    // Assign Partner Mutation
    const assignMutation = useMutation({
        mutationFn: async ({ orderId, deliveryPartnerId }) => {
            const res = await api.patch(`/orders/admin/${orderId}/assign`, { deliveryPartnerId });
            return res.data;
        },
        onSuccess: (data) => {
            setAssignError('');
            queryClient.invalidateQueries({ queryKey: ['adminOrdersList'] });
            setSelectedOrder(data.order);
        },
        onError: (err) => {
            setAssignError(err.response?.data?.error || 'Failed to assign delivery partner.');
        }
    });

    // Update Status Mutation
    const statusMutation = useMutation({
        mutationFn: async ({ orderId, status }) => {
            const res = await api.patch(`/orders/admin/${orderId}/status`, { status });
            return res.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['adminOrdersList'] });
            setSelectedOrder(data.order);
        }
    });

    const handleAssign = (e) => {
        e.preventDefault();
        if (!selectedOrder || !assigneeId) return;
        assignMutation.mutate({
            orderId: selectedOrder._id,
            deliveryPartnerId: assigneeId
        });
    };

    const handleCopyId = () => {
        if (!selectedOrder) return;
        navigator.clipboard.writeText(selectedOrder.orderNumber);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'DELIVERED': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'CANCELLED': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            case 'PLACED': return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
            case 'PREPARING': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
            case 'ASSIGNED': return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
            default: return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20';
        }
    };

    const columns = [
        {
            accessorKey: 'orderNumber',
            header: 'ORDER ID',
            cell: ({ row }) => (
                <span className="font-bold text-primary">{row.original.orderNumber}</span>
            )
        },
        {
            accessorKey: 'customerId',
            header: 'CUSTOMER',
            cell: ({ row }) => (
                <div>
                    <div className="font-semibold text-brand-text">{row.original.customerId?.name || 'Customer'}</div>
                    <div className="text-[10px] text-brand-muted">{row.original.customerId?.phone || '—'}</div>
                </div>
            )
        },
        {
            accessorKey: 'createdAt',
            header: () => (
                <button
                    onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
                    className="flex items-center gap-1 hover:text-brand-text transition-colors font-semibold cursor-pointer text-left focus:outline-none"
                    type="button"
                >
                    DATE & TIME 
                    <span className="text-primary font-bold">
                        {sortOrder === 'asc' ? ' ↑' : ' ↓'}
                    </span>
                </button>
            ),
            cell: ({ row }) => (
                <div className="text-[10px] text-brand-muted flex items-center gap-1 font-mono">
                    <Calendar size={10} />
                    {formatDateTimeToDMY(row.original.createdAt)}
                </div>
            )
        },
        {
            accessorKey: 'finalTotal',
            header: 'TOTAL PRICE',
            cell: ({ row }) => (
                <span className="font-extrabold text-brand-text">₹{row.original.finalTotal}</span>
            )
        },
        {
            accessorKey: 'deliveryPartnerId',
            header: 'DELIVERED BY',
            cell: ({ row }) => {
                const partner = row.original.deliveryPartnerId;
                return partner ? (
                    <div>
                        <div className="font-semibold text-brand-text">{partner.name}</div>
                        <div className="text-[10px] text-brand-muted">{partner.phone}</div>
                    </div>
                ) : (
                    <span className="text-[10px] text-brand-muted italic">Unassigned</span>
                );
            }
        },
        {
            accessorKey: 'orderStatus',
            header: 'STATUS',
            cell: ({ row }) => (
                <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${getStatusColor(row.original.orderStatus)}`}>
                    {row.original.orderStatus}
                </span>
            )
        },
        {
            id: 'actions',
            header: () => <div className="text-right">DETAILS</div>,
            cell: ({ row }) => (
                <div className="text-right">
                    <button
                        onClick={() => {
                            setSelectedOrder(row.original);
                            setAssigneeId('');
                            setAssignError('');
                        }}
                        className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer ${
                            selectedOrder?._id === row.original._id 
                                ? 'bg-primary text-zinc-950 border-primary'
                                : 'border-brand-border text-brand-muted hover:text-brand-text hover:bg-brand-card'
                        }`}
                    >
                        Inspect <ArrowUpRight size={10} className="inline ml-0.5" />
                    </button>
                </div>
            )
        }
    ];

    const renderOrderDetailInspector = () => {
        if (!selectedOrder) {
            return (
                <div className="flex flex-col items-center justify-center min-h-[350px] text-center space-y-3">
                    <div className="w-12 h-12 bg-brand-card/50 border border-brand-border rounded-full flex items-center justify-center text-brand-muted">
                        <ClipboardList size={20} />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-brand-text">Select an Order</h4>
                        <p className="text-[11px] text-brand-muted max-w-[200px] mt-1">
                            Click "Inspect" on any order list row to view detailed billing and delivery setups.
                        </p>
                    </div>
                </div>
            );
        }

        const isLive = !['DELIVERED', 'CANCELLED'].includes(selectedOrder.orderStatus);

        return (
            <div className="space-y-6">
                {/* Summary header */}
                <div className="flex items-center justify-between border-b border-brand-border pb-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-brand-text">{selectedOrder.orderNumber}</h3>
                            <button
                                onClick={handleCopyId}
                                className={`p-1 rounded hover:bg-brand-bg/60 border border-brand-border/40 hover:border-brand-border transition-all cursor-pointer flex items-center justify-center ${copied ? 'text-emerald-500 bg-emerald-500/5' : 'text-brand-muted hover:text-brand-text bg-brand-card/40'}`}
                                title="Copy Order Number"
                                type="button"
                            >
                                {copied ? <Check size={11} className="stroke-[2.5]" /> : <Copy size={11} />}
                            </button>
                        </div>
                        <span className={`inline-block px-2.5 py-0.5 mt-1.5 rounded-full border text-[9px] font-bold ${getStatusColor(selectedOrder.orderStatus)}`}>
                            {selectedOrder.orderStatus}
                        </span>
                    </div>
                    <div className="text-right">
                        <div className="text-[10px] text-brand-muted flex items-center justify-end gap-1">
                            <Clock size={10} />
                            {new Date(selectedOrder.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                </div>

                {/* Customer Profile card */}
                <div className="space-y-3 border-b border-brand-border/40 pb-4">
                    <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                        <User size={12} className="text-primary" /> Customer Profile
                    </h4>
                    <div className="space-y-1 pl-4">
                        <div className="text-xs font-bold text-brand-text">{selectedOrder.customerId?.name || 'Customer'}</div>
                        <div className="text-[10px] text-brand-muted">Phone: {selectedOrder.customerId?.phone || '—'}</div>
                        <div className="text-[10px] text-brand-muted">Email: {selectedOrder.customerId?.email || '—'}</div>
                    </div>
                </div>

                {/* Shipping destination */}
                <div className="space-y-3 border-b border-brand-border/40 pb-4">
                    <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                        <MapPin size={12} className="text-primary" /> Delivery Address
                    </h4>
                    <div className="space-y-1.5 pl-4 text-[10px] text-brand-muted">
                        <div className="font-semibold text-brand-text">{selectedOrder.address?.addressName}</div>
                        <div>{selectedOrder.address?.houseNo}, {selectedOrder.address?.street}</div>
                        {selectedOrder.address?.landmark && (
                            <div className="italic">Landmark: {selectedOrder.address?.landmark}</div>
                        )}
                        <div className="text-primary">Contact Phone: {selectedOrder.address?.phone}</div>
                    </div>
                </div>

                {/* Product Items Summary */}
                <div className="space-y-3 border-b border-brand-border/40 pb-4">
                    <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                        <ShoppingBag size={12} className="text-primary" /> Ordered Items
                    </h4>
                    <div className="space-y-2 pl-2">
                        {selectedOrder.items?.map((item) => (
                            <div key={item.productId} className="flex justify-between items-center text-[10px] text-brand-text">
                                <div className="truncate max-w-[150px] font-medium">
                                    {item.productName}
                                    <span className="text-[9px] text-brand-muted ml-1">x{item.quantity}</span>
                                </div>
                                <span className="font-bold">₹{item.total}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Financial totals */}
                <div className="space-y-2 border-b border-brand-border/40 pb-4 text-[10px] text-brand-muted">
                    <div className="flex justify-between">
                        <span>Items Subtotal</span>
                        <span className="font-medium text-brand-text">₹{selectedOrder.totalPrice}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Delivery Charge</span>
                        <span className="font-medium text-brand-text">₹{selectedOrder.deliveryCharge}</span>
                    </div>
                    <div className="flex justify-between border-t border-brand-border/40 pt-2 text-xs font-extrabold text-brand-text">
                        <span>Grand Total</span>
                        <span className="text-primary">₹{selectedOrder.finalTotal}</span>
                    </div>
                </div>

                {/* Action buttons (Accept, Prepare, Deliver, Cancel) */}
                {isLive && (
                    <div className="space-y-3 border-b border-brand-border/40 pb-4">
                        <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">Operational controls</h4>
                        <div className="flex flex-col gap-2">
                            {selectedOrder.orderStatus === 'PLACED' && (
                                <button
                                    onClick={() => statusMutation.mutate({ orderId: selectedOrder._id, status: 'PREPARING' })}
                                    disabled={statusMutation.isLoading}
                                    className="w-full h-9 bg-sky-500 hover:bg-sky-600 text-zinc-950 font-bold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-1"
                                >
                                    {statusMutation.isLoading && <Loader2 className="animate-spin" size={12} />}
                                    Accept & Start Preparing 📦
                                </button>
                            )}

                            {selectedOrder.orderStatus === 'ASSIGNED' && (
                                <button
                                    onClick={() => statusMutation.mutate({ orderId: selectedOrder._id, status: 'PICKED_UP' })}
                                    disabled={statusMutation.isLoading}
                                    className="w-full h-9 bg-indigo-500 hover:bg-indigo-600 text-brand-text font-bold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-1"
                                >
                                    {statusMutation.isLoading && <Loader2 className="animate-spin" size={12} />}
                                    Mark Picked Up 🛵
                                </button>
                            )}

                            {selectedOrder.orderStatus === 'PICKED_UP' && (
                                <button
                                    onClick={() => statusMutation.mutate({ orderId: selectedOrder._id, status: 'OUT_FOR_DELIVERY' })}
                                    disabled={statusMutation.isLoading}
                                    className="w-full h-9 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-1"
                                >
                                    {statusMutation.isLoading && <Loader2 className="animate-spin" size={12} />}
                                    Send Out for Delivery 🗺️
                                </button>
                            )}

                            {selectedOrder.orderStatus === 'OUT_FOR_DELIVERY' && (
                                <button
                                    onClick={() => statusMutation.mutate({ orderId: selectedOrder._id, status: 'DELIVERED' })}
                                    disabled={statusMutation.isLoading}
                                    className="w-full h-9 bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-1"
                                >
                                    {statusMutation.isLoading && <Loader2 className="animate-spin" size={12} />}
                                    Mark Delivered ✅
                                </button>
                            )}

                            <button
                                onClick={() => statusMutation.mutate({ orderId: selectedOrder._id, status: 'CANCELLED' })}
                                disabled={statusMutation.isLoading}
                                className="w-full h-9 border border-rose-500/20 hover:border-rose-500 text-rose-500 hover:bg-rose-500/5 font-semibold rounded-lg text-xs cursor-pointer transition-all flex items-center justify-center gap-1"
                            >
                                Cancel Order ❌
                            </button>
                        </div>
                    </div>
                )}

                {/* Delivery Assignment workflow */}
                <div className="space-y-3 pt-2">
                    <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                        <Truck size={12} className="text-primary" /> Delivery Partner Assignment
                    </h4>

                    {selectedOrder.deliveryPartnerId ? (
                        <div className="pl-4 py-3 bg-emerald-500/5 rounded-xl border border-emerald-500/10 flex items-start gap-2.5">
                            <div className="p-1 rounded bg-emerald-500/10 text-emerald-500 mt-0.5">
                                <UserCheck size={14} />
                            </div>
                            <div className="space-y-0.5">
                                <div className="text-xs font-bold text-brand-text">
                                    {selectedOrder.deliveryPartnerId.name || 'Assigned Agent'}
                                </div>
                                <div className="text-[10px] text-brand-muted">
                                    Phone: {selectedOrder.deliveryPartnerId.phone || '—'}
                                </div>
                                <span className="inline-block text-[8px] font-bold text-emerald-500 bg-emerald-500/10 px-1.5 py-0.5 rounded mt-1 border border-emerald-500/20">
                                    Partner Assigned
                                </span>
                            </div>
                        </div>
                    ) : selectedOrder.orderStatus === 'PREPARING' ? (
                        <form onSubmit={handleAssign} className="space-y-3">
                            <div className="space-y-1.5">
                                <select
                                    value={assigneeId}
                                    onChange={(e) => setAssigneeId(e.target.value)}
                                    className="w-full h-9 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer border border-brand-border"
                                    required
                                    disabled={assignMutation.isLoading}
                                >
                                    <option value="" disabled>Select active partner...</option>
                                    {activePartners.length === 0 ? (
                                        <option disabled>No active partners available</option>
                                    ) : (
                                        activePartners.map((partner) => (
                                            <option key={partner._id} value={partner._id}>
                                                {partner.name} ({partner.phone})
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            {assignError && (
                                <div className="p-2 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] rounded-md flex items-center gap-1.5">
                                    <AlertCircle size={12} className="flex-shrink-0" />
                                    <span>{assignError}</span>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={assignMutation.isLoading || !assigneeId}
                                className="w-full h-9 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-lg flex items-center justify-center gap-1 transition-all text-xs cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
                            >
                                {assignMutation.isLoading ? <Loader2 className="animate-spin" size={12} /> : null}
                                Assign Partner
                            </button>
                        </form>
                    ) : (
                        <div className="pl-4 text-[10px] text-brand-muted italic">
                            {selectedOrder.orderStatus === 'PLACED' 
                                ? 'Accept order preparation first before route assignment.' 
                                : 'No delivery partner details available.'}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="p-6 space-y-6">
            {/* Top Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text flex items-center gap-2">
                        📦 Order Operations
                    </h2>
                    <p className="text-xs text-brand-muted mt-1">Accept checkout orders, dispatch partners, and log sales</p>
                </div>
            </div>

            {/* Tab selector bar */}
            <div className="flex border-b border-brand-border/40 pb-px">
                <button
                    onClick={() => { setActiveTab('NEW'); setSelectedOrder(null); }}
                    className={`px-6 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                        activeTab !== 'HISTORY'
                            ? 'border-primary text-primary font-black'
                            : 'border-transparent text-brand-muted hover:text-brand-text'
                    }`}
                >
                    🟢 Live Orders ({newOrders.length + preparingOrders.length + assignedOrders.length + deliveringOrders.length})
                </button>
                <button
                    onClick={() => { setActiveTab('HISTORY'); setSelectedOrder(null); }}
                    className={`px-6 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                        activeTab === 'HISTORY'
                            ? 'border-primary text-primary font-black'
                            : 'border-transparent text-brand-muted hover:text-brand-text'
                    }`}
                >
                    📁 Order History ({historyOrders.length})
                </button>
            </div>

            {/* Funnel Graph (Live Orders View) */}
            {activeTab !== 'HISTORY' && (
                <div className="space-y-3">
                    <span className="text-[10px] font-extrabold text-brand-muted uppercase tracking-wider block">Live Order Pipeline Flow</span>
                    
                    <div className="flex flex-row overflow-x-auto whitespace-nowrap scrollbar-none gap-4 bg-brand-card/25 border border-brand-border/40 p-4 rounded-2xl md:items-center">
                        
                        {/* Stage 1: New */}
                        <div 
                            onClick={() => { setActiveTab('NEW'); setSelectedOrder(null); }}
                            className={`flex-shrink-0 w-36 md:w-auto md:flex-1 p-3.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                                activeTab === 'NEW'
                                    ? 'bg-sky-500/10 border-sky-500/40 shadow-sm shadow-sky-500/5'
                                    : 'bg-brand-bg/40 border-brand-border/60 hover:border-brand-text'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-extrabold text-sky-400 uppercase tracking-wider">New</span>
                                <div className="w-5 h-5 rounded bg-sky-500/10 flex items-center justify-center text-sky-400">
                                    <ClipboardList size={11} />
                                </div>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between">
                                <span className="text-xl font-black text-brand-text">{newOrders.length}</span>
                                <span className="text-[8px] text-brand-muted font-bold">Placed</span>
                            </div>
                        </div>

                        {/* Connected Line 1 */}
                        <div className="flex flex-shrink-0 flex-col items-center justify-center text-brand-muted/40 font-bold select-none text-xs">➔</div>

                        {/* Stage 2: Preparing */}
                        <div 
                            onClick={() => { setActiveTab('PREPARING'); setSelectedOrder(null); }}
                            className={`flex-shrink-0 w-36 md:w-auto md:flex-1 p-3.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                                activeTab === 'PREPARING'
                                    ? 'bg-amber-500/10 border-amber-500/40 shadow-sm shadow-amber-500/5'
                                    : 'bg-brand-bg/40 border-brand-border/60 hover:border-brand-text'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-extrabold text-amber-400 uppercase tracking-wider">Preparing</span>
                                <div className="w-5 h-5 rounded bg-amber-500/10 flex items-center justify-center text-amber-400">
                                    <Package size={11} />
                                </div>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between">
                                <span className="text-xl font-black text-brand-text">{preparingOrders.length}</span>
                                <span className="text-[8px] text-brand-muted font-bold">Packing</span>
                            </div>
                        </div>

                        {/* Connected Line 2 */}
                        <div className="flex flex-shrink-0 flex-col items-center justify-center text-brand-muted/40 font-bold select-none text-xs">➔</div>

                        {/* Stage 3: Assigned */}
                        <div 
                            onClick={() => { setActiveTab('ASSIGNED'); setSelectedOrder(null); }}
                            className={`flex-shrink-0 w-36 md:w-auto md:flex-1 p-3.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                                activeTab === 'ASSIGNED'
                                    ? 'bg-indigo-500/10 border-indigo-500/40 shadow-sm shadow-indigo-500/5'
                                    : 'bg-brand-bg/40 border-brand-border/60 hover:border-brand-text'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-extrabold text-indigo-400 uppercase tracking-wider">Assigned</span>
                                <div className="w-5 h-5 rounded bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                                    <UserCheck size={11} />
                                </div>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between">
                                <span className="text-xl font-black text-brand-text">{assignedOrders.length}</span>
                                <span className="text-[8px] text-brand-muted font-bold">Awaiting Pickup</span>
                            </div>
                        </div>

                        {/* Connected Line 3 */}
                        <div className="flex flex-shrink-0 flex-col items-center justify-center text-brand-muted/40 font-bold select-none text-xs">➔</div>

                        {/* Stage 4: On Delivery */}
                        <div 
                            onClick={() => { setActiveTab('DELIVERING'); setSelectedOrder(null); }}
                            className={`flex-shrink-0 w-36 md:w-auto md:flex-1 p-3.5 rounded-xl border flex flex-col justify-between cursor-pointer transition-all ${
                                activeTab === 'DELIVERING'
                                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm shadow-emerald-500/5'
                                    : 'bg-brand-bg/40 border-brand-border/60 hover:border-brand-text'
                            }`}
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-extrabold text-emerald-400 uppercase tracking-wider">Delivering</span>
                                <div className="w-5 h-5 rounded bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                                    <Truck size={11} />
                                </div>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between">
                                <span className="text-xl font-black text-brand-text">{deliveringOrders.length}</span>
                                <span className="text-[8px] text-brand-muted font-bold">Transit</span>
                            </div>
                        </div>

                    </div>
                </div>
            )}

            {/* Date Filters & Earnings Summary Bar (Archived History View only) */}
            {activeTab === 'HISTORY' && (
                <div className="glass-panel p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex flex-col gap-1">
                            <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider">Start Date</span>
                            <div 
                                className="relative cursor-pointer min-w-[145px] h-9 px-3 bg-brand-bg hover:bg-brand-card/60 border border-brand-border rounded-lg flex items-center justify-between transition-all"
                                onClick={(e) => {
                                    const input = e.currentTarget.querySelector('input');
                                    if (input) input.showPicker();
                                }}
                            >
                                <div className="flex items-center gap-2 pointer-events-none">
                                    <Calendar size={13} className="text-brand-muted" />
                                    <span className="text-xs font-semibold text-brand-text font-mono">
                                        {startDate ? formatDateToDMY(startDate) : "Select date..."}
                                    </span>
                                </div>
                                <input
                                    type="date"
                                    value={startDate}
                                    style={{ colorScheme: 'dark' }}
                                    onChange={(e) => {
                                        setStartDate(e.target.value);
                                        setSelectedOrder(null);
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1">
                            <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider">End Date</span>
                            <div 
                                className="relative cursor-pointer min-w-[145px] h-9 px-3 bg-brand-bg hover:bg-brand-card/60 border border-brand-border rounded-lg flex items-center justify-between transition-all"
                                onClick={(e) => {
                                    const input = e.currentTarget.querySelector('input');
                                    if (input) input.showPicker();
                                }}
                            >
                                <div className="flex items-center gap-2 pointer-events-none">
                                    <Calendar size={13} className="text-brand-muted" />
                                    <span className="text-xs font-semibold text-brand-text font-mono">
                                        {endDate ? formatDateToDMY(endDate) : "Select date..."}
                                    </span>
                                </div>
                                <input
                                    type="date"
                                    value={endDate}
                                    style={{ colorScheme: 'dark' }}
                                    onChange={(e) => {
                                        setEndDate(e.target.value);
                                        setSelectedOrder(null);
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                            </div>
                        </div>
                        {(startDate || endDate) && (
                            <button
                                onClick={() => {
                                    setStartDate('');
                                    setEndDate('');
                                    setSelectedOrder(null);
                                }}
                                className="h-9 px-3 border border-brand-border hover:bg-brand-card rounded-lg text-xs font-semibold text-brand-text cursor-pointer mt-4 transition-all"
                                type="button"
                            >
                                Reset Date
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-4 flex-wrap md:flex-nowrap">
                        <div className="px-4 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex flex-col">
                            <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider">Range Earnings</span>
                            <span className="text-sm font-extrabold text-emerald-500">₹{totalEarnings.toLocaleString()}</span>
                        </div>

                        <button
                            onClick={handleExportCSV}
                            disabled={orders.length === 0}
                            className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer disabled:opacity-50 disabled:pointer-events-none mt-auto"
                            type="button"
                        >
                            <Download size={14} />
                            Export CSV
                        </button>
                    </div>
                </div>
            )}

            {/* Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Orders List */}
                <div className="lg:col-span-2 glass-panel rounded-2xl p-5 space-y-4 h-fit">
                    <DataTable
                        columns={columns}
                        data={sortedOrders}
                        isLoading={ordersLoading}
                        emptyStateIcon={ClipboardList}
                        emptyStateTitle="No orders found in this stage"
                        emptyStateDescription="Tapping pipeline stages at the top dynamically filters operational counts."
                        getRowClassName={(order) => {
                            if (order._id === newOrderHighlight) {
                                return 'animate-pulse bg-primary/10 border-l-4 border-l-primary shadow-[0_0_15px_rgba(16,185,129,0.15)]';
                            }
                            if (selectedOrder?._id === order._id) {
                                return 'bg-primary/5';
                            }
                            return '';
                        }}
                        renderMobileCard={(order) => (
                            <div 
                                key={order._id} 
                                onClick={() => {
                                    setSelectedOrder(order);
                                    setAssigneeId('');
                                    setAssignError('');
                                }}
                                className={`glass-panel p-4 rounded-xl space-y-3 relative flex flex-col justify-between cursor-pointer border hover:border-primary/20 transition-all duration-300 ${
                                    order._id === newOrderHighlight
                                        ? 'animate-pulse border-primary bg-primary/15 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                                        : selectedOrder?._id === order._id 
                                            ? 'border-primary/40 shadow-sm shadow-primary/5 bg-primary/5' 
                                            : ''
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-primary text-xs">{order.orderNumber}</span>
                                    <span className={`inline-block px-2 py-0.5 rounded-full border text-[9px] font-bold ${getStatusColor(order.orderStatus)}`}>
                                        {order.orderStatus}
                                    </span>
                                </div>

                                <div className="space-y-1">
                                    <div className="text-xs font-bold text-brand-text">{order.customerId?.name || 'Customer'}</div>
                                    <div className="text-[10px] text-brand-muted flex items-center gap-2">
                                        <span>₹{order.finalTotal}</span>
                                        <span className="w-1 h-1 rounded-full bg-brand-border"></span>
                                        <span>{new Date(order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    />
                </div>

                {/* Right Side: Order Detail breakdown (Desktop view inline) */}
                <div className="hidden lg:block glass-panel rounded-2xl p-6 h-fit min-h-[400px]">
                    {renderOrderDetailInspector()}
                </div>

                {/* Mobile Slide-Up Drawer Modal */}
                {selectedOrder && (
                    <div className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/80 backdrop-blur-sm p-4">
                        <div className="bg-brand-bg border border-brand-border w-full max-h-[85vh] rounded-t-2xl overflow-y-auto p-6 space-y-6 shadow-2xl relative">
                            {/* Close cross */}
                            <button
                                onClick={() => setSelectedOrder(null)}
                                className="absolute top-4 right-4 p-1.5 rounded-full bg-brand-card hover:bg-brand-border text-brand-muted hover:text-brand-text transition-all cursor-pointer"
                            >
                                <XCircle size={18} />
                            </button>
                            
                            {renderOrderDetailInspector()}
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
