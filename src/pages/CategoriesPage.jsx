import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import DataTable from '../components/DataTable';
import { 
    Plus, 
    Search, 
    Edit3, 
    Trash2, 
    X, 
    Folder, 
    Loader2, 
    Sparkles, 
    AlertTriangle,
    UploadCloud,
    Sliders
} from 'lucide-react';

const PRESET_IMAGES = [
    { name: 'Vegetables', url: 'https://images.unsplash.com/photo-1566385101042-1a0aa0c1268c?w=400' },
    { name: 'Fruits', url: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=400' },
    { name: 'Dairy & Eggs', url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400' },
    { name: 'Bakery', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400' },
    { name: 'Beverages', url: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=400' }
];

export default function CategoriesPage() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    
    // Modal states for Category CRUD
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [statusFilter, setStatusFilter] = useState('active');

    // Category Bulk Rule Modal states
    const [isCategoryRuleOpen, setIsCategoryRuleOpen] = useState(false);
    const [ruleCategoryId, setRuleCategoryId] = useState('');
    const [ruleActionType, setRuleActionType] = useState('discount_percent');
    const [ruleValue, setRuleValue] = useState('');
    const [ruleLoading, setRuleLoading] = useState(false);
    const [ruleMessage, setRuleMessage] = useState('');

    // Form field states
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadMode, setUploadMode] = useState('file');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [formError, setFormError] = useState('');
    const [mutationLoading, setMutationLoading] = useState(false);

    // 1. Fetch Categories (Include Inactive for Admin View)
    const { data: categoriesData, isLoading } = useQuery({
        queryKey: ['adminCategories'],
        queryFn: async () => {
            const res = await api.get('/categories', { params: { includeInactive: 'true' } });
            return res.data.categories;
        }
    });

    const categories = categoriesData || [];

    // Filter categories locally by search text and active status
    const filteredCategories = categories.filter(category => {
        const matchesSearch = category.name.toLowerCase().includes(search.toLowerCase()) ||
            (category.description && category.description.toLowerCase().includes(search.toLowerCase()));
        const isCatActive = category.isActive !== false;
        const matchesStatus = statusFilter === 'all' || 
            (statusFilter === 'active' && isCatActive) || 
            (statusFilter === 'inactive' && !isCatActive);
        return matchesSearch && matchesStatus;
    });

    // Open Category Bulk Rule Modal
    const openCategoryRuleModal = (catId = '') => {
        setRuleCategoryId(catId || categories[0]?._id || '');
        setRuleActionType('discount_percent');
        setRuleValue('');
        setRuleMessage('');
        setIsCategoryRuleOpen(true);
    };

    // Apply Category Bulk Rule Handler
    const handleApplyCategoryRule = async (e) => {
        e.preventDefault();
        if (!ruleCategoryId || !ruleValue) return;
        setRuleLoading(true);
        setRuleMessage('');
        try {
            const res = await api.patch('/products/category-bulk-update', {
                categoryId: ruleCategoryId,
                actionType: ruleActionType,
                value: Number(ruleValue)
            });
            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            setRuleMessage(res.data.message || 'Category products updated successfully!');
            setTimeout(() => {
                setIsCategoryRuleOpen(false);
                setRuleMessage('');
                setRuleValue('');
            }, 1400);
        } catch (err) {
            setRuleMessage(err.response?.data?.error || 'Failed to update category products.');
        } finally {
            setRuleLoading(false);
        }
    };

    // 2. Open Add/Edit Modal
    const openFormModal = (category = null) => {
        setFormError('');
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');

        if (category) {
            setEditingCategory(category);
            setName(category.name);
            setDescription(category.description || '');
            setImageUrl(category.image || '');
            setPreviewUrl(category.image || '');
            setIsActive(category.isActive !== false);
            setUploadMode('file');
        } else {
            setEditingCategory(null);
            setName('');
            setDescription('');
            setImageUrl('');
            setPreviewUrl('');
            setIsActive(true);
            setUploadMode('file');
        }
        setIsFormOpen(true);
    };

    const closeFormModal = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setIsFormOpen(false);
    };

    // Toggle Category Status (Confirmation required for deactivation)
    const handleToggleCategoryStatus = async (category) => {
        if (category.isActive !== false) {
            setDeletingId(category._id);
            setIsDeleteOpen(true);
        } else {
            try {
                await api.put(`/categories/${category._id}`, { isActive: true });
                queryClient.invalidateQueries({ queryKey: ['adminCategories'] });
            } catch (err) {
                console.error('Failed to activate category', err);
            }
        }
    };

    // 3. Save Category Handler
    const handleSaveCategory = async (e) => {
        e.preventDefault();
        if (name.trim().length < 2) {
            setFormError('Category name must be at least 2 characters.');
            return;
        }

        setMutationLoading(true);
        setFormError('');

        try {
            let finalImageUrl = imageUrl;

            if (uploadMode === 'file') {
                if (selectedFile) {
                    setUploading(true);
                    const formData = new FormData();
                    formData.append('image', selectedFile);

                    const uploadRes = await api.post('/admin/products/upload', formData, {
                        headers: { 'Content-Type': 'multipart/form-data' }
                    });
                    finalImageUrl = uploadRes.data.url;
                } else {
                    finalImageUrl = previewUrl.startsWith('blob:') ? '' : previewUrl;
                }
            } else {
                finalImageUrl = imageUrl;
            }

            const payload = {
                name: name.trim(),
                description: description.trim(),
                image: finalImageUrl,
                isActive
            };

            if (editingCategory) {
                await api.put(`/categories/${editingCategory._id}`, payload);
            } else {
                await api.post('/categories', payload);
            }

            queryClient.invalidateQueries({ queryKey: ['adminCategories'] });
            closeFormModal();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to save category. Ensure name is unique.');
        } finally {
            setMutationLoading(false);
            setUploading(false);
        }
    };

    // 4. Delete/Deactivate Category Handlers
    const confirmDelete = (id) => {
        setDeletingId(id);
        setIsDeleteOpen(true);
    };

    const handleDeleteCategory = async () => {
        if (!deletingId) return;
        setMutationLoading(true);
        try {
            await api.delete(`/categories/${deletingId}`);
            queryClient.invalidateQueries({ queryKey: ['adminCategories'] });
            setIsDeleteOpen(false);
        } catch (err) {
            console.error('Delete error', err);
        } finally {
            setMutationLoading(false);
            setDeletingId(null);
        }
    };

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setFormError('');
    };

    const handleRemoveImage = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setImageUrl('');
    };

    const columns = [
        {
            accessorKey: 'image',
            header: 'IMAGE',
            cell: ({ row }) => {
                const category = row.original;
                return category.image ? (
                    <img 
                        src={category.image} 
                        alt={category.name} 
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-full border border-brand-border object-cover bg-brand-bg"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.style.display = 'none';
                        }}
                    />
                ) : (
                    <div className="w-10 h-10 rounded-full bg-brand-bg/50 border border-brand-border flex items-center justify-center text-brand-muted">
                        <Folder size={16} />
                    </div>
                );
            }
        },
        {
            accessorKey: 'name',
            header: 'NAME',
            cell: ({ row }) => (
                <span className="font-bold text-brand-text text-sm">{row.original.name}</span>
            )
        },
        {
            accessorKey: 'description',
            header: 'DESCRIPTION',
            cell: ({ row }) => (
                <span className="text-brand-muted pr-4 max-w-sm truncate block">{row.original.description || '—'}</span>
            )
        },
        {
            accessorKey: 'status',
            header: 'STATUS',
            cell: ({ row }) => {
                const category = row.original;
                const active = category.isActive !== false;
                return (
                    <button
                        type="button"
                        onClick={() => handleToggleCategoryStatus(category)}
                        className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer transition-all flex items-center gap-1.5 ${
                            active
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 hover:bg-red-500/20'
                        }`}
                        title={active ? 'Click to deactivate category' : 'Click to activate category'}
                    >
                        <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span>{active ? 'Active' : 'Inactive'}</span>
                    </button>
                );
            }
        },
        {
            id: 'actions',
            header: () => <div className="text-right">ACTIONS</div>,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1.5">
                    <button
                        onClick={() => openCategoryRuleModal(row.original._id)}
                        className="p-1.5 text-primary hover:bg-primary/10 rounded-lg border border-primary/20 cursor-pointer transition-all flex items-center gap-1 text-[11px] font-semibold"
                        title="Apply Bulk Rule to products in this category"
                    >
                        <Sliders size={13} />
                        <span>Rule</span>
                    </button>
                    <button
                        onClick={() => openFormModal(row.original)}
                        className="p-1.5 text-brand-muted hover:text-primary hover:bg-primary/5 rounded-lg border border-transparent hover:border-primary/10 cursor-pointer transition-all"
                        title="Edit category"
                    >
                        <Edit3 size={14} />
                    </button>
                    <button
                        onClick={() => confirmDelete(row.original._id)}
                        className="p-1.5 text-brand-muted hover:text-red-500 hover:bg-red-500/5 rounded-lg border border-transparent hover:border-red-500/10 cursor-pointer transition-all"
                        title="Delete category"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="p-6 space-y-6">
            {/* Top Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text">Categories</h2>
                    <p className="text-xs text-brand-muted mt-1">Manage shop collections and apply category-wide pricing rules</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => openCategoryRuleModal()}
                        className="h-10 px-3.5 bg-brand-bg border border-brand-border hover:bg-brand-card hover:border-primary/40 text-brand-text font-semibold rounded-lg flex items-center gap-1.5 transition-all text-xs cursor-pointer"
                    >
                        <Sliders size={15} className="text-primary" />
                        <span>Category Bulk Rule</span>
                    </button>
                    <button
                        onClick={() => openFormModal()}
                        className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center gap-1.5 transition-all glow-btn cursor-pointer text-xs shadow-sm"
                    >
                        <Plus size={16} /> Add Category
                    </button>
                </div>
            </div>

            {/* Main Listing Panel */}
            <div className="glass-panel rounded-2xl p-5 space-y-5">
                {/* Search Bar & Filters */}
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                    <div className="relative max-w-sm w-full">
                        <input
                            type="text"
                            placeholder="Search categories..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full h-10 pl-9 pr-4 text-xs rounded-lg input-field placeholder-brand-muted/50"
                        />
                        <div className="absolute left-3 top-3 text-brand-muted">
                            <Search size={14} />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer font-medium"
                        >
                            <option value="all">All Statuses (Active & Inactive)</option>
                            <option value="active">Active Only</option>
                            <option value="inactive">Inactive Only</option>
                        </select>
                    </div>
                </div>

                {/* Table Layout */}
                <DataTable 
                    columns={columns}
                    data={filteredCategories}
                    isLoading={isLoading}
                    emptyStateIcon={Folder}
                    emptyStateTitle="No categories found"
                    emptyStateDescription="Create a category to get started."
                    renderMobileCard={(category) => (
                        <div key={category._id} className="glass-panel p-4 rounded-xl space-y-3 relative flex flex-col justify-between border border-brand-border/60">
                            <div className="flex gap-3">
                                {category.image ? (
                                    <img 
                                        src={category.image} 
                                        alt={category.name} 
                                        className="w-12 h-12 rounded-lg border border-brand-border object-cover bg-brand-bg flex-shrink-0"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-lg bg-brand-bg/50 border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                        <Folder size={18} />
                                    </div>
                                )}
                                
                                <div className="space-y-1">
                                    <h4 className="font-bold text-brand-text text-sm leading-tight">{category.name}</h4>
                                    <p className="text-[10px] text-brand-muted line-clamp-2 max-w-[200px]">{category.description || 'No description provided.'}</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between border-t border-brand-border/40 pt-2">
                                <span className="inline-block px-2.5 py-0.5 rounded-full border text-[9px] font-bold bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                    Active
                                </span>
                                
                                <div className="flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => openCategoryRuleModal(category._id)}
                                        className="p-1 text-primary bg-primary/10 border border-primary/20 rounded cursor-pointer text-[10px] font-bold px-2 flex items-center gap-1"
                                    >
                                        <Sliders size={11} /> Rule
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openFormModal(category)}
                                        className="p-1 text-brand-muted hover:text-primary bg-brand-bg/60 border border-brand-border rounded cursor-pointer"
                                    >
                                        <Edit3 size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => confirmDelete(category._id)}
                                        className="p-1 text-brand-muted hover:text-red-500 bg-brand-bg/60 border border-brand-border rounded cursor-pointer"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                />
            </div>

            {/* Category Bulk Adjustment Rule Modal */}
            {isCategoryRuleOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !ruleLoading && setIsCategoryRuleOpen(false)} />
                    <div className="glass-panel w-full max-w-md rounded-2xl p-6 relative z-10 space-y-4 animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <h3 className="text-base font-bold text-brand-text flex items-center gap-2">
                                <Sliders size={18} className="text-primary" /> Category Bulk Adjustment Rule
                            </h3>
                            <button onClick={() => setIsCategoryRuleOpen(false)} className="text-brand-muted hover:text-brand-text p-1 cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleApplyCategoryRule} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">TARGET CATEGORY</label>
                                <select
                                    value={ruleCategoryId}
                                    onChange={(e) => setRuleCategoryId(e.target.value)}
                                    className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
                                    required
                                >
                                    <option value="" disabled>Select category to adjust</option>
                                    {categories.map(cat => (
                                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">RULE ACTION TYPE</label>
                                <select
                                    value={ruleActionType}
                                    onChange={(e) => setRuleActionType(e.target.value)}
                                    className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
                                >
                                    <option value="discount_percent">Apply % Discount on MRP to Selling Price</option>
                                    <option value="mrp_flat_adjust">Adjust MRP by ±₹ Amount</option>
                                    <option value="set_stock">Set Stock Level across Category</option>
                                    <option value="stock_add">Add +N to Stock across Category</option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">
                                    {ruleActionType === 'discount_percent' ? 'DISCOUNT PERCENTAGE (%)' : 'VALUE / AMOUNT'}
                                </label>
                                <input
                                    type="number"
                                    placeholder="e.g. 10 for 10%"
                                    value={ruleValue}
                                    onChange={(e) => setRuleValue(e.target.value)}
                                    className="w-full h-10 px-3.5 text-xs rounded-lg input-field"
                                    required
                                />
                            </div>

                            {ruleMessage && (
                                <div className="p-3 bg-brand-bg border border-brand-border text-xs rounded-lg text-brand-text">
                                    {ruleMessage}
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsCategoryRuleOpen(false)}
                                    className="h-9 px-4 border border-brand-border text-xs font-semibold rounded-lg text-brand-text hover:bg-brand-card cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={ruleLoading}
                                    className="h-9 px-4 bg-primary hover:bg-primary-hover text-zinc-950 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
                                >
                                    {ruleLoading ? <Loader2 size={14} className="animate-spin" /> : <span>Apply Category Rule</span>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Dialog Form (Add/Edit Category) */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !mutationLoading && closeFormModal()} />
                    <div className="glass-panel w-full max-w-md rounded-2xl p-6 relative z-10 flex flex-col space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <h3 className="text-base font-bold text-brand-text">
                                {editingCategory ? 'Edit Category' : 'Add Category'}
                            </h3>
                            <button onClick={closeFormModal} disabled={mutationLoading} className="text-brand-muted hover:text-brand-text p-1 cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCategory} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">CATEGORY NAME</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Vegetables, Fresh Fruits"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                    autoFocus
                                    required
                                    disabled={mutationLoading}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">DESCRIPTION</label>
                                <textarea
                                    placeholder="Describe this category..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full h-20 p-3 text-xs rounded-lg input-field placeholder-brand-muted/50 resize-none"
                                    disabled={mutationLoading}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase">CATEGORY STATUS</label>
                                <select
                                    value={isActive ? 'active' : 'inactive'}
                                    onChange={(e) => setIsActive(e.target.value === 'active')}
                                    className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer font-semibold"
                                    disabled={mutationLoading}
                                >
                                    <option value="active">🟢 Active (Visible in Store)</option>
                                    <option value="inactive">🔴 Inactive (Hidden from Store)</option>
                                </select>
                            </div>

                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase">CATEGORY IMAGE</label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setUploadMode('file'); setFormError(''); }}
                                            className={`text-[9px] font-bold px-2 py-0.5 rounded cursor-pointer transition-all ${
                                                uploadMode === 'file' ? 'bg-primary/10 text-primary border border-primary/20' : 'text-brand-muted'
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setUploadMode('url'); setFormError(''); }}
                                            className={`text-[9px] font-bold px-2 py-0.5 rounded cursor-pointer transition-all ${
                                                uploadMode === 'url' ? 'bg-primary/10 text-primary border border-primary/20' : 'text-brand-muted'
                                            }`}
                                        >
                                            Paste URL
                                        </button>
                                    </div>
                                </div>

                                {uploadMode === 'file' ? (
                                    <div className="relative">
                                        {previewUrl ? (
                                            <div className="relative w-full h-32 rounded-lg border border-brand-border overflow-hidden bg-brand-bg flex items-center justify-center group">
                                                <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-all">
                                                    <label htmlFor="category-image-replace" className="px-2.5 py-1.5 bg-primary text-zinc-950 text-[10px] font-bold rounded cursor-pointer">
                                                        Replace Photo
                                                    </label>
                                                    <input type="file" id="category-image-replace" accept="image/*" onChange={handleFileSelect} className="hidden" disabled={mutationLoading || uploading} />
                                                    <button type="button" onClick={handleRemoveImage} className="px-2.5 py-1.5 bg-zinc-900 text-brand-muted text-[10px] font-bold rounded cursor-pointer">
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <label htmlFor="category-image-upload" className="w-full h-32 rounded-lg border border-dashed border-brand-border bg-brand-bg/30 flex flex-col items-center justify-center cursor-pointer gap-1.5 text-brand-muted">
                                                <UploadCloud size={28} />
                                                <span className="text-[10px] font-bold">Drag & drop or click</span>
                                                <input type="file" id="category-image-upload" accept="image/*" onChange={handleFileSelect} className="hidden" disabled={mutationLoading || uploading} />
                                            </label>
                                        )}
                                        {uploading && (
                                            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center rounded-lg space-y-1.5 z-20">
                                                <Loader2 className="animate-spin text-primary" size={20} />
                                                <span className="text-[10px] text-brand-muted font-bold">Uploading asset...</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <input
                                            type="url"
                                            placeholder="https://example.com/image.jpg"
                                            value={imageUrl}
                                            onChange={(e) => { setImageUrl(e.target.value); setPreviewUrl(e.target.value); }}
                                            className="w-full h-10 px-3.5 text-xs rounded-lg input-field"
                                            disabled={mutationLoading}
                                        />
                                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                                            {PRESET_IMAGES.map((preset) => (
                                                <button
                                                    key={preset.name}
                                                    type="button"
                                                    onClick={() => { setImageUrl(preset.url); setPreviewUrl(preset.url); }}
                                                    className="px-2 py-1 text-[10px] bg-brand-bg/50 border border-brand-border hover:border-primary text-brand-text rounded cursor-pointer font-medium"
                                                >
                                                    {preset.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {formError && (
                                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-lg flex items-center gap-2">
                                    <AlertTriangle size={14} />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-2 border-t border-brand-border pt-4">
                                <button type="button" onClick={closeFormModal} disabled={mutationLoading} className="h-10 px-4 border border-brand-border text-xs font-semibold rounded-lg text-brand-text">
                                    Cancel
                                </button>
                                <button type="submit" disabled={mutationLoading || !name.trim()} className="h-10 px-4 bg-primary text-zinc-950 font-semibold rounded-lg text-xs">
                                    {mutationLoading ? <Loader2 className="animate-spin" size={14} /> : null}
                                    {editingCategory ? 'Save Changes' : 'Create Category'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Soft Delete Alert Dialogue */}
            {isDeleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !mutationLoading && setIsDeleteOpen(false)} />
                    <div className="glass-panel w-full max-w-sm rounded-2xl p-6 relative z-10 space-y-4">
                        <div className="w-12 h-12 bg-red-500/10 border border-red-500/15 text-red-500 rounded-full flex items-center justify-center mx-auto">
                            <AlertTriangle size={22} />
                        </div>
                        <div className="text-center space-y-1">
                            <h3 className="text-sm font-bold text-brand-text">Deactivate Category?</h3>
                            <p className="text-xs text-brand-muted">Category will be deactivated.</p>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setIsDeleteOpen(false)} className="h-9 px-3 border border-brand-border text-xs font-semibold rounded-lg text-brand-text">
                                Cancel
                            </button>
                            <button onClick={handleDeleteCategory} disabled={mutationLoading} className="h-9 px-4 bg-red-500 text-white rounded-lg text-xs font-semibold">
                                {mutationLoading ? <Loader2 className="animate-spin" size={12} /> : null}
                                Deactivate
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
