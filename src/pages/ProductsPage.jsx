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
    Package, 
    Loader2, 
    Sparkles, 
    AlertTriangle,
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    Tag,
    UploadCloud,
    Link2
} from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const PRESET_PRODUCTS = [
    { name: 'Fresh Tomatoes', mrp: 40, sellingPrice: 35, unit: 'kg', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400' },
    { name: 'Organic Milk', mrp: 65, sellingPrice: 60, unit: 'liter', url: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400' },
    { name: 'Red Apples', mrp: 180, sellingPrice: 150, unit: 'kg', url: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400' },
    { name: 'Sliced Bread', mrp: 45, sellingPrice: 40, unit: 'pack', url: 'https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=400' },
    { name: 'Soda Can', mrp: 35, sellingPrice: 32, unit: 'piece', url: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400' }
];

const QUILL_MODULES = {
    toolbar: [
        [{ 'header': [1, 2, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
        ['clean']
    ]
};

export default function ProductsPage() {
    const queryClient = useQueryClient();
    
    // Filters & Pagination states
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [page, setPage] = useState(1);
    const limit = 10;

    // Modal states
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    // Form field states
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [mrp, setMrp] = useState('');
    const [sellingPrice, setSellingPrice] = useState('');
    const [stock, setStock] = useState('');
    const [unit, setUnit] = useState('kg');
    const [imageUrl, setImageUrl] = useState('');
    const [uploading, setUploading] = useState(false);
    const [uploadMode, setUploadMode] = useState('file'); // 'file' or 'url'
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    const [formError, setFormError] = useState('');
    const [mutationLoading, setMutationLoading] = useState(false);

    // 1. Fetch Categories (for filter dropdown and form select)
    const { data: categoriesData } = useQuery({
        queryKey: ['adminCategoriesList'],
        queryFn: async () => {
            const res = await api.get('/categories');
            return res.data.categories;
        }
    });
    const categories = categoriesData || [];

    // 2. Fetch Products (Paginated & Filtered on Server)
    const { data: productsRes, isLoading } = useQuery({
        queryKey: ['adminProducts', search, selectedCategory, page],
        queryFn: async () => {
            const params = {
                page,
                limit,
                search: search.trim() || undefined,
                categoryId: selectedCategory || undefined
            };
            const res = await api.get('/products', { params });
            return res.data;
        },
        keepPreviousData: true
    });

    const products = productsRes?.products || [];
    const pagination = productsRes?.pagination || { total: 0, pages: 1 };

    // 3. Define TanStack Table Columns
    const columns = [
        {
            accessorKey: 'image',
            header: 'IMAGE',
            cell: ({ row }) => {
                const img = row.original.image;
                return img ? (
                    <img 
                        src={img} 
                        alt={row.original.name} 
                        className="w-10 h-10 rounded-lg border border-brand-border object-cover bg-brand-bg"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.style.display = 'none';
                        }}
                    />
                ) : (
                    <div className="w-10 h-10 rounded-lg bg-brand-bg/50 border border-brand-border flex items-center justify-center text-brand-muted">
                        <Package size={16} />
                    </div>
                );
            }
        },
        {
            accessorKey: 'name',
            header: 'PRODUCT NAME',
            cell: ({ row }) => (
                <div>
                    <div className="font-bold text-brand-text text-sm">{row.original.name}</div>
                    <div className="text-[10px] text-brand-muted capitalize">{row.original.unit}</div>
                </div>
            )
        },
        {
            accessorKey: 'categoryId',
            header: 'CATEGORY',
            cell: ({ row }) => {
                const cat = row.original.categoryId;
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-bg border border-brand-border text-[10px] font-semibold text-brand-muted">
                        <Tag size={10} />
                        {cat?.name || 'Uncategorized'}
                    </span>
                );
            }
        },
        {
            accessorKey: 'mrp',
            header: 'MRP',
            cell: ({ row }) => (
                <span className="text-brand-muted line-through">₹{row.original.mrp}</span>
            )
        },
        {
            accessorKey: 'sellingPrice',
            header: 'SELLING PRICE',
            cell: ({ row }) => (
                <span className="font-extrabold text-brand-text">₹{row.original.sellingPrice}</span>
            )
        },
        {
            accessorKey: 'stock',
            header: 'STOCK STATUS',
            cell: ({ row }) => {
                const stockVal = row.original.stock;
                let badgeClass = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
                if (stockVal === 0) {
                    badgeClass = 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20';
                } else if (stockVal < 10) {
                    badgeClass = 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20';
                }
                return (
                    <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${badgeClass}`}>
                        {stockVal} left
                    </span>
                );
            }
        },
        {
            id: 'actions',
            header: () => <div className="text-right">ACTIONS</div>,
            cell: ({ row }) => (
                <div className="flex justify-end gap-1.5">
                    <button
                        onClick={() => openFormModal(row.original)}
                        className="p-1.5 text-brand-muted hover:text-primary hover:bg-primary/5 rounded-lg border border-transparent hover:border-primary/10 cursor-pointer transition-all"
                        title="Edit product"
                    >
                        <Edit3 size={14} />
                    </button>
                    <button
                        onClick={() => confirmDelete(row.original._id)}
                        className="p-1.5 text-brand-muted hover:text-red-500 hover:bg-red-500/5 rounded-lg border border-transparent hover:border-red-500/10 cursor-pointer transition-all"
                        title="Delete product"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            )
        }
    ];



    // 5. Open Add/Edit Modal
    const openFormModal = (product = null) => {
        setFormError('');
        
        // Revoke preview urls to avoid leaks
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');

        if (product) {
            setEditingProduct(product);
            setName(product.name);
            setDescription(product.description || '');
            setCategoryId(product.categoryId?._id || product.categoryId || '');
            setMrp(product.mrp);
            setSellingPrice(product.sellingPrice);
            setStock(product.stock);
            setUnit(product.unit);
            setImageUrl(product.image || '');
            setUploadMode(product.image ? 'url' : 'file');
        } else {
            setEditingProduct(null);
            setName('');
            setDescription('');
            setCategoryId(categories[0]?._id || '');
            setMrp('');
            setSellingPrice('');
            setStock('');
            setUnit('kg');
            setImageUrl('');
            setUploadMode('file');
        }
        setIsFormOpen(true);
    };

    // Close Add/Edit Modal & Cleanup Files
    const closeFormModal = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setIsFormOpen(false);
    };

    // 6. Save Product Handler
    const handleSaveProduct = async (e) => {
        e.preventDefault();
        setFormError('');

        const valMrp = Number(mrp);
        const valSelling = Number(sellingPrice);
        const valStock = Number(stock);

        if (name.trim().length < 2) {
            setFormError('Product name must be at least 2 characters.');
            return;
        }
        if (!categoryId) {
            setFormError('Please select a product category.');
            return;
        }
        if (isNaN(valMrp) || valMrp < 0) {
            setFormError('MRP must be a valid positive number.');
            return;
        }
        if (isNaN(valSelling) || valSelling < 0) {
            setFormError('Selling price must be a valid positive number.');
            return;
        }
        if (valSelling > valMrp) {
            setFormError('Selling price cannot exceed the MRP.');
            return;
        }
        if (isNaN(valStock) || !Number.isInteger(valStock) || valStock < 0) {
            setFormError('Stock level must be a valid positive integer.');
            return;
        }

        setMutationLoading(true);

        let finalImageUrl = imageUrl.trim();

        if (selectedFile) {
            setUploading(true);
            try {
                const formData = new FormData();
                formData.append('image', selectedFile);
                
                const res = await api.post('/admin/products/upload', formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                });
                finalImageUrl = res.data.url;
            } catch (err) {
                console.error(err);
                setFormError(err.response?.data?.error || 'Image upload failed. Try pasting a URL.');
                setUploading(false);
                setMutationLoading(false);
                return;
            } finally {
                setUploading(false);
            }
        }

        try {
            const payload = {
                name: name.trim(),
                description: description.trim(),
                categoryId,
                mrp: valMrp,
                sellingPrice: valSelling,
                stock: valStock,
                unit,
                image: finalImageUrl
            };

            if (editingProduct) {
                await api.put(`/products/${editingProduct._id}`, payload);
            } else {
                await api.post('/products', payload);
            }

            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            closeFormModal();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to save product. Ensure all inputs are valid.');
        } finally {
            setMutationLoading(false);
        }
    };

    // 7. Delete Product Handlers
    const confirmDelete = (id) => {
        setDeletingId(id);
        setIsDeleteOpen(true);
    };

    const handleDeleteProduct = async () => {
        if (!deletingId) return;
        setMutationLoading(true);
        try {
            await api.delete(`/products/${deletingId}`);
            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            setIsDeleteOpen(false);
        } catch (err) {
            console.error('Delete product error', err);
        } finally {
            setMutationLoading(false);
            setDeletingId(null);
        }
    };

    // Preset Autofill handler
    const applyPreset = (preset) => {
        setName(preset.name);
        setMrp(preset.mrp);
        setSellingPrice(preset.sellingPrice);
        setUnit(preset.unit);
        setImageUrl(preset.url);
    };

    // Image file selection handler (no upload call here!)
    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        // Revoke the old preview URL to avoid leaks
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setFormError('');
    };

    // Remove selected/loaded photo
    const handleRemoveImage = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setImageUrl('');
    };

    return (
        <div className="p-6 space-y-6 select-none">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text">Products</h2>
                    <p className="text-xs text-brand-muted mt-1">Manage grocery items stock levels and prices</p>
                </div>
                <button
                    onClick={() => openFormModal()}
                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center gap-1.5 transition-all glow-btn cursor-pointer text-xs"
                >
                    <Plus size={16} /> Add Product
                </button>
            </div>

            {/* Filter Controls */}
            <div className="glass-panel rounded-2xl p-5 space-y-5">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    
                    {/* Search & Category filter */}
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                placeholder="Search products by name..."
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                className="w-full h-10 pl-9 pr-4 text-xs rounded-lg input-field placeholder-brand-muted/50"
                            />
                            <div className="absolute left-3 top-3 text-brand-muted">
                                <Search size={14} />
                            </div>
                        </div>

                        <select
                            value={selectedCategory}
                            onChange={(e) => {
                                setSelectedCategory(e.target.value);
                                setPage(1);
                            }}
                            className="h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text w-full sm:w-48 cursor-pointer"
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat._id} value={cat._id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Catalog counts */}
                    <div className="text-xs text-brand-muted self-end md:self-auto font-medium">
                        Total items: <span className="font-bold text-brand-text">{pagination.total}</span>
                    </div>
                </div>

                {/* Hybrid Renderer Layout */}
                <DataTable
                    columns={columns}
                    data={products}
                    isLoading={isLoading}
                    emptyStateIcon={Package}
                    emptyStateTitle="No products catalogued"
                    emptyStateDescription="Try clearing filters or add a new product."
                    renderMobileCard={(product) => {
                        let stockBadge = 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
                        if (product.stock === 0) {
                            stockBadge = 'bg-red-500/10 text-red-600 border-red-500/20';
                        } else if (product.stock < 10) {
                            stockBadge = 'bg-amber-500/10 text-amber-600 border-amber-500/20';
                        }

                        return (
                            <div key={product._id} className="glass-panel p-4 rounded-xl space-y-3 relative flex flex-col justify-between">
                                <div className="flex gap-3">
                                    {product.image ? (
                                        <img 
                                            src={product.image} 
                                            alt={product.name} 
                                            className="w-14 h-14 rounded-lg border border-brand-border object-cover bg-brand-bg flex-shrink-0"
                                        />
                                    ) : (
                                        <div className="w-14 h-14 rounded-lg bg-brand-bg/50 border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                            <Package size={20} />
                                        </div>
                                    )}
                                    
                                    <div className="space-y-1">
                                        <h4 className="font-bold text-brand-text text-sm leading-tight">{product.name}</h4>
                                        <div className="flex flex-wrap gap-1.5 items-center">
                                            <span className="text-[10px] text-brand-muted capitalize">{product.unit}</span>
                                            <span className="w-1 h-1 rounded-full bg-brand-border"></span>
                                            <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-brand-muted">
                                                {product.categoryId?.name || 'Uncategorized'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-brand-border/40 pt-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-brand-muted line-through">₹{product.mrp}</span>
                                        <span className="text-sm font-extrabold text-brand-text">₹{product.sellingPrice}</span>
                                    </div>
                                    <span className={`inline-block px-2.5 py-0.5 rounded-full border text-[9px] font-bold ${stockBadge}`}>
                                        {product.stock} left
                                    </span>
                                </div>

                                {/* Actions block mobile */}
                                <div className="absolute top-2 right-2 flex gap-1">
                                    <button
                                        type="button"
                                        onClick={() => openFormModal(product)}
                                        className="p-1 text-brand-muted hover:text-primary bg-brand-bg/60 border border-brand-border rounded cursor-pointer"
                                    >
                                        <Edit3 size={12} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => confirmDelete(product._id)}
                                        className="p-1 text-brand-muted hover:text-red-500 bg-brand-bg/60 border border-brand-border rounded cursor-pointer"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        );
                    }}
                />

                {/* Pagination footer controls */}
                {!isLoading && products.length > 0 && (
                    <div className="flex items-center justify-between border-t border-brand-border pt-4 mt-2">
                        <span className="text-xs text-brand-muted font-medium">
                            Page <span className="text-brand-text font-bold">{page}</span> of <span className="text-brand-text font-bold">{pagination.pages}</span>
                        </span>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                                disabled={page === 1}
                                className="h-8 w-8 rounded-lg border border-brand-border flex items-center justify-center text-brand-text hover:bg-brand-card disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                onClick={() => setPage((p) => Math.min(p + 1, pagination.pages))}
                                disabled={page === pagination.pages}
                                className="h-8 w-8 rounded-lg border border-brand-border flex items-center justify-center text-brand-text hover:bg-brand-card disabled:opacity-30 disabled:pointer-events-none transition-all cursor-pointer"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Dialog Form */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop overlay */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                        onClick={() => !mutationLoading && closeFormModal()}
                    />
                    
                    {/* Modal Body */}
                    <div className="glass-panel w-full max-w-lg rounded-2xl p-6 relative z-10 flex flex-col space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <h3 className="text-base font-bold text-brand-text">
                                {editingProduct ? 'Edit Product' : 'Add Product'}
                            </h3>
                            <button
                                onClick={() => closeFormModal()}
                                disabled={mutationLoading}
                                className="text-brand-muted hover:text-brand-text p-1 cursor-pointer disabled:opacity-50"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveProduct} className="space-y-4">
                            {/* Product Name */}
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">PRODUCT NAME</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Red Apples, Whole Wheat Bread"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                    required
                                    disabled={mutationLoading}
                                />
                            </div>

                            {/* Description */}
                            <div className="space-y-1.5 rich-text-editor">
                                <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">DESCRIPTION (OPTIONAL)</label>
                                <ReactQuill
                                    theme="snow"
                                    value={description}
                                    onChange={setDescription}
                                    modules={QUILL_MODULES}
                                    placeholder="Brief details about the grocery item..."
                                    readOnly={mutationLoading}
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Category select */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">CATEGORY</label>
                                    <select
                                        value={categoryId}
                                        onChange={(e) => setCategoryId(e.target.value)}
                                        className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
                                        required
                                        disabled={mutationLoading}
                                    >
                                        <option value="" disabled>Select a category</option>
                                        {categories.map((cat) => (
                                            <option key={cat._id} value={cat._id}>{cat.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Package Unit */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">MEASUREMENT UNIT</label>
                                    <select
                                        value={unit}
                                        onChange={(e) => setUnit(e.target.value)}
                                        className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
                                        disabled={mutationLoading}
                                    >
                                        <option value="kg">kg (Weight)</option>
                                        <option value="liter">liter (Volume)</option>
                                        <option value="piece">piece (Single Item)</option>
                                        <option value="pack">pack (Box / Bundle)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {/* MRP */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">MRP (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={mrp}
                                        onChange={(e) => setMrp(e.target.value)}
                                        className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                        min="0"
                                        step="0.01"
                                        required
                                        disabled={mutationLoading}
                                    />
                                </div>

                                {/* Selling Price */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">SELLING PRICE (₹)</label>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={sellingPrice}
                                        onChange={(e) => setSellingPrice(e.target.value)}
                                        className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                        min="0"
                                        step="0.01"
                                        required
                                        disabled={mutationLoading}
                                    />
                                </div>

                                {/* Stock quantity */}
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">STOCK LEVEL</label>
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={stock}
                                        onChange={(e) => setStock(e.target.value)}
                                        className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                        min="0"
                                        required
                                        disabled={mutationLoading}
                                    />
                                </div>
                            </div>

                            {/* Image Input Container */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-wider">PRODUCT PHOTO</label>
                                    <div className="flex bg-brand-bg/50 border border-brand-border/40 p-0.5 rounded-lg">
                                        <button
                                            type="button"
                                            onClick={() => setUploadMode('file')}
                                            className={`px-2.5 py-1 text-[9px] font-bold rounded-md transition-all cursor-pointer ${
                                                uploadMode === 'file' ? 'bg-primary text-zinc-950 shadow-sm font-black' : 'text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setUploadMode('url')}
                                            className={`px-2.5 py-1 text-[9px] font-bold rounded-md transition-all cursor-pointer ${
                                                uploadMode === 'url' ? 'bg-primary text-zinc-950 shadow-sm font-black' : 'text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            Paste URL
                                        </button>
                                    </div>
                                </div>

                                {uploadMode === 'file' ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3">
                                            {(previewUrl || imageUrl) ? (
                                                <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-brand-bg/30 border border-brand-border/60 flex-shrink-0">
                                                    <img
                                                        src={previewUrl || imageUrl}
                                                        alt="Preview"
                                                        className="w-full h-full object-contain"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={handleRemoveImage}
                                                        className="absolute top-1 right-1 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white cursor-pointer shadow-md"
                                                    >
                                                        <X size={10} />
                                                    </button>
                                                </div>
                                            ) : null}

                                            <label className="flex-1 h-20 border-2 border-dashed border-brand-border hover:border-primary/50 transition-all rounded-xl flex flex-col items-center justify-center cursor-pointer bg-brand-bg/25">
                                                {uploading ? (
                                                    <div className="flex flex-col items-center gap-1">
                                                        <Loader2 size={18} className="animate-spin text-primary" />
                                                        <span className="text-[9px] font-semibold text-brand-muted">Uploading media...</span>
                                                    </div>
                                                ) : (previewUrl || imageUrl) ? (
                                                    <div className="flex flex-col items-center gap-1 p-2 text-center">
                                                        <UploadCloud size={20} className="text-primary" />
                                                        <span className="text-[10px] font-bold text-primary">Replace Photo</span>
                                                        <span className="text-[8px] text-brand-muted font-medium max-w-[180px] truncate">
                                                            {selectedFile ? selectedFile.name : 'Photo loaded'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center gap-1.5 p-2">
                                                        <UploadCloud size={20} className="text-brand-muted" />
                                                        <span className="text-[10px] font-bold text-brand-text">Select Image File</span>
                                                        <span className="text-[8px] text-brand-muted font-medium">PNG, JPG, WebP up to 5MB</span>
                                                    </div>
                                                )}
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={handleFileSelect}
                                                    className="hidden"
                                                    disabled={uploading || mutationLoading}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        <input
                                            type="url"
                                            placeholder="https://example.com/image.jpg"
                                            value={imageUrl}
                                            onChange={(e) => setImageUrl(e.target.value)}
                                            className="w-full h-10 px-3.5 text-xs rounded-lg input-field placeholder-brand-muted/50"
                                            disabled={mutationLoading}
                                        />
                                    </div>
                                )}

                                {/* Quick Presets panel */}
                                <div className="space-y-1.5 pt-1.5 border-t border-brand-border/40">
                                    <span className="text-[9px] font-bold text-brand-muted uppercase flex items-center gap-1">
                                        <Sparkles size={10} className="text-primary" /> Preset Presets (Click to autofill all fields)
                                    </span>
                                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                                        {PRESET_PRODUCTS.map((preset) => (
                                            <button
                                                key={preset.name}
                                                type="button"
                                                onClick={() => applyPreset(preset)}
                                                className="px-2 py-1 text-[10px] bg-brand-bg/50 border border-brand-border hover:border-primary hover:text-primary transition-all rounded cursor-pointer font-medium"
                                            >
                                                {preset.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Form Error Display */}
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
                                    onClick={() => closeFormModal()}
                                    disabled={mutationLoading}
                                    className="h-10 px-4 border border-brand-border hover:bg-brand-card rounded-lg text-xs font-semibold text-brand-text cursor-pointer transition-all disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={mutationLoading}
                                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 text-xs shadow-sm transition-all"
                                >
                                    {mutationLoading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={14} />
                                            <span>{uploading ? 'Uploading Photo...' : 'Saving Product...'}</span>
                                        </>
                                    ) : (
                                        <span>{editingProduct ? 'Save Changes' : 'Add Product'}</span>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Alert */}
            {isDeleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div 
                        className="absolute inset-0 bg-black/40 backdrop-blur-sm" 
                        onClick={() => !mutationLoading && setIsDeleteOpen(false)}
                    />
                    
                    {/* Modal */}
                    <div className="glass-panel w-full max-w-sm rounded-2xl p-6 relative z-10 space-y-4">
                        <div className="w-12 h-12 bg-red-500/10 border border-red-500/15 text-red-500 rounded-full flex items-center justify-center mx-auto">
                            <AlertTriangle size={22} />
                        </div>
                        <div className="text-center space-y-1">
                            <h3 className="text-sm font-bold text-brand-text">Deactivate Product?</h3>
                            <p className="text-xs text-brand-muted">
                                This will deactivate the product. It will no longer display in catalogs or stock reports. Existing customer order histories will not be modified.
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
                                onClick={handleDeleteProduct}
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
