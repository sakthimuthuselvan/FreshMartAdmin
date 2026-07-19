import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import api from '../lib/api';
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
    Search,
    AlertCircle,
    UserCheck,
    CheckCircle2,
    Copy,
    Check,
    Download
} from 'lucide-react';

const STATUS_OPTIONS = [
    { label: 'All Orders', value: '' },
    { label: 'Placed', value: 'PLACED' },
    { label: 'Assigned', value: 'ASSIGNED' },
    { label: 'Preparing', value: 'PREPARING' },
    { label: 'Picked Up', value: 'PICKED_UP' },
    { label: 'Out For Delivery', value: 'OUT_FOR_DELIVERY' },
    { label: 'Delivered', value: 'DELIVERED' },
    { label: 'Cancelled', value: 'CANCELLED' }
];

export default function OrdersPage() {
    const queryClient = useQueryClient();
    const [searchParams, setSearchParams] = useSearchParams();
    const [selectedStatus, setSelectedStatus] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sortOrder, setSortOrder] = useState('desc');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [assigneeId, setAssigneeId] = useState('');
    const [assignError, setAssignError] = useState('');
    const [copied, setCopied] = useState(false);

    const queryOrderId = searchParams.get('orderId');

    // 1. Fetch Orders (filtered by status and dates)
    const { data: responseData, isLoading: ordersLoading } = useQuery({
        queryKey: ['adminOrdersList', selectedStatus, startDate, endDate],
        queryFn: async () => {
            const params = {};
            if (selectedStatus) params.status = selectedStatus;
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;
            const res = await api.get('/orders/admin', { params });
            return res.data;
        }
    });
    const orders = responseData?.orders || [];
    const totalEarnings = responseData?.totalEarnings || 0;

    const sortedOrders = [...orders].sort((a, b) => {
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
        hours = hours ? hours : 12; // the hour '0' should be '12'
        const strHours = String(hours).padStart(2, '0');
        
        return `${day}/${month}/${year} ${strHours}:${minutes} ${ampm}`;
    };

    const handleExportCSV = () => {
        if (orders.length === 0) return;

        // Construct CSV rows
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

    // 2. Fetch Active Delivery Partners
    const { data: partnersData } = useQuery({
        queryKey: ['adminActivePartners'],
        queryFn: async () => {
            const res = await api.get('/admin/partners', { params: { status: 'active' } });
            return res.data.partners;
        }
    });
    const activePartners = partnersData || [];

    // 3. Assign Partner Mutation
    const assignMutation = useMutation({
        mutationFn: async ({ orderId, deliveryPartnerId }) => {
            const res = await api.patch(`/orders/admin/${orderId}/assign`, { deliveryPartnerId });
            return res.data;
        },
        onSuccess: (data) => {
            setAssignError('');
            // Refresh order lists and local selected order state
            queryClient.invalidateQueries({ queryKey: ['adminOrdersList'] });
            setSelectedOrder(data.order);
        },
        onError: (err) => {
            setAssignError(err.response?.data?.error || 'Failed to assign delivery partner.');
        }
    });

    useEffect(() => {
        if (queryOrderId && orders.length > 0) {
            const found = orders.find(o => o._id === queryOrderId);
            if (found) {
                setSelectedOrder(found);
                // Clear search parameters from address bar silently
                searchParams.delete('orderId');
                setSearchParams(searchParams, { replace: true });
            } else if (selectedStatus !== '') {
                // If not found in the currently filtered list, reset status filter to All to locate the order
                setSelectedStatus('');
            }
        }
    }, [queryOrderId, orders, selectedStatus, searchParams, setSearchParams]);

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
            case 'ASSIGNED': return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
            default: return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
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

    return (
        <div className="p-6 space-y-6">
            {/* Top Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-brand-text">Orders</h2>
                <p className="text-xs text-brand-muted mt-1">Monitor live orders flow and assign delivery routes</p>
            </div>

            {/* Status Tabs Filter */}
            <div className="flex flex-wrap gap-1.5 pb-2">
                {STATUS_OPTIONS.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => {
                            setSelectedStatus(opt.value);
                            setSelectedOrder(null);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            selectedStatus === opt.value
                                ? 'bg-primary text-zinc-950 border-primary shadow-sm shadow-primary/10'
                                : 'border-brand-border bg-brand-card/40 text-brand-muted hover:text-brand-text'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Date Filters & Earnings Summary Bar */}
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
                    {/* Range Earnings display */}
                    <div className="px-4 py-2 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex flex-col">
                        <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider">Range Earnings</span>
                        <span className="text-sm font-extrabold text-emerald-500">₹{totalEarnings.toLocaleString()}</span>
                    </div>

                    {/* Export CSV button */}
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

            {/* Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Side: Order Stream list */}
                <div className="lg:col-span-2 glass-panel rounded-2xl p-5 space-y-4 h-fit">
                    <DataTable
                        columns={columns}
                        data={sortedOrders}
                        isLoading={ordersLoading}
                        emptyStateIcon={ClipboardList}
                        emptyStateTitle="No orders found"
                        emptyStateDescription="Try changing the status filter tabs above."
                        renderMobileCard={(order) => (
                            <div 
                                key={order._id} 
                                onClick={() => {
                                    setSelectedOrder(order);
                                    setAssigneeId('');
                                    setAssignError('');
                                }}
                                className={`glass-panel p-4 rounded-xl space-y-3 relative flex flex-col justify-between cursor-pointer border hover:border-primary/20 transition-all ${
                                    selectedOrder?._id === order._id ? 'border-primary/40 shadow-sm shadow-primary/5 bg-primary/5' : ''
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

                {/* Right Side: Order Detail breakdown */}
                <div className="glass-panel rounded-2xl p-6 h-fit min-h-[400px]">
                    {!selectedOrder ? (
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
                    ) : (
                        <div className="space-y-6">
                            {/* Summary header */}
                            <div className="flex items-center justify-between border-b border-brand-border pb-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-bold text-brand-text">{selectedOrder.orderNumber}</h3>
                                        <button
                                            onClick={handleCopyId}
                                            className={`p-1 rounded hover:bg-brand-bg/60 border border-brand-border/40 hover:border-brand-border transition-all cursor-pointer flex items-center justify-center ${copied ? 'text-emerald-500 bg-emerald-500/5' : 'text-brand-muted hover:text-brand-text bg-brand-card/40'}`}
                                            title="Copy Order ID"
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

                            {/* Delivery Assignment workflow */}
                            <div className="space-y-3 pt-2">
                                <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                                    <Truck size={12} className="text-primary" /> Delivery Partner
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
                                ) : selectedOrder.orderStatus === 'PLACED' ? (
                                    <form onSubmit={handleAssign} className="space-y-3">
                                        <div className="space-y-1.5">
                                            <select
                                                value={assigneeId}
                                                onChange={(e) => setAssigneeId(e.target.value)}
                                                className="w-full h-9 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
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
                                        No delivery partner details available.
                                    </div>
                                )}
                            </div>

                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}
