import React, { useState, useEffect } from 'react';
import api from '../lib/api';
import { useTheme } from '../contexts/ThemeContext';
import { 
    UserPlus, 
    Users2, 
    ShieldAlert, 
    Send, 
    RefreshCw, 
    KeyRound, 
    Smartphone, 
    Mail, 
    Truck, 
    UserCheck, 
    Calendar,
    ChevronRight,
    AlertCircle,
    Trash2,
    UserX,
    Search,
    Filter,
    ArrowLeft,
    Sparkles,
    X,
    Plus
} from 'lucide-react';

export default function ManagementPage() {
    const { theme } = useTheme();

    // Check logged-in user role and ID
    const userString = localStorage.getItem('user');
    let userRole = 'ADMIN';
    let currentAdminId = '';
    if (userString) {
        try {
            const parsed = JSON.parse(userString);
            userRole = parsed.role || 'ADMIN';
            currentAdminId = parsed.id || '';
        } catch (e) {}
    }

    // Active Tab state
    const [activeTab, setActiveTab] = useState('partners'); // 'partners' | 'managers'

    // Directory Lists State
    const [partners, setPartners] = useState([]);
    const [admins, setAdmins] = useState([]);
    const [loadingList, setLoadingList] = useState(false);
    const [listError, setListError] = useState('');

    // Selection & Inspector State
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [isFormOpen, setIsFormOpen] = useState(false); // Mobile register modal toggle

    // Custom Confirmation Dialog States
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [confirmTitle, setConfirmTitle] = useState('');
    const [confirmMessage, setConfirmMessage] = useState('');
    const [confirmAction, setConfirmAction] = useState(null);

    const triggerConfirm = (title, message, onConfirm) => {
        setConfirmTitle(title);
        setConfirmMessage(message);
        setConfirmAction(() => onConfirm);
        setShowConfirmModal(true);
    };

    const handleExecuteConfirm = () => {
        if (confirmAction) confirmAction();
        setShowConfirmModal(false);
    };

    // Search and Filtering States
    const [searchQuery, setSearchQuery] = useState('');
    const [vehicleFilter, setVehicleFilter] = useState('all'); // 'all' | 'bicycle' | 'bike' | 'car'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'pending'

    // Admin Creation Form States
    const [adminName, setAdminName] = useState('');
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [adminLoading, setAdminLoading] = useState(false);
    const [adminError, setAdminError] = useState('');
    const [adminSuccess, setAdminSuccess] = useState('');

    // Partner Creation Form States
    const [partnerName, setPartnerName] = useState('');
    const [partnerPhone, setPartnerPhone] = useState('');
    const [partnerEmail, setPartnerEmail] = useState('');
    const [partnerVehicle, setPartnerVehicle] = useState('bike'); // 'bicycle' | 'bike' | 'car'
    const [partnerLoading, setPartnerLoading] = useState(false);
    const [partnerError, setPartnerError] = useState('');
    const [partnerSuccess, setPartnerSuccess] = useState('');

    // Fetch Directories
    const fetchPartners = async () => {
        try {
            const res = await api.get('/admin/partners');
            setPartners(res.data.partners || []);
        } catch (err) {
            console.error('Failed to fetch partners:', err);
            setListError('Failed to load delivery partner directory.');
        }
    };

    const fetchAdmins = async () => {
        if (userRole !== 'SUPER_ADMIN') return;
        try {
            const res = await api.get('/admin/admins');
            setAdmins(res.data || []);
        } catch (err) {
            console.error('Failed to fetch admins:', err);
            setListError('Failed to load administrator directory.');
        }
    };

    const loadAllData = async () => {
        setLoadingList(true);
        setListError('');
        await Promise.all([fetchPartners(), fetchAdmins()]);
        setLoadingList(false);
    };

    useEffect(() => {
        loadAllData();
    }, []);

    // Dismiss both modal inspector and modal form
    const handleCloseModal = () => {
        setSelectedProfile(null);
        setIsFormOpen(false);
    };

    // Action handlers that auto-refresh details state
    const handleUpdatePartnerStatus = async (partnerId, newStatus) => {
        setListError('');
        try {
            await api.patch(`/admin/partners/${partnerId}/status`, { status: newStatus });
            await fetchPartners();
            if (selectedProfile && selectedProfile._id === partnerId) {
                setSelectedProfile(prev => prev ? { ...prev, status: newStatus } : null);
            }
        } catch (err) {
            setListError(err.response?.data?.error || 'Failed to update partner status.');
        }
    };

    const handleDeletePartner = (partnerId) => {
        setListError('');
        triggerConfirm(
            'Delete Delivery Partner',
            'Are you sure you want to delete this delivery partner permanently? This action cannot be undone and will erase all profile history.',
            async () => {
                try {
                    await api.delete(`/admin/partners/${partnerId}`);
                    handleCloseModal();
                    fetchPartners();
                } catch (err) {
                    setListError(err.response?.data?.error || 'Failed to delete delivery partner.');
                }
            }
        );
    };

    const handleUpdateAdminStatus = async (adminId, newStatus) => {
        setListError('');
        try {
            await api.patch(`/admin/admins/${adminId}/status`, { status: newStatus });
            await fetchAdmins();
            if (selectedProfile && selectedProfile._id === adminId) {
                setSelectedProfile(prev => prev ? { ...prev, status: newStatus } : null);
            }
        } catch (err) {
            setListError(err.response?.data?.error || 'Failed to update manager status.');
        }
    };

    const handleDeleteAdmin = (adminId) => {
        setListError('');
        triggerConfirm(
            'Delete Manager Account',
            'Are you sure you want to delete this administrator account permanently? This manager will lose access to the panel immediately.',
            async () => {
                try {
                    await api.delete(`/admin/admins/${adminId}`);
                    handleCloseModal();
                    fetchAdmins();
                } catch (err) {
                    setListError(err.response?.data?.error || 'Failed to delete manager account.');
                }
            }
        );
    };

    const handleCreateAdmin = async (e) => {
        e.preventDefault();
        setAdminError('');
        setAdminSuccess('');

        if (!adminName.trim() || !adminEmail.trim() || !adminPassword.trim()) {
            setAdminError('Please fill out all required fields.');
            return;
        }

        setAdminLoading(true);
        try {
            const res = await api.post('/admin/register', {
                name: adminName.trim(),
                email: adminEmail.trim(),
                password: adminPassword,
                role: 'ADMIN'
            });
            setAdminSuccess(res.data.message || 'Admin manager account created successfully.');
            setAdminName('');
            setAdminEmail('');
            setAdminPassword('');
            fetchAdmins();
            setTimeout(() => handleCloseModal(), 1500);
        } catch (err) {
            setAdminError(err.response?.data?.error || 'Failed to create admin manager account.');
        } finally {
            setAdminLoading(false);
        }
    };

    const handleRegisterPartner = async (e) => {
        e.preventDefault();
        setPartnerError('');
        setPartnerSuccess('');

        if (!partnerName.trim() || !partnerPhone.trim()) {
            setPartnerError('Please fill out all required fields.');
            return;
        }

        setPartnerLoading(true);
        try {
            const res = await api.post('/admin/partners/register', {
                name: partnerName.trim(),
                phone: partnerPhone.trim(),
                email: partnerEmail.trim() || undefined,
                vehicleType: partnerVehicle
            });
            setPartnerSuccess(res.data.message || 'Delivery partner registered successfully.');
            setPartnerName('');
            setPartnerPhone('');
            setPartnerEmail('');
            setPartnerVehicle('bike');
            fetchPartners();
            setTimeout(() => handleCloseModal(), 1500);
        } catch (err) {
            setPartnerError(err.response?.data?.error || 'Failed to register delivery partner.');
        } finally {
            setPartnerLoading(false);
        }
    };

    // Styling maps
    const getVehicleBadge = (vType) => {
        switch (vType) {
            case 'bicycle': return 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20';
            case 'bike': return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
            case 'car': return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20';
            default: return 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20';
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'active': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'pending': return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
            case 'inactive': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            default: return 'bg-zinc-500/10 text-zinc-600 border-zinc-500/20';
        }
    };

    // Directory list filtering logic
    const filteredPartners = partners.filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                              p.phone.includes(searchQuery) ||
                              (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesVehicle = vehicleFilter === 'all' || p.vehicleType === vehicleFilter;
        const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
        return matchesSearch && matchesVehicle && matchesStatus;
    });

    const filteredAdmins = admins.filter((a) => {
        return a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
               a.email.toLowerCase().includes(searchQuery.toLowerCase());
    });

    // Counts for stats
    const activeRidersCount = partners.filter(p => p.status === 'active').length;
    const pendingRidersCount = partners.filter(p => p.status === 'pending').length;

    // Render Side Panel / Modal Drawer Contents
    const renderWorkspaceRightPane = () => {
        if (selectedProfile) {
            return (
                <div className="flex flex-col justify-between h-full min-h-[420px]">
                    <div>
                        {/* Header Controls */}
                        <div className="flex items-center justify-between border-b border-brand-border pb-4 mb-4">
                            <button
                                onClick={handleCloseModal}
                                className="flex items-center gap-1.5 text-xs text-primary font-bold hover:underline cursor-pointer"
                            >
                                <ArrowLeft size={14} /> Back to Directory
                            </button>
                            <button onClick={handleCloseModal} className="lg:hidden text-brand-muted hover:text-brand-text cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="pb-4 mb-4 flex flex-col items-center text-center border-b border-brand-border/40">
                            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/15 flex items-center justify-center font-extrabold text-primary text-xl shadow-sm mb-3">
                                {selectedProfile.name.charAt(0).toUpperCase()}
                            </div>
                            <h3 className="text-base font-bold text-brand-text leading-tight">{selectedProfile.name}</h3>
                            <span className="text-[9px] text-brand-muted font-bold uppercase tracking-wider mt-1">
                                {selectedProfile.role === 'DELIVERY_PARTNER' ? 'Delivery Partner' : 'Store Manager'}
                            </span>
                        </div>

                        <div className="space-y-3.5">
                            <div>
                                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-brand-muted mb-1">Contact Phone</span>
                                <p className="text-xs font-bold text-brand-text bg-brand-bg border border-brand-border p-2.5 rounded-lg flex items-center gap-2">
                                    <Smartphone size={12} className="text-primary" /> {selectedProfile.phone || 'No phone registered'}
                                </p>
                            </div>

                            <div>
                                <span className="block text-[9px] font-extrabold uppercase tracking-wider text-brand-muted mb-1">Email ID</span>
                                <p className="text-xs font-bold text-brand-text bg-brand-bg border border-brand-border p-2.5 rounded-lg flex items-center gap-2">
                                    <Mail size={12} className="text-primary" /> {selectedProfile.email || 'No email registered'}
                                </p>
                            </div>

                            {selectedProfile.role === 'DELIVERY_PARTNER' && (
                                <div>
                                    <span className="block text-[9px] font-extrabold uppercase tracking-wider text-brand-muted mb-1">Assigned Vehicle</span>
                                    <p className="text-xs font-bold text-brand-text bg-brand-bg border border-brand-border p-2.5 rounded-lg flex items-center gap-2 capitalize">
                                        <Truck size={12} className="text-primary" /> {selectedProfile.vehicleType} Fleet Class
                                    </p>
                                </div>
                            )}

                            {selectedProfile.createdAt && (
                                <div>
                                    <span className="block text-[9px] font-extrabold uppercase tracking-wider text-brand-muted mb-1">Registration Date</span>
                                    <p className="text-xs font-bold text-brand-text bg-brand-bg border border-brand-border p-2.5 rounded-lg flex items-center gap-2">
                                        <Calendar size={12} className="text-primary" /> Registered: {new Date(selectedProfile.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="border-t border-brand-border pt-4 mt-5 space-y-2">
                        <div className="flex gap-2">
                            {selectedProfile.role === 'DELIVERY_PARTNER' ? (
                                selectedProfile.status === 'active' ? (
                                    <button
                                        onClick={() => handleUpdatePartnerStatus(selectedProfile._id, 'inactive')}
                                        className="flex-1 bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/20 text-amber-500 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                                    >
                                        <UserX size={14} /> Suspend Agent
                                    </button>
                                ) : (
                                    <button
                                        onClick={() => handleUpdatePartnerStatus(selectedProfile._id, 'active')}
                                        className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/20 text-emerald-500 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                                    >
                                        <UserCheck size={14} /> Activate / Approve
                                    </button>
                                )
                            ) : (
                                String(selectedProfile._id) !== String(currentAdminId) ? (
                                    (selectedProfile.status || 'active') === 'active' ? (
                                        <button
                                            onClick={() => handleUpdateAdminStatus(selectedProfile._id, 'inactive')}
                                            className="flex-1 bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/20 text-amber-500 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                                        >
                                            <UserX size={14} /> Suspend Manager
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => handleUpdateAdminStatus(selectedProfile._id, 'active')}
                                            className="flex-1 bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/20 text-emerald-500 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                                        >
                                            <UserCheck size={14} /> Reactivate Manager
                                        </button>
                                    )
                                ) : null
                            )}

                            {selectedProfile.role === 'DELIVERY_PARTNER' ? (
                                <button
                                    onClick={() => handleDeletePartner(selectedProfile._id)}
                                    className="bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 text-red-500 px-3.5 rounded-xl flex items-center justify-center cursor-pointer transition-all animate-pulse"
                                    title="Delete Rider Account"
                                >
                                    <Trash2 size={15} />
                                </button>
                            ) : (
                                String(selectedProfile._id) !== String(currentAdminId) && (
                                    <button
                                        onClick={() => handleDeleteAdmin(selectedProfile._id)}
                                        className="bg-red-500/10 hover:bg-red-500/25 border border-red-500/20 text-red-500 px-3.5 rounded-xl flex items-center justify-center cursor-pointer transition-all animate-pulse"
                                        title="Delete Manager Account"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                )
                            )}
                        </div>
                        {selectedProfile.role === 'ADMIN' && String(selectedProfile._id) === String(currentAdminId) && (
                            <p className="text-[9px] text-center text-brand-muted font-bold">
                                ℹ️ You are signed into this account. Self-deactivation controls are disabled.
                            </p>
                        )}
                    </div>
                </div>
            );
        }

        // REGISTRATION FORM VIEW
        return activeTab === 'partners' ? (
            <div className="flex flex-col justify-between h-full min-h-[420px]">
                <div>
                    <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted flex items-center gap-2">
                            <UserPlus size={15} className="text-primary animate-pulse" /> Register Delivery Partner
                        </h3>
                        <button onClick={handleCloseModal} className="lg:hidden text-brand-muted hover:text-brand-text cursor-pointer">
                            <X size={18} />
                        </button>
                    </div>

                    {partnerError && (
                        <div className="p-2.5 mb-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold">
                            {partnerError}
                        </div>
                    )}
                    {partnerSuccess && (
                        <div className="p-2.5 mb-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs font-semibold">
                            {partnerSuccess}
                        </div>
                    )}

                    <form onSubmit={handleRegisterPartner} className="space-y-3.5">
                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Rider Full Name</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="e.g. Speedy Rider John"
                                    value={partnerName}
                                    onChange={(e) => setPartnerName(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                    required
                                />
                                <UserPlus size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Phone Number</label>
                            <div className="relative">
                                <input
                                    type="tel"
                                    placeholder="e.g. 9876543210"
                                    value={partnerPhone}
                                    onChange={(e) => setPartnerPhone(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                    required
                                />
                                <Smartphone size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Email Address (Optional)</label>
                            <div className="relative">
                                <input
                                    type="email"
                                    placeholder="e.g. rider@freshmart.com"
                                    value={partnerEmail}
                                    onChange={(e) => setPartnerEmail(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                />
                                <Mail size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Vehicle Assignment</label>
                            <div className="grid grid-cols-3 gap-2 bg-brand-card/45 p-1 rounded-xl border border-brand-border">
                                {[
                                    { id: 'bicycle', label: 'Bicycle' },
                                    { id: 'bike', label: 'Motorbike' },
                                    { id: 'car', label: 'Car/Van' }
                                ].map((veh) => (
                                    <button
                                        key={veh.id}
                                        type="button"
                                        onClick={() => setPartnerVehicle(veh.id)}
                                        className={`py-1.5 text-[9px] font-bold rounded-lg transition-all cursor-pointer ${
                                            partnerVehicle === veh.id
                                                ? 'bg-primary text-zinc-950 shadow-sm font-black'
                                                : 'text-brand-muted hover:text-brand-text'
                                        }`}
                                    >
                                        {veh.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={partnerLoading}
                            className="w-full h-9 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-primary/10 transition-all disabled:opacity-50 mt-4 glow-btn text-xs"
                        >
                            {partnerLoading ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                            Register Partner
                        </button>
                    </form>
                </div>
            </div>
        ) : (
            <div className="flex flex-col justify-between h-full min-h-[420px]">
                <div>
                    <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted flex items-center gap-2">
                            <ShieldAlert size={15} className="text-primary animate-pulse" /> Create Store Manager
                        </h3>
                        <button onClick={handleCloseModal} className="lg:hidden text-brand-muted hover:text-brand-text cursor-pointer">
                            <X size={18} />
                        </button>
                    </div>

                    {adminError && (
                        <div className="p-2.5 mb-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-semibold">
                            {adminError}
                        </div>
                    )}
                    {adminSuccess && (
                        <div className="p-2.5 mb-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-xs font-semibold">
                            {adminSuccess}
                        </div>
                    )}

                    <form onSubmit={handleCreateAdmin} className="space-y-3.5">
                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Full Name</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="e.g. Sarah Connor"
                                    value={adminName}
                                    onChange={(e) => setAdminName(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                    required
                                />
                                <UserPlus size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Email Address</label>
                            <div className="relative">
                                <input
                                    type="email"
                                    placeholder="e.g. manager@freshmart.com"
                                    value={adminEmail}
                                    onChange={(e) => setAdminEmail(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                    required
                                />
                                <Mail size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[9px] font-semibold text-brand-muted uppercase tracking-wider mb-1">Password</label>
                            <div className="relative">
                                <input
                                    type="password"
                                    placeholder="Min 6 characters"
                                    value={adminPassword}
                                    onChange={(e) => setAdminPassword(e.target.value)}
                                    className="w-full h-9 text-xs rounded-lg pl-9 pr-4 input-field placeholder-brand-muted/40"
                                    required
                                    minLength={6}
                                />
                                <KeyRound size={13} className="absolute left-3 top-2.5 text-brand-muted" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={adminLoading}
                            className="w-full h-9 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-primary/10 transition-all disabled:opacity-50 mt-6 glow-btn text-xs"
                        >
                            {adminLoading ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                            Create Manager Account
                        </button>
                    </form>
                </div>
            </div>
        );
    };

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6 transition-colors duration-300 relative">
            
            {/* Header section with Dynamic Titles */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-brand-border pb-5">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-brand-text flex items-center gap-2">
                        Staff Management Workspace <Sparkles size={18} className="text-primary animate-pulse" />
                    </h1>
                    <p className="text-xs text-brand-muted mt-1.5">
                        Inspect active delivery agents, assign vehicle statuses, and create manager profiles.
                    </p>
                </div>

                {/* Header Controls (Tabs & Mobile Add FAB-trigger button) */}
                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Floating trigger button visible on mobile layout only */}
                    <button
                        onClick={() => { setSelectedProfile(null); setIsFormOpen(true); }}
                        className="lg:hidden bg-primary text-zinc-950 font-bold px-3 py-2 text-xs rounded-xl shadow-md hover:bg-primary-hover flex items-center gap-1 transition-all cursor-pointer"
                    >
                        <Plus size={14} /> Add Profile
                    </button>

                    {userRole === 'SUPER_ADMIN' && (
                        <div className="flex bg-brand-card/40 p-1 rounded-xl border border-brand-border">
                            <button
                                onClick={() => { setActiveTab('partners'); handleCloseModal(); setSearchQuery(''); }}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                    activeTab === 'partners'
                                        ? 'bg-primary text-zinc-950 shadow-sm font-black'
                                        : 'text-brand-muted hover:text-brand-text'
                                }`}
                            >
                                <Truck size={12} /> Riders
                            </button>
                            <button
                                onClick={() => { setActiveTab('managers'); handleCloseModal(); setSearchQuery(''); }}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                    activeTab === 'managers'
                                        ? 'bg-primary text-zinc-950 shadow-sm font-black'
                                        : 'text-brand-muted hover:text-brand-text'
                                }`}
                            >
                                <UserCheck size={12} /> Managers
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Dashboard Operational Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="glass-panel p-4 rounded-2xl flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-muted">Active Riders</span>
                        <h2 className="text-2xl font-black mt-1 text-emerald-500">{activeRidersCount}</h2>
                    </div>
                    <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 border border-emerald-500/15">
                        <Truck size={20} />
                    </div>
                </div>

                <div className="glass-panel p-4 rounded-2xl flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-muted">Pending Riders</span>
                        <h2 className="text-2xl font-black mt-1 text-sky-500">{pendingRidersCount}</h2>
                    </div>
                    <div className="w-10 h-10 bg-sky-500/10 rounded-xl flex items-center justify-center text-sky-500 border border-sky-500/15">
                        <Users2 size={20} />
                    </div>
                </div>

                <div className="glass-panel p-4 rounded-2xl flex items-center justify-between">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-muted">Total Managers</span>
                        <h2 className="text-2xl font-black mt-1 text-primary">{userRole === 'SUPER_ADMIN' ? admins.length : 1}</h2>
                    </div>
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary border border-primary/15">
                        <ShieldAlert size={20} />
                    </div>
                </div>
            </div>

            {/* Operational Search & Filter Control Bar */}
            <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1">
                    <input
                        type="text"
                        placeholder={`Search ${activeTab === 'partners' ? 'riders by name, phone...' : 'managers by name, email...'}`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-brand-bg border border-brand-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-brand-text focus:border-primary outline-none"
                    />
                    <Search size={14} className="absolute left-3.5 top-3.5 text-brand-muted" />
                </div>

                {activeTab === 'partners' && (
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative">
                            <select
                                value={vehicleFilter}
                                onChange={(e) => setVehicleFilter(e.target.value)}
                                className="appearance-none bg-brand-bg border border-brand-border rounded-xl px-4 py-2.5 pr-8 text-xs text-brand-text font-bold outline-none cursor-pointer"
                            >
                                <option value="all">All Vehicles</option>
                                <option value="bicycle">Bicycle</option>
                                <option value="bike">Motorbike</option>
                                <option value="car">Car/Van</option>
                            </select>
                            <Filter size={10} className="absolute right-3 top-4 text-brand-muted pointer-events-none" />
                        </div>

                        <div className="flex bg-brand-bg p-1 rounded-xl border border-brand-border">
                            {[
                                { id: 'all', label: 'All' },
                                { id: 'active', label: 'Active' },
                                { id: 'pending', label: 'Pending' },
                                { id: 'inactive', label: 'Inactive' }
                            ].map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setStatusFilter(s.id)}
                                    className={`px-3 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${
                                        statusFilter === s.id
                                            ? 'bg-brand-card shadow-sm text-brand-text border border-brand-border/40 font-black'
                                            : 'text-brand-muted hover:text-brand-text'
                                    }`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Main directory layout split list */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Pane: Staff Directory Grid List */}
                <div className="lg:col-span-7 w-full">
                    <div className="glass-panel border border-brand-border rounded-2xl p-5 min-h-[460px] flex flex-col justify-between">
                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-brand-muted border-b border-brand-border pb-3 mb-4 flex items-center justify-between">
                                <span>Directory Profiles</span>
                                <span className="text-[10px] font-black bg-brand-bg/60 border border-brand-border px-2.5 py-0.5 rounded-full text-brand-text">
                                    {activeTab === 'partners' ? `${filteredPartners.length} matching` : `${filteredAdmins.length} matching`}
                                </span>
                            </h3>

                            {loadingList ? (
                                <div className="py-24 flex flex-col items-center justify-center gap-2 text-brand-muted">
                                    <RefreshCw size={24} className="animate-spin text-primary" />
                                    <span className="text-xs font-semibold">Synchronizing catalog records...</span>
                                </div>
                            ) : activeTab === 'partners' ? (
                                filteredPartners.length === 0 ? (
                                    <div className="py-16 text-center">
                                        <Truck size={36} className="mx-auto text-brand-muted opacity-40 mb-2" />
                                        <h4 className="text-sm font-bold text-brand-text">No delivery agents match</h4>
                                        <p className="text-xs text-brand-muted mt-1">Try resetting your search query or dropdown filter tags.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1.5">
                                        {filteredPartners.map((partner) => (
                                            <div
                                                key={partner._id}
                                                onClick={() => setSelectedProfile({ ...partner, role: 'DELIVERY_PARTNER' })}
                                                className={`p-3.5 bg-brand-card/30 border rounded-xl flex items-center justify-between hover:bg-brand-card/75 transition-all cursor-pointer ${
                                                    selectedProfile && selectedProfile._id === partner._id 
                                                        ? 'border-primary/45 bg-brand-card shadow-sm shadow-primary/5' 
                                                        : 'border-brand-border'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-sm shadow-inner">
                                                        {partner.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-sm text-brand-text leading-tight">{partner.name}</h4>
                                                        <span className="text-[10px] text-brand-muted font-bold flex items-center gap-1 mt-1">
                                                            <Smartphone size={10} className="text-primary" /> {partner.phone}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex flex-col items-end gap-1.5">
                                                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${getVehicleBadge(partner.vehicleType)}`}>
                                                            {partner.vehicleType}
                                                        </span>
                                                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase border ${getStatusBadge(partner.status)}`}>
                                                            {partner.status}
                                                        </span>
                                                    </div>
                                                    <ChevronRight size={14} className="text-brand-muted" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (
                                filteredAdmins.length === 0 ? (
                                    <div className="py-16 text-center">
                                        <ShieldAlert size={36} className="mx-auto text-brand-muted opacity-40 mb-2" />
                                        <h4 className="text-sm font-bold text-brand-text">No manager accounts match</h4>
                                        <p className="text-xs text-brand-muted mt-1">Refine your search term and try again.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1.5">
                                        {filteredAdmins.map((admin) => (
                                            <div
                                                key={admin._id}
                                                onClick={() => setSelectedProfile({ ...admin, role: 'ADMIN' })}
                                                className={`p-3.5 bg-brand-card/30 border rounded-xl flex items-center justify-between hover:bg-brand-card/75 transition-all cursor-pointer ${
                                                    selectedProfile && selectedProfile._id === admin._id 
                                                        ? 'border-primary/45 bg-brand-card shadow-sm shadow-primary/5' 
                                                        : 'border-brand-border'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-sm shadow-inner">
                                                        {admin.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-sm text-brand-text leading-tight">{admin.name}</h4>
                                                        <span className="text-[10px] text-brand-muted font-bold flex items-center gap-1 mt-1">
                                                            <Mail size={10} className="text-primary" /> {admin.email}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex flex-col items-end gap-1.5">
                                                        <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[8px] font-extrabold uppercase">
                                                            {admin.role.replace('_', ' ')}
                                                        </span>
                                                        <span className={`px-2 py-0.5 rounded border text-[8px] font-extrabold uppercase ${getStatusBadge(admin.status || 'active')}`}>
                                                            {admin.status || 'active'}
                                                        </span>
                                                    </div>
                                                    <ChevronRight size={14} className="text-brand-muted" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Pane (Desktop Inline panel): always visible on desktop, hidden on mobile */}
                <div className="hidden lg:block lg:col-span-5 w-full">
                    <div className="glass-panel border border-brand-border rounded-2xl p-5 min-h-[460px]">
                        {renderWorkspaceRightPane()}
                    </div>
                </div>

            </div>

            {/* Mobile/Tablet Modal Dialog Overlay: visible when selectedProfile is set OR isFormOpen is toggled on */}
            {(selectedProfile || isFormOpen) && (
                <div className="lg:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/65 backdrop-blur-md transition-all duration-300">
                    <div className="glass-panel w-full max-w-md p-5 rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto relative animate-in fade-in zoom-in duration-200">
                        {renderWorkspaceRightPane()}
                    </div>
                </div>
            )}

            {/* Custom Confirmation Modal Dialog Overlay */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-md transition-all duration-300">
                    <div className="glass-panel w-full max-w-sm p-6 rounded-2xl shadow-xl border border-red-500/10 text-center animate-in fade-in zoom-in duration-200">
                        {/* Warnings Icon */}
                        <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/15 flex items-center justify-center text-red-500 mx-auto mb-4">
                            <ShieldAlert size={22} className="animate-bounce" />
                        </div>
                        
                        <h3 className="text-base font-black text-brand-text mb-2">{confirmTitle}</h3>
                        <p className="text-xs text-brand-muted leading-relaxed mb-6">{confirmMessage}</p>
                        
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                className="flex-1 bg-brand-bg hover:bg-brand-card/45 border border-brand-border text-brand-text font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleExecuteConfirm}
                                className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold text-xs py-2.5 rounded-xl shadow-md shadow-red-500/10 transition-all cursor-pointer"
                            >
                                Yes, Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
