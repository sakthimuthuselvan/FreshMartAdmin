import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import api from '../lib/api';
import { 
    Truck, 
    User, 
    Phone, 
    MapPin, 
    ShoppingBag, 
    LogOut, 
    CheckCircle, 
    AlertCircle, 
    Loader2, 
    ChevronRight, 
    Clock, 
    Power,
    CheckCircle2,
    Calendar,
    ArrowLeft,
    Navigation,
    PackageCheck,
    Check,
    XCircle,
    Coins
} from 'lucide-react';

const TIMELINE_STEPS = [
    { status: 'ASSIGNED', label: 'Assigned' },
    { status: 'PREPARING', label: 'Preparing' },
    { status: 'PICKED_UP', label: 'Picked Up' },
    { status: 'OUT_FOR_DELIVERY', label: 'Delivering' },
    { status: 'DELIVERED', label: 'Delivered' }
];

const SwipeSlider = ({ label, onConfirm, disabled, themeColor = 'bg-primary text-zinc-950' }) => {
    const [val, setVal] = useState(0);

    const handleChange = (e) => {
        const value = parseInt(e.target.value, 10);
        setVal(value);
    };

    const handleRelease = () => {
        if (val >= 90) {
            onConfirm();
        }
        setVal(0);
    };

    return (
        <div className="relative w-full h-12 bg-brand-bg/60 border border-brand-border rounded-xl flex items-center justify-center overflow-hidden">
            {/* Filled background progress */}
            <div 
                className="absolute left-0 top-0 bottom-0 bg-primary/20 transition-all duration-75 pointer-events-none" 
                style={{ width: `${val}%` }}
            />
            
            {/* Sliding text guide */}
            <span className="absolute text-[11px] font-black tracking-wide text-brand-muted select-none pointer-events-none uppercase">
                {val > 70 ? "Release to Confirm" : label}
            </span>

            <input
                type="range"
                min="0"
                max="100"
                value={val}
                disabled={disabled}
                onChange={handleChange}
                onMouseUp={handleRelease}
                onTouchEnd={handleRelease}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                style={{ WebkitAppearance: 'none' }}
            />
            
            {/* Custom slider handle thumb mimicking swipe */}
            <div 
                className={`absolute left-1 w-10 h-10 rounded-lg flex items-center justify-center shadow-md pointer-events-none transition-all duration-75 ${themeColor}`}
                style={{ left: `calc(${val}% * 0.82 + 4px)` }}
            >
                {disabled ? (
                    <Loader2 className="animate-spin" size={14} />
                ) : (
                    <ChevronRight size={18} className="stroke-[3]" />
                )}
            </div>
        </div>
    );
};

