import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import DataTable from '../components/DataTable';
import { 
    Users, 
    Phone, 
    ShieldCheck, 
    ShieldAlert, 
    UserX, 
    UserCheck, 
    Loader2, 
    AlertCircle,
    Calendar,
    Coins
} from 'lucide-react';

const STATUS_FILTERS = [
    { label: 'All Partners', value: '' },
    { label: 'Pending Approval', value: 'pending' },
    { label: 'Active Agents', value: 'active' },
    { label: 'Inactive / Suspended', value: 'inactive' }
];

export default function PartnersPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState('');
    const [actionError, setActionError] = useState('');
    const [loadingId, setLoadingId] = useState(null);
    const [reconcilePartner, setReconcilePartner] = useState(null);

    const reconcileMutation = useMutation({
        mutationFn: async (partnerId) => {
            const res = await api.patch(`/admin/partners/${partnerId}/reconcile`);
            return res.data;
        },
        onSuccess: () => {
            setReconcilePartner(null);
            queryClient.invalidateQueries({ queryKey: ['adminPartnersList'] });
            queryClient.invalidateQueries({ queryKey: ['adminDashboardStats'] });
        },
        onError: (err) => {
            setActionError(err.response?.data?.error || 'Failed to reconcile partner cash.');
        }
    });

    // 1. Fetch Delivery Partners
    const { data: partnersData, isLoading } = useQuery({
        queryKey: ['adminPartnersList', statusFilter],
        queryFn: async () => {
            const params = statusFilter ? { status: statusFilter } : {};
            const response = await api.get('/admin/partners', { params });
            return response.data.partners;
        }
    });

    const partners = partnersData || [];

    // 2. Update Partner Status Mutation
    const statusMutation = useMutation({
        mutationFn: async ({ partnerId, status }) => {
            const res = await api.patch(`/admin/partners/${partnerId}/status`, { status });
            return res.data;
        },
        onSuccess: () => {
            setActionError('');
            // Refresh partners list and active assignment queries
            queryClient.invalidateQueries({ queryKey: ['adminPartnersList'] });
            queryClient.invalidateQueries({ queryKey: ['adminActivePartners'] });
        },
        onError: (err) => {
            setActionError(err.response?.data?.error || 'Failed to update partner status.');
        },
        onSettled: () => {
            setLoadingId(null);
        }
    });

    const handleStatusChange = (partnerId, newStatus) => {
        setLoadingId(partnerId);
        statusMutation.mutate({ partnerId, status: newStatus });
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'active': return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
            case 'pending': return 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20';
            case 'inactive': return 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
            default: return 'bg-brand-bg border-brand-border text-brand-muted';
        }
    };

    const columns = [
        {
            accessorKey: 'name',
            header: 'NAME',
            cell: ({ row }) => (
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-xs">
                        {row.original.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold text-brand-text text-sm">{row.original.name}</span>
                </div>
            )
        },
        {
            accessorKey: 'phone',
            header: 'PHONE NUMBER',
            cell: ({ row }) => (
                <span className="font-semibold text-brand-muted flex items-center gap-1">
                    <Phone size={12} className="text-primary" /> {row.original.phone}
                </span>
            )
        },
        {
            accessorKey: 'pendingCash',
            header: 'PENDING CASH',
            cell: ({ row }) => (
                <span className={row.original.pendingCash > 0 ? 'text-amber-500 font-extrabold bg-amber-500/10 border border-amber-500/15 px-2.5 py-0.5 rounded-lg text-xs' : 'text-brand-muted font-medium'}>
                    ₹{(row.original.pendingCash || 0).toLocaleString()}
                </span>
            )
        },
        {
            accessorKey: 'status',
            header: 'APPROVAL STATUS',
            cell: ({ row }) => (
                <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold capitalize ${getStatusBadge(row.original.status)}`}>
                    {row.original.status}
                </span>
            )
        },
        {
            id: 'actions',
            header: () => <div className="text-right">OPERATION CONTROL</div>,
            cell: ({ row }) => {
                const partner = row.original;
                const isMutating = loadingId === partner._id;

                return (
                    <div className="flex justify-end gap-1.5">
                        {isMutating ? (
                            <Loader2 className="animate-spin text-primary self-center" size={16} />
                        ) : (
                            <>
                                {partner.status === 'pending' && (
                                    <>
                                        <button
                                            onClick={() => handleStatusChange(partner._id, 'active')}
                                            className="px-2.5 py-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                        >
                                            <UserCheck size={12} /> Approve
                                        </button>
                                        <button
                                            onClick={() => handleStatusChange(partner._id, 'inactive')}
                                            className="px-2.5 py-1 text-[10px] font-bold text-red-600 hover:text-red-500 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                        >
                                            <UserX size={12} /> Block
                                        </button>
                                    </>
                                )}
                                {partner.status === 'active' && (
                                    <div className="flex items-center gap-1.5">
                                        {partner.pendingCash > 0 && (
                                            <button
                                                onClick={() => setReconcilePartner(partner)}
                                                className="px-2.5 py-1 text-[10px] font-bold text-amber-500 hover:text-amber-400 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                            >
                                                <Coins size={12} /> Reconcile Cash
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleStatusChange(partner._id, 'inactive')}
                                            className="px-2.5 py-1 text-[10px] font-bold text-red-600 hover:text-red-500 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                        >
                                            <UserX size={12} /> Suspend Agent
                                        </button>
                                    </div>
                                )}
                                {partner.status === 'inactive' && (
                                    <button
                                        onClick={() => handleStatusChange(partner._id, 'active')}
                                        className="px-2.5 py-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                    >
                                        <UserCheck size={12} /> Reactivate
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                );
            }
        }
    ];

    return (
        <div className="p-6 space-y-6">
            {/* Page Header */}
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-brand-text">Delivery Partners</h2>
                <p className="text-xs text-brand-muted mt-1">Approve new agents, manage active status, and block access</p>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap gap-1.5 pb-2">
                {STATUS_FILTERS.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => setStatusFilter(opt.value)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                            statusFilter === opt.value
                                ? 'bg-primary text-zinc-950 border-primary shadow-sm shadow-primary/10'
                                : 'border-brand-border bg-brand-card/40 text-brand-muted hover:text-brand-text'
                        }`}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Error Message bar */}
            {actionError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-lg flex items-center gap-2">
                    <AlertCircle size={14} className="flex-shrink-0" />
                    <span>{actionError}</span>
                </div>
            )}

            {/* Partners Table Card */}
            <div className="glass-panel rounded-2xl p-5">
                <DataTable
                    columns={columns}
                    data={partners}
                    isLoading={isLoading}
                    emptyStateIcon={Users}
                    emptyStateTitle="No delivery partners found"
                    emptyStateDescription="Try changing the approval filter tabs above."
                    renderMobileCard={(partner) => {
                        const isMutating = loadingId === partner._id;
                        return (
                            <div key={partner._id} className="glass-panel p-4 rounded-xl space-y-3 relative flex flex-col justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-xs">
                                        {partner.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-brand-text text-sm leading-none">{partner.name}</h4>
                                        <span className={`inline-block px-2 py-0.5 rounded-full border text-[8px] font-bold capitalize mt-1.5 ${getStatusBadge(partner.status)}`}>
                                            {partner.status}
                                        </span>
                                    </div>
                                </div>

                                {partner.pendingCash > 0 && (
                                    <div className="flex items-center justify-between text-xs py-1 border-t border-brand-border/20">
                                        <span className="text-brand-muted font-medium">Pending Cash:</span>
                                        <span className="text-amber-500 font-extrabold bg-amber-500/10 border border-amber-500/15 px-2 py-0.5 rounded-md text-[10px]">
                                            ₹{(partner.pendingCash || 0).toLocaleString()}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center justify-between border-t border-brand-border/40 pt-2.5">
                                    <span className="text-[10px] text-brand-muted flex items-center gap-1">
                                        <Phone size={10} className="text-primary" /> {partner.phone}
                                    </span>
                                    
                                    <div className="flex gap-1 flex-wrap">
                                        {isMutating ? (
                                            <Loader2 className="animate-spin text-primary self-center" size={14} />
                                        ) : (
                                            <>
                                                {partner.status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleStatusChange(partner._id, 'active')}
                                                            className="px-2 py-0.5 text-[9px] font-bold text-emerald-600 bg-emerald-500/5 border border-emerald-500/10 rounded cursor-pointer transition-all"
                                                        >
                                                            Approve
                                                        </button>
                                                        <button
                                                            onClick={() => handleStatusChange(partner._id, 'inactive')}
                                                            className="px-2 py-0.5 text-[9px] font-bold text-red-600 bg-red-500/5 border border-red-500/10 rounded cursor-pointer transition-all"
                                                        >
                                                            Block
                                                        </button>
                                                    </>
                                                )}
                                                {partner.status === 'active' && (
                                                    <div className="flex items-center gap-1">
                                                        {partner.pendingCash > 0 && (
                                                            <button
                                                                onClick={() => setReconcilePartner(partner)}
                                                                className="px-2 py-0.5 text-[9px] font-bold text-amber-500 bg-amber-500/5 border border-amber-500/10 rounded cursor-pointer transition-all flex items-center gap-0.5"
                                                            >
                                                                Reconcile
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleStatusChange(partner._id, 'inactive')}
                                                            className="px-2 py-0.5 text-[9px] font-bold text-red-600 bg-red-500/5 border border-red-500/10 rounded cursor-pointer transition-all"
                                                        >
                                                            Suspend
                                                        </button>
                                                    </div>
                                                )}
                                                {partner.status === 'inactive' && (
                                                    <button
                                                        onClick={() => handleStatusChange(partner._id, 'active')}
                                                        className="px-2 py-0.5 text-[9px] font-bold text-emerald-600 bg-emerald-500/5 border border-emerald-500/10 rounded cursor-pointer transition-all"
                                                    >
                                                        Reactivate
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    }}
                />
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
                                Confirm physical collection of <span className="font-extrabold text-primary">₹{(reconcilePartner.pendingCash || 0).toLocaleString()}</span> from <span className="font-bold text-brand-text">{reconcilePartner.name}</span>.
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
                                type="button"
                                onClick={() => reconcileMutation.mutate(reconcilePartner._id)}
                                disabled={reconcileMutation.isLoading}
                                className="h-9 px-4 bg-amber-500 hover:bg-amber-600 text-zinc-950 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 transition-all flex items-center gap-1.5"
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
