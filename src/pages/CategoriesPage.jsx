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
    UploadCloud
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
    
    // Modal states
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    // Form field states
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadMode, setUploadMode] = useState('file'); // 'file' or 'url'
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [formError, setFormError] = useState('');
    const [mutationLoading, setMutationLoading] = useState(false);

    // 1. Fetch Categories
    const { data: categoriesData, isLoading } = useQuery({
        queryKey: ['adminCategories'],
        queryFn: async () => {
            const res = await api.get('/categories');
            return res.data.categories;
        }
    });

    const categories = categoriesData || [];

    // Filter categories locally by search text
    const filteredCategories = categories.filter(category => 
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        (category.description && category.description.toLowerCase().includes(search.toLowerCase()))
    );

    // 2. Open Add/Edit Modal
    // 2. Open Add/Edit Modal
    const openFormModal = (category = null) => {
        setFormError('');
        
        // Revoke preview URL to avoid browser memory leaks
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
            setUploadMode(category.image ? 'file' : 'file'); // Default to file/preview mode
        } else {
            setEditingCategory(null);
            setName('');
            setDescription('');
            setImageUrl('');
            setPreviewUrl('');
            setUploadMode('file');
        }
        setIsFormOpen(true);
    };

    // Close Modal & Clean Files
    const closeFormModal = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setIsFormOpen(false);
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
                        headers: {
                            'Content-Type': 'multipart/form-data'
                        }
                    });
                    finalImageUrl = uploadRes.data.url;
                } else {
                    // If no file selected, check if we had a non-blob preview url
                    finalImageUrl = previewUrl.startsWith('blob:') ? '' : previewUrl;
                }
            } else {
                finalImageUrl = imageUrl;
            }

            const payload = {
                name: name.trim(),
                description: description.trim(),
                image: finalImageUrl
            };

            if (editingCategory) {
                // Edit Category
                await api.put(`/categories/${editingCategory._id}`, payload);
            } else {
                // Add Category
                await api.post('/categories', payload);
            }

            // Invalidate categories cache and close modal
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

    // File selection handler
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

    // Remove selected/stored image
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
                        className="w-10 h-10 rounded-full border border-brand-border object-cover bg-brand-bg animate-fade-in"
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
            cell: () => (
                <span className="inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                    Active
                </span>
            )
        },
        {
            id: 'actions',
            header: () => <div className="text-right">ACTIONS</div>,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1.5">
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
        <div className="p-6 space-y-6 select-none">
            {/* Top Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text">Categories</h2>
                    <p className="text-xs text-brand-muted mt-1">Manage shop collections and departments</p>
                </div>
                <button
                    onClick={() => openFormModal()}
                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center gap-1.5 transition-all glow-btn cursor-pointer text-xs"
                >
                    <Plus size={16} /> Add Category
                </button>
            </div>

            {/* Main Listing Panel */}
            <div className="glass-panel rounded-2xl p-5 space-y-5">
                {/* Search Bar */}
                <div className="relative max-w-sm">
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

            {/* Modal Dialog Form (Frosted glass popover) */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Overlay backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                        onClick={() => !mutationLoading && closeFormModal()}
                    />
                    
                    {/* Modal Body */}
                    <div className="glass-panel w-full max-w-md rounded-2xl p-6 relative z-10 flex flex-col space-y-4 max-h-[90vh] overflow-y-auto animate-bounce-short">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <h3 className="text-base font-bold text-brand-text">
                                {editingCategory ? 'Edit Category' : 'Add Category'}
                            </h3>
                            <button
                                onClick={closeFormModal}
                                disabled={mutationLoading}
                                className="text-brand-muted hover:text-brand-text p-1 cursor-pointer disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCategory} className="space-y-4">
                            {/* Category Name */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CATEGORY NAME</label>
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

                            {/* Description */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">DESCRIPTION</label>
                                <textarea
                                    placeholder="Describe this category..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className="w-full h-20 p-3 text-xs rounded-lg input-field placeholder-brand-muted/50 resize-none"
                                    disabled={mutationLoading}
                                />
                            </div>                            {/* Image Upload section */}
                            <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CATEGORY IMAGE</label>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setUploadMode('file'); setFormError(''); }}
                                            className={`text-[9px] font-bold px-2 py-0.5 rounded cursor-pointer transition-all ${
                                                uploadMode === 'file' 
                                                    ? 'bg-primary/10 text-primary border border-primary/20' 
                                                    : 'text-brand-muted hover:text-brand-text border border-transparent'
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setUploadMode('url'); setFormError(''); }}
                                            className={`text-[9px] font-bold px-2 py-0.5 rounded cursor-pointer transition-all ${
                                                uploadMode === 'url' 
                                                    ? 'bg-primary/10 text-primary border border-primary/20' 
                                                    : 'text-brand-muted hover:text-brand-text border border-transparent'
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
                                                <img 
                                                    src={previewUrl} 
                                                    alt="Preview" 
                                                    className="w-full h-full object-cover"
                                                />
                                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-all">
                                                    <label 
                                                        htmlFor="category-image-replace" 
                                                        className="px-2.5 py-1.5 bg-primary hover:bg-primary-hover text-zinc-950 text-[10px] font-bold rounded cursor-pointer transition-all shadow-sm"
                                                    >
                                                        Replace Photo
                                                    </label>
                                                    <input 
                                                        type="file" 
                                                        id="category-image-replace" 
                                                        accept="image/*" 
                                                        onChange={handleFileSelect} 
                                                        className="hidden" 
                                                        disabled={mutationLoading || uploading}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveImage}
                                                        className="px-2.5 py-1.5 bg-zinc-900/95 hover:bg-red-500 hover:text-white text-brand-muted text-[10px] font-bold rounded cursor-pointer transition-all border border-brand-border"
                                                    >
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <label 
                                                htmlFor="category-image-upload" 
                                                className="w-full h-32 rounded-lg border border-dashed border-brand-border hover:border-primary/50 bg-brand-bg/30 hover:bg-brand-bg/50 flex flex-col items-center justify-center cursor-pointer transition-all gap-1.5 py-4 text-brand-muted group"
                                            >
                                                <UploadCloud size={28} className="group-hover:text-primary transition-all duration-300" />
                                                <span className="text-[10px] font-bold group-hover:text-brand-text transition-all uppercase tracking-wider">Drag & drop or click</span>
                                                <span className="text-[9px]">Supports PNG, JPG, WEBP (Max 2MB)</span>
                                                <input 
                                                    type="file" 
                                                    id="category-image-upload" 
                                                    accept="image/*" 
                                                    onChange={handleFileSelect} 
                                                    className="hidden" 
                                                    disabled={mutationLoading || uploading}
                                                />
                                            </label>
                                        )}
                                        {uploading && (
                                            <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center rounded-lg space-y-1.5 z-20">
                                                <Loader2 className="animate-spin text-primary" size={20} />
                                                <span className="text-[10px] text-brand-muted font-bold uppercase tracking-wider">Uploading asset...</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        <input
                                            type="url"
                                            placeholder="https://example.com/image.jpg"
                                            value={imageUrl}
                                            onChange={(e) => {
                                                setImageUrl(e.target.value);
                                                setPreviewUrl(e.target.value);
                                            }}
                                            className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                            disabled={mutationLoading}
                                        />
                                        
                                        {/* Preset selections */}
                                        <div className="space-y-1.5 pt-1.5 border-t border-brand-border/40">
                                            <span className="text-[9px] font-bold text-brand-muted uppercase flex items-center gap-1">
                                                <Sparkles size={10} className="text-primary" /> Preset Presets (Click to autofill)
                                            </span>
                                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                {PRESET_IMAGES.map((preset) => (
                                                    <button
                                                        key={preset.name}
                                                        type="button"
                                                        onClick={() => {
                                                            setImageUrl(preset.url);
                                                            setPreviewUrl(preset.url);
                                                        }}
                                                        className="px-2 py-1 text-[10px] bg-brand-bg/50 border border-brand-border hover:border-primary hover:text-primary transition-all rounded cursor-pointer font-medium"
                                                    >
                                                        {preset.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Form Error Message */}
                            {formError && (
                                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-lg flex items-center gap-2">
                                    <AlertTriangle size={14} className="flex-shrink-0" />
                                    <span>{formError}</span>
                                </div>
                            )}

                            {/* Actions Footer */}
                            <div className="flex items-center justify-end gap-2 border-t border-brand-border pt-4 mt-2">
                                <button
                                    type="button"
                                    onClick={closeFormModal}
                                    disabled={mutationLoading}
                                    className="h-10 px-4 border border-brand-border hover:bg-brand-card rounded-lg text-xs font-semibold text-brand-text cursor-pointer transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={mutationLoading || !name.trim()}
                                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 text-xs shadow-sm transition-all"
                                >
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
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                        onClick={() => !mutationLoading && setIsDeleteOpen(false)}
                    />
                    
                    {/* Modal body */}
                    <div className="glass-panel w-full max-w-sm rounded-2xl p-6 relative z-10 space-y-4">
                        <div className="w-12 h-12 bg-red-500/10 border border-red-500/15 text-red-500 rounded-full flex items-center justify-center mx-auto">
                            <AlertTriangle size={22} />
                        </div>
                        <div className="text-center space-y-1">
                            <h3 className="text-sm font-bold text-brand-text">Deactivate Category?</h3>
                            <p className="text-xs text-brand-muted">
                                This will deactivate the category. It will no longer display in catalogs or product setups. Existing orders will not be affected.
                            </p>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setIsDeleteOpen(false)}
                                disabled={mutationLoading}
                                className="h-9 px-3 border border-brand-border hover:bg-brand-card rounded-lg text-xs font-semibold text-brand-text cursor-pointer disabled:opacity-50 transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDeleteCategory}
                                disabled={mutationLoading}
                                className="h-9 px-4 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-sm transition-all"
                            >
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