export default function PartnerDashboard() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [actionError, setActionError] = useState('');
    const [isCancelling, setIsCancelling] = useState(false);

    const mapContainerRef = useRef(null);
    const mapInstance = useRef(null);

    useEffect(() => {
        if (!selectedOrder || !mapContainerRef.current) return;

        // Default store coordinates (Chennai center setup)
        const storeLat = 13.0406;
        const storeLng = 80.2337;
        const destLat = selectedOrder.address?.latitude || storeLat;
        const destLng = selectedOrder.address?.longitude || storeLng;

        // Give React DOM a tiny tick to paint container layout bounds before initializing Leaflet
        const timer = setTimeout(() => {
            if (!mapContainerRef.current) return;
            
            if (!mapInstance.current) {
                mapInstance.current = L.map(mapContainerRef.current, {
                    zoomControl: false,
                    attributionControl: false
                }).setView([storeLat, storeLng], 13);

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapInstance.current);

                const storeIcon = L.divIcon({
                    className: 'bg-zinc-950 text-primary border border-brand-border px-1.5 py-0.5 rounded text-[8px] font-black text-center whitespace-nowrap shadow-md',
                    html: '🏪 FRESHMART',
                    iconSize: [80, 20],
                    iconAnchor: [40, 10]
                });

                const destIcon = L.divIcon({
                    className: 'bg-amber-500 text-zinc-950 px-1.5 py-0.5 rounded text-[8px] font-black text-center whitespace-nowrap shadow-md',
                    html: '📍 DELIVERY',
                    iconSize: [70, 20],
                    iconAnchor: [35, 10]
                });

                // Add Store Marker
                const storeMarker = L.marker([storeLat, storeLng], { icon: storeIcon }).addTo(mapInstance.current);

                // Add Destination Marker (if coordinates present)
                if (selectedOrder.address?.latitude && selectedOrder.address?.longitude) {
                    const destMarker = L.marker([destLat, destLng], { icon: destIcon }).addTo(mapInstance.current);

                    // Draw route polyline
                    L.polyline([[storeLat, storeLng], [destLat, destLng]], {
                        color: '#a3e635',
                        weight: 3.5,
                        dashArray: '5, 8'
                    }).addTo(mapInstance.current);

                    // Fit map view boundary
                    const group = new L.featureGroup([storeMarker, destMarker]);
                    mapInstance.current.fitBounds(group.getBounds().pad(0.2));
                } else {
                    mapInstance.current.setView([storeLat, storeLng], 14);
                }
            }
        }, 100);

        return () => {
            clearTimeout(timer);
            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, [selectedOrder]);

    // Fetch local user metadata
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : null;

    // 1. Fetch Partner Profile (including availability)
    const { data: profileData } = useQuery({
        queryKey: ['partnerProfile'],
        queryFn: async () => {
            const res = await api.get('/partner/profile');
            return res.data.partner;
        }
    });
    const profile = profileData || {};
    const isOnline = profile.isAvailable ?? false;

    // 2. Fetch Assigned Orders
    const { data: ordersData, isLoading: ordersLoading } = useQuery({
        queryKey: ['partnerOrdersList'],
        queryFn: async () => {
            const res = await api.get('/orders/partner');
            return res.data.orders;
        }
    });
    const orders = ordersData || [];

    // 3. Toggle Availability Mutation
    const toggleAvailabilityMutation = useMutation({
        mutationFn: async (isAvailable) => {
            const res = await api.patch('/partner/availability', { isAvailable });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['partnerProfile'] });
        }
    });

    // 4. Update Order Status Mutation
    const updateStatusMutation = useMutation({
        mutationFn: async ({ orderId, status }) => {
            const res = await api.patch(`/orders/partner/${orderId}/status`, { status });
            return res.data;
        },
        onSuccess: (data) => {
            setActionError('');
            setIsCancelling(false);
            queryClient.invalidateQueries({ queryKey: ['partnerOrdersList'] });
            // Close detail sheet on complete delivery/cancel
            if (data.order.orderStatus === 'DELIVERED' || data.order.orderStatus === 'CANCELLED') {
                setSelectedOrder(null);
            } else {
                setSelectedOrder(data.order);
            }
        },
        onError: (err) => {
            setActionError(err.response?.data?.error || 'Failed to update order status.');
        }
    });

    const handleToggleDuty = () => {
        toggleAvailabilityMutation.mutate(!isOnline);
    };

    const handleLogout = () => {
        localStorage.clear();
        navigate('/');
    };

    // Calculate delivery metrics
    const activeOrders = orders.filter(o => o.orderStatus !== 'DELIVERED' && o.orderStatus !== 'CANCELLED');
    const completedOrders = orders.filter(o => o.orderStatus === 'DELIVERED');
    const cancelledOrders = orders.filter(o => o.orderStatus === 'CANCELLED');

    const pendingReconciliationCash = orders
        .filter(o => o.orderStatus === 'DELIVERED' && o.paymentMethod === 'COD' && o.paymentStatus === 'PENDING')
        .reduce((sum, o) => sum + (o.finalTotal || 0), 0);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'DELIVERED': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'CANCELLED': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            case 'ASSIGNED': return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
            default: return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
        }
    };

    // Helper to get active step index
    const getActiveStepIndex = (status) => {
        return TIMELINE_STEPS.findIndex(step => step.status === status);
    };

    // Renders the Contextual primary button
    const renderContextualButton = (order) => {
        const currentStatus = order.orderStatus;
        let buttonText = '';
        let nextStatus = '';
        let buttonColor = 'bg-primary text-zinc-950';

        switch (currentStatus) {
            case 'ASSIGNED':
                buttonText = 'Swipe to prepare order';
                nextStatus = 'PREPARING';
                buttonColor = 'bg-sky-500 text-white';
                break;
            case 'PREPARING':
                buttonText = 'Swipe to pick up package';
                nextStatus = 'PICKED_UP';
                buttonColor = 'bg-amber-500 text-white';
                break;
            case 'PICKED_UP':
                buttonText = 'Swipe to start delivery';
                nextStatus = 'OUT_FOR_DELIVERY';
                buttonColor = 'bg-indigo-500 text-white';
                break;
            case 'OUT_FOR_DELIVERY':
                buttonText = 'Swipe to complete delivery';
                nextStatus = 'DELIVERED';
                buttonColor = 'bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/15';
                break;
            default:
                return null;
        }

        return (
            <div className="space-y-3">
                <SwipeSlider
                    label={buttonText}
                    themeColor={buttonColor}
                    disabled={updateStatusMutation.isLoading}
                    onConfirm={() => updateStatusMutation.mutate({ orderId: order._id, status: nextStatus })}
                />

                {/* Cancel option */}
                {!isCancelling ? (
                    <button
                        type="button"
                        onClick={() => setIsCancelling(true)}
                        className="w-full text-center text-[10px] font-bold text-brand-muted hover:text-red-500 transition-colors cursor-pointer"
                    >
                        Report Issue / Cancel Route
                    </button>
                ) : (
                    <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-xl space-y-2 text-center">
                        <p className="text-[10px] text-red-500 font-semibold">Are you sure you want to cancel this route assignment?</p>
                        <div className="flex gap-2 justify-center">
                            <button
                                type="button"
                                onClick={() => updateStatusMutation.mutate({ orderId: order._id, status: 'CANCELLED' })}
                                className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-[9px] font-bold rounded-lg cursor-pointer transition-colors"
                            >
                                Yes, Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsCancelling(false)}
                                className="px-3 py-1 bg-brand-card border border-brand-border text-brand-text text-[9px] font-bold rounded-lg cursor-pointer transition-colors"
                            >
                                No, Keep Route
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-brand-bg text-brand-text flex flex-col">
            
            {/* Header Shell Bar */}
            <header className="sticky top-0 z-10 glass-panel border-b border-brand-border/60 py-3.5 px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-primary text-zinc-950">
                        <Truck size={18} />
                    </div>
                    <div>
                        <h2 className="font-extrabold text-sm leading-none text-brand-text">{profile.name || user?.name || 'Partner'}</h2>
                        <span className="text-[10px] text-brand-muted mt-0.5 block">{profile.phone || user?.phone}</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Duty status toggle switch */}
                    <button
                        onClick={handleToggleDuty}
                        disabled={toggleAvailabilityMutation.isLoading}
                        className={`h-8 px-3.5 rounded-xl text-[10px] font-black flex items-center gap-1.5 transition-all cursor-pointer duration-300 shadow-md ${
                            isOnline 
                                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-zinc-950 shadow-emerald-500/20 active:scale-95' 
                                : 'bg-gradient-to-r from-rose-500 to-red-600 text-white shadow-rose-500/20 active:scale-95'
                        }`}
                    >
                        <span className={`w-1.5 h-1.5 rounded-full bg-white ${isOnline ? 'animate-ping' : ''}`} />
                        {isOnline ? 'ON DUTY' : 'OFF DUTY'}
                    </button>

                    <button
                        onClick={handleLogout}
                        className="p-2 border border-brand-border rounded-full text-brand-muted hover:text-red-500 hover:bg-red-500/5 cursor-pointer transition-all"
                        title="Log out"
                    >
                        <LogOut size={14} />
                    </button>
                </div>
            </header>

            {/* Main view container */}
            <main className="flex-1 p-4 max-w-lg mx-auto w-full space-y-5">
                
                {/* Visual statistics strip cards */}
                {!selectedOrder && (
                    <>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="glass-panel p-3.5 rounded-2xl border border-brand-border/60 text-center space-y-1">
                                <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider block">Active</span>
                                <div className="text-lg font-extrabold text-primary">{activeOrders.length}</div>
                            </div>
                            <div className="glass-panel p-3.5 rounded-2xl border border-brand-border/60 text-center space-y-1">
                                <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider block">Completed</span>
                                <div className="text-lg font-extrabold text-emerald-500">{completedOrders.length}</div>
                            </div>
                            <div className="glass-panel p-3.5 rounded-2xl border border-brand-border/60 text-center space-y-1">
                                <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider block">Cancelled</span>
                                <div className="text-lg font-extrabold text-red-500">{cancelledOrders.length}</div>
                            </div>
                        </div>

                        {/* COD Cash Wallet Card */}
                        <div className="glass-panel p-4 rounded-2xl border border-brand-border/60 flex items-center justify-between bg-gradient-to-b from-brand-card to-brand-card/75">
                            <div className="space-y-1">
                                <span className="text-[9px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1">
                                    <Coins size={11} className="text-amber-500" /> Pending Cash Handover
                                </span>
                                <div className="text-xl font-extrabold text-brand-text">
                                    ₹{pendingReconciliationCash.toLocaleString()}
                                </div>
                            </div>
                            <div className={`px-2.5 py-1 rounded-xl text-[9px] font-bold border transition-all ${
                                pendingReconciliationCash > 0
                                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse'
                                    : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            }`}>
                                {pendingReconciliationCash > 0 ? 'Reconciliation Required' : 'Ledger Settled'}
                            </div>
                        </div>
                    </>
                )}

                {/* Active Deliveries Header */}
                {!selectedOrder ? (
                    <>
                        {/* Live availability alert banner */}
                        {!isOnline && (
                            <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-amber-500 text-xs flex items-start gap-2.5">
                                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                                <div>
                                    <span className="font-bold">You are currently Off Duty.</span>
                                    <p className="text-[10px] text-amber-500/70 mt-0.5">Toggle "On Duty" in the top bar to signal availability for order assignments.</p>
                                </div>
                            </div>
                        )}

                        <div className="space-y-3">
                            <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wider pl-1 flex items-center gap-1.5">
                                <Clock size={12} className="text-primary" /> Active Assignments ({activeOrders.length})
                            </h3>

                            {ordersLoading ? (
                                <div className="flex flex-col items-center justify-center py-16 gap-2">
                                    <Loader2 className="animate-spin text-primary" size={24} />
                                    <p className="text-[10px] text-brand-muted">Fetching routes...</p>
                                </div>
                            ) : activeOrders.length === 0 ? (
                                <div className="glass-panel rounded-2xl p-8 text-center space-y-2 border border-dashed border-brand-border/80">
                                    <Truck className="mx-auto text-brand-muted opacity-50" size={32} />
                                    <h4 className="text-xs font-bold text-brand-text">No active routes</h4>
                                    <p className="text-[10px] text-brand-muted max-w-[200px] mx-auto">
                                        Once the store administrator assigns an order, it will appear here instantly.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {activeOrders.map((order) => (
                                        <div 
                                            key={order._id}
                                            onClick={() => {
                                                setSelectedOrder(order);
                                                setActionError('');
                                                setIsCancelling(false);
                                            }}
                                            className="glass-panel p-4 rounded-2xl border border-brand-border/60 hover:border-primary/20 hover:shadow-sm cursor-pointer transition-all flex items-center justify-between"
                                        >
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-extrabold text-primary text-xs">{order.orderNumber}</span>
                                                    <span className={`inline-block px-2 py-0.5 rounded-full border text-[8px] font-bold ${getStatusBadge(order.orderStatus)}`}>
                                                        {order.orderStatus}
                                                    </span>
                                                </div>

                                                <div className="space-y-0.5">
                                                    <div className="text-xs font-bold text-brand-text">{order.address?.addressName}</div>
                                                    <p className="text-[10px] text-brand-muted truncate max-w-[240px]">{order.address?.houseNo}, {order.address?.street}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 text-brand-muted">
                                                <span className="text-xs font-bold text-brand-text">₹{order.finalTotal}</span>
                                                <ChevronRight size={16} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Order Delivery history */}
                        {completedOrders.length > 0 && (
                            <div className="space-y-3 pt-3">
                                <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wider pl-1 flex items-center gap-1.5">
                                    <CheckCircle className="text-emerald-500" size={12} /> Delivery Logs
                                </h3>

                                <div className="space-y-2.5">
                                    {completedOrders.map((order) => (
                                        <div key={order._id} className="glass-panel p-3.5 rounded-xl border border-brand-border/40 flex items-center justify-between opacity-70">
                                            <div className="space-y-1">
                                                <div className="text-[10px] font-bold text-brand-text flex items-center gap-1.5">
                                                    <span className="text-primary font-bold">{order.orderNumber}</span>
                                                    <span className={`inline-block px-1.5 py-0.2 rounded text-[7px] font-bold ${getStatusBadge(order.orderStatus)}`}>
                                                        {order.orderStatus}
                                                    </span>
                                                </div>
                                                <div className="text-[9px] text-brand-muted">Total: ₹{order.finalTotal}</div>
                                            </div>
                                            <span className="text-[8px] text-brand-muted">
                                                {new Date(order.updatedAt || order.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    
                    /* Detailed Delivery Sheet View */
                    <div className="space-y-5">
                        {/* Back navigation header */}
                        <button
                            onClick={() => setSelectedOrder(null)}
                            className="flex items-center gap-1 text-[10px] font-extrabold text-brand-muted hover:text-brand-text transition-all cursor-pointer uppercase tracking-wider"
                        >
                            <ArrowLeft size={14} /> Back to dashboard
                        </button>

                        <div className="glass-panel p-5 rounded-2xl space-y-6">
                            
                            {/* Summary header */}
                            <div className="flex items-center justify-between border-b border-brand-border pb-4">
                                <div>
                                    <span className="text-[10px] text-brand-muted">ASSIGNED ROUTE</span>
                                    <h3 className="text-base font-extrabold text-primary leading-tight mt-0.5">{selectedOrder.orderNumber}</h3>
                                </div>
                                <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[9px] font-bold ${getStatusBadge(selectedOrder.orderStatus)}`}>
                                    {selectedOrder.orderStatus}
                                </span>
                            </div>

                            {/* visual progress timeline */}
                            <div className="space-y-3.5 px-1 py-1">
                                <div className="relative flex justify-between items-center w-full">
                                    {/* Line connecting the steps */}
                                    <div className="absolute left-0 right-0 top-3 h-0.5 bg-brand-border z-0"></div>
                                    <div 
                                        className="absolute left-0 top-3 h-0.5 bg-primary transition-all duration-300 z-0" 
                                        style={{ width: `${(getActiveStepIndex(selectedOrder.orderStatus) / (TIMELINE_STEPS.length - 1)) * 100}%` }}
                                    ></div>

                                    {TIMELINE_STEPS.map((step, idx) => {
                                        const isActive = getActiveStepIndex(selectedOrder.orderStatus) >= idx;
                                        const isCurrent = getActiveStepIndex(selectedOrder.orderStatus) === idx;

                                        return (
                                            <div key={step.status} className="relative z-10 flex flex-col items-center">
                                                <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                                                    isCurrent 
                                                        ? 'bg-primary border-primary text-zinc-950 scale-110 shadow-md shadow-primary/25'
                                                        : isActive
                                                            ? 'bg-primary/20 border-primary text-primary'
                                                            : 'bg-brand-bg border-brand-border text-brand-muted'
                                                }`}>
                                                    {isActive && !isCurrent ? (
                                                        <Check size={12} className="stroke-[3]" />
                                                    ) : (
                                                        <span className="text-[9px] font-extrabold">{idx + 1}</span>
                                                    )}
                                                </div>
                                                <span className={`text-[8px] font-bold mt-1.5 ${
                                                    isCurrent 
                                                        ? 'text-primary' 
                                                        : isActive 
                                                            ? 'text-brand-text' 
                                                            : 'text-brand-muted'
                                                }`}>
                                                    {step.label}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Customer Profile card */}
                            <div className="space-y-3.5 border-b border-brand-border/40 pb-4 pt-1">
                                <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                                    <User size={12} className="text-primary" /> Recipient Details
                                </h4>
                                <div className="space-y-2 pl-2">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="text-xs font-bold text-brand-text">{selectedOrder.customerId?.name || 'Customer'}</div>
                                            <div className="text-[9px] text-brand-muted mt-0.5">Phone: {selectedOrder.customerId?.phone}</div>
                                        </div>
                                        {/* Direct dial call trigger */}
                                        <a 
                                            href={`tel:${selectedOrder.address?.phone || selectedOrder.customerId?.phone}`}
                                            className="h-8 w-8 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/20 rounded-full flex items-center justify-center cursor-pointer transition-all"
                                        >
                                            <Phone size={14} />
                                        </a>
                                    </div>
                                </div>
                            </div>

                            {/* Shipping destination */}
                            <div className="space-y-3 border-b border-brand-border/40 pb-4">
                                <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                                    <MapPin size={12} className="text-primary" /> Delivery Destination
                                </h4>
                                <div className="space-y-1.5 pl-2 text-[10px] text-brand-muted">
                                    <div className="font-semibold text-brand-text">{selectedOrder.address?.addressName}</div>
                                    <div>{selectedOrder.address?.houseNo}, {selectedOrder.address?.street}</div>
                                    {selectedOrder.address?.landmark && (
                                        <div className="italic text-brand-muted/80">Landmark: {selectedOrder.address?.landmark}</div>
                                    )}
                                    <div className="text-primary">Delivery Contact: {selectedOrder.address?.phone}</div>
                                </div>

                                {/* Interactive Route Map */}
                                <div className="pl-2 pr-2 py-1 relative z-0">
                                    <div 
                                        ref={mapContainerRef} 
                                        className="w-full h-40 rounded-xl border border-brand-border/40 overflow-hidden relative" 
                                    />
                                </div>

                                <div className="pl-2 pt-1.5">
                                    <a
                                        href={`https://www.google.com/maps/dir/?api=1&destination=${selectedOrder.address?.latitude},${selectedOrder.address?.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="h-9 px-4 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 hover:border-primary/30 rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs font-bold cursor-pointer w-full text-center"
                                    >
                                        <Navigation size={12} className="animate-pulse" />
                                        Open Google Maps Route
                                    </a>
                                </div>
                            </div>

                            {/* Product Items Summary */}
                            <div className="space-y-3 border-b border-brand-border/40 pb-4">
                                <h4 className="text-[10px] font-bold text-brand-muted uppercase tracking-wider flex items-center gap-1.5">
                                    <ShoppingBag size={12} className="text-primary" /> Cargo Breakdown
                                </h4>
                                <div className="space-y-2 pl-2 text-[10px] text-brand-text">
                                    {selectedOrder.items?.map((item) => (
                                        <div key={item.productId} className="flex justify-between items-center">
                                            <div className="truncate max-w-[190px]">
                                                {item.productName}
                                                <span className="text-[9px] text-brand-muted ml-1">x{item.quantity}</span>
                                            </div>
                                            <span className="font-bold">₹{item.total}</span>
                                        </div>
                                    ))}
                                    <div className="flex justify-between border-t border-brand-border/40 pt-2 text-xs font-extrabold text-brand-text">
                                        <span>Collect COD Price</span>
                                        <span className="text-primary">₹{selectedOrder.finalTotal}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Error Alert Bar */}
                            {actionError && (
                                <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] rounded-xl flex items-center gap-1.5">
                                    <AlertCircle size={14} className="flex-shrink-0" />
                                    <span>{actionError}</span>
                                </div>
                            )}

                            {/* Contextual Action Button wrapper */}
                            <div className="pt-2">
                                {renderContextualButton(selectedOrder)}
                            </div>

                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
