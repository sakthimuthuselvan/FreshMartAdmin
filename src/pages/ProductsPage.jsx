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
    Tag,
    UploadCloud,
    Download,
    FileSpreadsheet,
    Layers,
    Check,
    Save,
    RotateCcw,
    CheckCircle2,
    AlertCircle,
    Filter,
    Shirt
} from 'lucide-react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { 
    downloadCSV, 
    generateSampleCSV, 
    exportCatalogToCSV, 
    parseCSVText, 
    validateImportRows 
} from '../utils/csvHelper';

const PRESET_PRODUCTS = [
    { name: 'Fresh Tomatoes', mrp: 40, sellingPrice: 35, unit: 'kg', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400' },
    { name: 'Organic Milk', mrp: 65, sellingPrice: 60, unit: 'liter', url: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400' },
    { name: 'Casual Cotton T-Shirt', mrp: 999, sellingPrice: 599, unit: 'piece', brand: 'UrbanStyle', gender: 'Men', sizes: ['S', 'M', 'L', 'XL'], colors: ['Black', 'Navy', 'White'], url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=400' },
    { name: 'Running Sneakers', mrp: 2499, sellingPrice: 1799, unit: 'pair', brand: 'SportPro', gender: 'Unisex', sizes: ['38', '40', '42'], colors: ['Black', 'Grey'], url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400' }
];

const AVAILABLE_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size', '28', '30', '32', '34', '36', '38', '40', '42'];
const AVAILABLE_COLORS = ['Black', 'White', 'Navy', 'Red', 'Blue', 'Green', 'Grey', 'Pink', 'Yellow', 'Multi'];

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

    const [activeTab, setActiveTab] = useState('list'); // 'list' or 'quick-price'
    
    // Batch Price & Stock Edit Buffer
    const [priceEdits, setPriceEdits] = useState({});
    const [isSavingBatch, setIsSavingBatch] = useState(false);

    // Modal states
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    // CSV Import / Export Modal states
    const [isCsvModalOpen, setIsCsvModalOpen] = useState(false);
    const [csvTab, setCsvTab] = useState('import');
    const [csvFile, setCsvFile] = useState(null);
    const [csvValidationResult, setCsvValidationResult] = useState(null);
    const [csvImporting, setCsvImporting] = useState(false);
    const [csvImportFeedback, setCsvImportFeedback] = useState(null);
    const [isExporting, setIsExporting] = useState(false);

    // Product Form field states
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [mrp, setMrp] = useState('');
    const [sellingPrice, setSellingPrice] = useState('');
    const [stock, setStock] = useState('');
    const [unit, setUnit] = useState('kg');
    const [imageUrl, setImageUrl] = useState('');
    const [isActive, setIsActive] = useState(true);
    const [statusFilter, setStatusFilter] = useState('active');
    const [uploading, setUploading] = useState(false);
    const [uploadMode, setUploadMode] = useState('file');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');
    
    // Clothing Spec states
    const [brand, setBrand] = useState('');
    const [gender, setGender] = useState('');
    const [sizes, setSizes] = useState([]);
    const [colors, setColors] = useState([]);
    const [showClothingSpecsToggle, setShowClothingSpecsToggle] = useState(false);

    const [formError, setFormError] = useState('');
    const [mutationLoading, setMutationLoading] = useState(false);

    // 1. Fetch Categories
    const { data: categoriesData } = useQuery({
        queryKey: ['adminCategoriesList'],
        queryFn: async () => {
            const res = await api.get('/categories', { params: { includeInactive: 'true' } });
            return res.data.categories;
        }
    });
    const categories = categoriesData || [];

    const selectedCategoryObj = categories.find(c => c._id === selectedCategory);
    const selectedCategoryName = selectedCategoryObj ? selectedCategoryObj.name : '';

    // Form Derived States for Category & Feature Toggles
    const CLOTHING_REGEX = /cloth|fashion|apparel|wear|shoe|footwear|shirt|pant|dress|garment|jeans|t-shirt|top|saree|kurti|innerwear|jacket|suit|trouser|skirt|hoodie|activewear|ethnic|textile|boutique/i;
    const GROCERY_REGEX = /groc|veg|fruit|dairy|egg|bakery|bread|beverage|drink|snack|meat|fish|spice|oil|grain|rice|dal|flour|staple|food/i;

    const currentFormCategoryObj = categories.find(c => c._id === categoryId);
    const isClothingCategory = currentFormCategoryObj 
        ? CLOTHING_REGEX.test(currentFormCategoryObj.name)
        : false;
    const isGroceryCategory = currentFormCategoryObj 
        ? GROCERY_REGEX.test(currentFormCategoryObj.name)
        : false;

    const shouldShowClothingSpecs = isClothingCategory || showClothingSpecsToggle || Boolean(brand) || Boolean(gender) || (Array.isArray(sizes) && sizes.length > 0) || (Array.isArray(colors) && colors.length > 0);

    const handleFormCategorySelect = (newCatId) => {
        setCategoryId(newCatId);
        const catObj = categories.find(c => c._id === newCatId);
        if (!catObj) return;

        const catName = catObj.name;
        if (CLOTHING_REGEX.test(catName)) {
            if (/shoe|footwear|sock/i.test(catName)) {
                setUnit('pair');
            } else if (unit !== 'piece' && unit !== 'pair') {
                setUnit('piece');
            }
        } else if (/dairy|milk|beverage|drink|juice|water/i.test(catName)) {
            if (unit !== 'liter' && unit !== 'ml') setUnit('liter');
        } else if (/veg|fruit|meat|grain|rice|flour|sugar|dal|spice/i.test(catName)) {
            if (unit !== 'kg' && unit !== 'g') setUnit('kg');
        }
    };

    // 2. Fetch Products
    const { data: productsRes, isLoading } = useQuery({
        queryKey: ['adminProducts', search, selectedCategory, statusFilter, page],
        queryFn: async () => {
            const params = {
                page,
                limit,
                search: search.trim() || undefined,
                categoryId: selectedCategory || undefined,
                status: statusFilter !== 'all' ? statusFilter : undefined,
                includeInactive: 'true'
            };
            const res = await api.get('/products', { params });
            return res.data;
        },
        keepPreviousData: true
    });

    const products = productsRes?.products || [];
    const pagination = productsRes?.pagination || { total: 0, pages: 1 };

    // Toggle Size Selection
    const toggleSize = (sz) => {
        setSizes(prev => prev.includes(sz) ? prev.filter(s => s !== sz) : [...prev, sz]);
    };

    // Toggle Color Selection
    const toggleColor = (clr) => {
        setColors(prev => prev.includes(clr) ? prev.filter(c => c !== clr) : [...prev, clr]);
    };

    // Batch Edit Handlers
    const handlePriceChange = (productId, type, newValue, originalProduct) => {
        const val = Math.max(0, Number(newValue));
        
        setPriceEdits(prev => {
            const current = prev[productId] || { 
                sellingPrice: originalProduct.sellingPrice, 
                mrp: originalProduct.mrp,
                stock: originalProduct.stock
            };
            const updated = {
                ...current,
                [type]: val,
                isEdited: true
            };

            if (type === 'sellingPrice' && updated.sellingPrice > updated.mrp) {
                updated.mrp = updated.sellingPrice;
            } else if (type === 'mrp' && updated.sellingPrice > updated.mrp) {
                updated.sellingPrice = updated.mrp;
            }

            return {
                ...prev,
                [productId]: updated
            };
        });
    };

    const adjustPrice = (productId, type, increment, originalProduct) => {
        const currentEdits = priceEdits[productId];
        const currentVal = currentEdits 
            ? currentEdits[type] 
            : originalProduct[type];
        
        const newVal = Math.max(0, currentVal + increment);
        handlePriceChange(productId, type, newVal, originalProduct);
    };

    const editedProductIds = Object.keys(priceEdits).filter(id => priceEdits[id].isEdited);
    const editedCount = editedProductIds.length;

    const handleSaveAllBatchEdits = async () => {
        if (editedCount === 0) return;
        setIsSavingBatch(true);
        try {
            const updates = editedProductIds.map(productId => ({
                productId,
                mrp: priceEdits[productId].mrp,
                sellingPrice: priceEdits[productId].sellingPrice,
                stock: priceEdits[productId].stock
            }));

            await api.patch('/products/bulk-price', { updates });
            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            setPriceEdits({});
        } catch (err) {
            console.error('Batch update failed', err);
        } finally {
            setIsSavingBatch(false);
        }
    };

    const handleDiscardBatchEdits = () => {
        setPriceEdits({});
    };

    // CSV Handlers
    const handleCsvFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setCsvFile(file);
        setCsvImportFeedback(null);

        const reader = new FileReader();
        reader.onload = (evt) => {
            const text = evt.target.result;
            const parsedRows = parseCSVText(text);
            const validation = validateImportRows(parsedRows, categories);
            setCsvValidationResult(validation);
        };
        reader.readAsText(file);
    };

    const handleConfirmCsvImport = async () => {
        if (!csvValidationResult || csvValidationResult.validCount === 0) return;
        setCsvImporting(true);
        setCsvImportFeedback(null);
        try {
            const res = await api.post('/products/bulk-import', {
                products: csvValidationResult.validRows
            });
            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            setCsvImportFeedback({
                type: 'success',
                message: res.data.message,
                stats: res.data.stats,
                errors: res.data.errors
            });
            setCsvFile(null);
            setCsvValidationResult(null);
        } catch (err) {
            setCsvImportFeedback({
                type: 'error',
                message: err.response?.data?.error || 'Bulk import failed'
            });
        } finally {
            setCsvImporting(false);
        }
    };

    const handleExportCatalog = async () => {
        setIsExporting(true);
        try {
            const params = { limit: 1000 };
            if (selectedCategory) {
                params.categoryId = selectedCategory;
            }
            if (search.trim()) {
                params.search = search.trim();
            }

            const res = await api.get('/products', { params });
            const exportProducts = res.data.products || [];
            const csvContent = exportCatalogToCSV(exportProducts);
            
            const catSuffix = selectedCategoryName 
                ? selectedCategoryName.toLowerCase().replace(/[^a-z0-9]/g, '_')
                : 'all_products';
            const dateStr = new Date().toISOString().split('T')[0];

            downloadCSV(`freshmart_catalog_${catSuffix}_${dateStr}.csv`, csvContent);
        } catch (err) {
            console.error('Failed to export catalog', err);
        } finally {
            setIsExporting(false);
        }
    };

    // Table Columns definition for List Tab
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
                        loading="lazy"
                        decoding="async"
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
            cell: ({ row }) => {
                const p = row.original;
                return (
                    <div>
                        <div className="font-bold text-brand-text text-sm flex items-center gap-1.5">
                            {p.name}
                            {p.brand && (
                                <span className="px-1.5 py-0.2 rounded bg-brand-card text-[9px] font-semibold text-primary border border-primary/20">
                                    {p.brand}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] text-brand-muted capitalize">{p.unit}</span>
                            {p.gender && (
                                <span className="text-[9px] text-brand-muted font-medium bg-brand-bg px-1 rounded border border-brand-border">
                                    {p.gender}
                                </span>
                            )}
                            {Array.isArray(p.sizes) && p.sizes.length > 0 && (
                                <span className="text-[9px] font-bold text-emerald-400">
                                    Sizes: {p.sizes.join(', ')}
                                </span>
                            )}
                        </div>
                    </div>
                );
            }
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
            accessorKey: 'isActive',
            header: 'STATUS',
            cell: ({ row }) => {
                const product = row.original;
                const active = product.isActive !== false;
                return (
                    <button
                        type="button"
                        onClick={() => handleToggleProductStatus(product)}
                        className={`px-2.5 py-1 rounded-full border text-[10px] font-bold cursor-pointer transition-all flex items-center gap-1.5 ${
                            active
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 hover:bg-red-500/20'
                        }`}
                        title={active ? 'Click to deactivate product' : 'Click to activate product'}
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

    // Open Add/Edit Modal
    const openFormModal = (product = null) => {
        setFormError('');
        setShowClothingSpecsToggle(false);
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
            setUnit(product.unit || 'piece');
            setImageUrl(product.image || '');
            setUploadMode(product.image ? 'url' : 'file');
            setBrand(product.brand || '');
            setGender(product.gender || '');
            setSizes(Array.isArray(product.sizes) ? product.sizes : []);
            setColors(Array.isArray(product.colors) ? product.colors : []);
            setIsActive(product.isActive !== false);
        } else {
            setEditingProduct(null);
            setName('');
            setDescription('');
            setCategoryId(selectedCategory || categories[0]?._id || '');
            setMrp('');
            setSellingPrice('');
            setStock('');
            setUnit('piece');
            setImageUrl('');
            setUploadMode('file');
            setBrand('');
            setGender('');
            setSizes([]);
            setColors([]);
            setIsActive(true);
        }
        setIsFormOpen(true);
    };

    const closeFormModal = () => {
        setShowClothingSpecsToggle(false);
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setIsFormOpen(false);
    };

    // Toggle Product Status (Confirmation required for deactivation)
    const handleToggleProductStatus = async (product) => {
        if (product.isActive !== false) {
            setDeletingId(product._id);
            setIsDeleteOpen(true);
        } else {
            try {
                await api.put(`/products/${product._id}`, { isActive: true });
                queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            } catch (err) {
                console.error('Failed to activate product', err);
            }
        }
    };

    // Save Product Handler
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
                    headers: { 'Content-Type': 'multipart/form-data' }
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
                image: finalImageUrl,
                brand: brand.trim(),
                gender,
                sizes,
                colors,
                isActive
            };

            if (editingProduct) {
                await api.put(`/products/${editingProduct._id}`, payload);
            } else {
                await api.post('/products', payload);
            }

            queryClient.invalidateQueries({ queryKey: ['adminProducts'] });
            closeFormModal();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to save product.');
        } finally {
            setMutationLoading(false);
        }
    };

    // Delete Product Handlers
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

    const applyPreset = (preset) => {
        setName(preset.name);
        setMrp(preset.mrp);
        setSellingPrice(preset.sellingPrice);
        setUnit(preset.unit);
        setImageUrl(preset.url);
        setBrand(preset.brand || '');
        setGender(preset.gender || '');
        setSizes(preset.sizes || []);
        setColors(preset.colors || []);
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

    return (
        <div className="p-6 space-y-6 pb-20">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text">Products</h2>
                    <p className="text-xs text-brand-muted mt-1">Manage groceries, clothing, apparel, pricing, and CSV catalog</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={handleExportCatalog}
                        disabled={isExporting}
                        className="h-10 px-3.5 bg-brand-bg border border-brand-border hover:bg-brand-card hover:border-primary/40 text-brand-text font-semibold rounded-lg flex items-center gap-1.5 transition-all text-xs cursor-pointer disabled:opacity-50"
                        title={selectedCategoryName ? `Export ${selectedCategoryName} products to CSV` : 'Export all products to CSV'}
                    >
                        {isExporting ? <Loader2 size={15} className="animate-spin text-primary" /> : <Download size={15} className="text-primary" />}
                        <span>{selectedCategoryName ? `Export '${selectedCategoryName}' CSV` : 'Export All CSV'}</span>
                    </button>

                    <button
                        onClick={() => setIsCsvModalOpen(true)}
                        className="h-10 px-3.5 bg-brand-bg border border-brand-border hover:bg-brand-card hover:border-emerald-500/40 text-brand-text font-semibold rounded-lg flex items-center gap-1.5 transition-all text-xs cursor-pointer"
                    >
                        <FileSpreadsheet size={15} className="text-emerald-500" />
                        <span>Bulk CSV Upload</span>
                    </button>

                    <button
                        onClick={() => openFormModal()}
                        className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center gap-1.5 transition-all glow-btn cursor-pointer text-xs shadow-sm"
                    >
                        <Plus size={16} /> Add Product
                    </button>
                </div>
            </div>

            {/* Sliding Tab Header */}
            <div className="flex border-b border-brand-border/60">
                <button
                    onClick={() => setActiveTab('list')}
                    className={`pb-3 px-6 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                        activeTab === 'list'
                            ? 'border-primary text-primary font-black'
                            : 'border-transparent text-brand-muted hover:text-brand-text'
                    }`}
                >
                    All Products Catalog
                </button>
                <button
                    onClick={() => {
                        setActiveTab('quick-price');
                        setPage(1);
                    }}
                    className={`pb-3 px-6 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                        activeTab === 'quick-price'
                            ? 'border-primary text-primary font-black'
                            : 'border-transparent text-brand-muted hover:text-brand-text'
                    }`}
                >
                    <span>⚡ Batch Price & Stock Editor</span>
                    {editedCount > 0 && (
                        <span className="px-1.5 py-0.2 bg-amber-500 text-zinc-950 text-[10px] font-black rounded-full">
                            {editedCount}
                        </span>
                    )}
                </button>
            </div>

            {/* Filter Controls & Main Content Panel */}
            <div className="glass-panel rounded-2xl p-5 space-y-5">
                <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                    <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                placeholder="Search products by name or brand..."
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

                        <div className="relative flex flex-col sm:flex-row items-center gap-2">
                            <select
                                value={selectedCategory}
                                onChange={(e) => {
                                    setSelectedCategory(e.target.value);
                                    setPage(1);
                                }}
                                className="h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text w-full sm:w-48 cursor-pointer font-medium"
                            >
                                <option value="">All Categories (Whole Store)</option>
                                {categories.map((cat) => (
                                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                                ))}
                            </select>

                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text w-full sm:w-44 cursor-pointer font-medium"
                            >
                                <option value="all">All Statuses (Active & Inactive)</option>
                                <option value="active">Active Only</option>
                                <option value="inactive">Inactive Only</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                        {selectedCategoryName && (
                            <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary font-bold text-[11px] flex items-center gap-1">
                                <Filter size={12} /> Filtered: {selectedCategoryName}
                            </span>
                        )}
                        <span className="text-brand-muted font-medium">
                            Total items: <span className="font-bold text-brand-text">{pagination.total}</span>
                        </span>
                    </div>
                </div>

                {activeTab === 'list' ? (
                    <DataTable
                        columns={columns}
                        data={products}
                        isLoading={isLoading}
                        emptyStateIcon={Package}
                        emptyStateTitle={selectedCategoryName ? `No products in '${selectedCategoryName}'` : "No products catalogued"}
                        emptyStateDescription="Try clearing category filters or add a new product."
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
                                                loading="lazy"
                                                decoding="async"
                                                className="w-14 h-14 rounded-lg border border-brand-border object-cover bg-brand-bg flex-shrink-0"
                                            />
                                        ) : (
                                            <div className="w-14 h-14 rounded-lg bg-brand-bg/50 border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                                <Package size={20} />
                                            </div>
                                        )}
                                        
                                        <div className="space-y-1">
                                            <h4 className="font-bold text-brand-text text-sm leading-tight flex items-center gap-1.5">
                                                {product.name}
                                                {product.brand && (
                                                    <span className="px-1.5 py-0.2 rounded bg-brand-card text-[9px] font-semibold text-primary border border-primary/20">
                                                        {product.brand}
                                                    </span>
                                                )}
                                            </h4>
                                            <div className="flex flex-wrap gap-1.5 items-center">
                                                <span className="text-[10px] text-brand-muted capitalize">{product.unit}</span>
                                                <span className="w-1 h-1 rounded-full bg-brand-border"></span>
                                                <span className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-brand-muted">
                                                    {product.categoryId?.name || 'Uncategorized'}
                                                </span>
                                            </div>
                                            {Array.isArray(product.sizes) && product.sizes.length > 0 && (
                                                <div className="text-[9px] text-emerald-400 font-semibold pt-0.5">
                                                    Sizes: {product.sizes.join(', ')}
                                                </div>
                                            )}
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
                ) : (
                    /* Batch Price Editor */
                    <div className="space-y-4">
                        <div className="p-3 bg-brand-bg/60 border border-brand-border/60 rounded-xl flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2 text-brand-muted">
                                <Sparkles size={15} className="text-primary flex-shrink-0" />
                                <span>Edits are buffered locally. Click <strong>"Save All Changes"</strong> to apply in 1 payload.</span>
                            </div>
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-brand-border/60 text-brand-muted font-bold">
                                        <th className="py-3 px-4">Product Info</th>
                                        <th className="py-3 px-4 w-40 text-center">MRP (₹)</th>
                                        <th className="py-3 px-4 w-40 text-center">Selling Price (₹)</th>
                                        <th className="py-3 px-4 w-36 text-center">Stock Level</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {isLoading ? (
                                        <tr>
                                            <td colSpan="4" className="text-center py-8">
                                                <Loader2 className="animate-spin mx-auto text-primary" size={20} />
                                            </td>
                                        </tr>
                                    ) : products.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="text-center py-8 text-brand-muted">
                                                No products found.
                                            </td>
                                        </tr>
                                    ) : (
                                        products.map((product) => {
                                            const editState = priceEdits[product._id] || { 
                                                sellingPrice: product.sellingPrice, 
                                                mrp: product.mrp,
                                                stock: product.stock
                                            };
                                            const isEditedRow = priceEdits[product._id]?.isEdited;

                                            return (
                                                <tr key={product._id} className={`border-b border-brand-border/40 ${isEditedRow ? 'bg-primary/5' : 'hover:bg-brand-card/40'}`}>
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center gap-3">
                                                            {product.image ? (
                                                                <img src={product.image} className="w-10 h-10 rounded-lg object-cover border border-brand-border bg-brand-bg flex-shrink-0" />
                                                            ) : (
                                                                <div className="w-10 h-10 rounded-lg bg-brand-bg border border-brand-border flex items-center justify-center text-brand-muted flex-shrink-0">
                                                                    <Package size={16} />
                                                                </div>
                                                            )}
                                                            <div>
                                                                <div className="font-bold text-brand-text flex items-center gap-1.5">
                                                                    {product.name}
                                                                    {isEditedRow && <span className="w-2 h-2 rounded-full bg-amber-400"></span>}
                                                                </div>
                                                                <div className="text-[10px] text-brand-muted">{product.categoryId?.name || 'Uncategorized'} • {product.unit}</div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'mrp', -5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">-</button>
                                                            <input type="number" value={editState.mrp} onChange={(e) => handlePriceChange(product._id, 'mrp', e.target.value, product)} className="w-16 h-7 text-center rounded border border-brand-border bg-brand-bg font-bold text-xs" />
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'mrp', 5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">+</button>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'sellingPrice', -5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">-</button>
                                                            <input type="number" value={editState.sellingPrice} onChange={(e) => handlePriceChange(product._id, 'sellingPrice', e.target.value, product)} className="w-16 h-7 text-center rounded border border-brand-border bg-brand-bg font-bold text-xs text-primary" />
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'sellingPrice', 5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">+</button>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-4">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'stock', -5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">-</button>
                                                            <input type="number" value={editState.stock} onChange={(e) => handlePriceChange(product._id, 'stock', e.target.value, product)} className="w-16 h-7 text-center rounded border border-brand-border bg-brand-bg font-bold text-xs" />
                                                            <button type="button" onClick={() => adjustPrice(product._id, 'stock', 5, product)} className="w-6 h-6 bg-brand-bg border border-brand-border rounded flex items-center justify-center font-bold text-xs">+</button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* Sticky Actions Footer */}
            {editedCount > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-900/95 border border-primary/40 shadow-2xl backdrop-blur-md px-5 py-3 rounded-2xl flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
                        <span className="text-xs font-bold text-white"><strong className="text-primary font-black">{editedCount}</strong> item{editedCount > 1 ? 's' : ''} modified</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={handleDiscardBatchEdits} disabled={isSavingBatch} className="h-8 px-3 bg-zinc-800 text-zinc-300 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer">
                            <RotateCcw size={12} /> Discard
                        </button>
                        <button onClick={handleSaveAllBatchEdits} disabled={isSavingBatch} className="h-8 px-4 bg-primary text-zinc-950 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer glow-btn">
                            {isSavingBatch ? <Loader2 size={14} className="animate-spin" /> : <><Save size={14} /><span>Save All Changes (1 Payload)</span></>}
                        </button>
                    </div>
                </div>
            )}

            {/* CSV Import & Export Modal */}
            {isCsvModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !csvImporting && setIsCsvModalOpen(false)} />
                    <div className="glass-panel w-full max-w-2xl rounded-2xl p-6 relative z-10 space-y-4 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <h3 className="text-base font-bold text-brand-text flex items-center gap-2">
                                <FileSpreadsheet size={18} className="text-emerald-500" /> CSV Bulk Product Upload & Export
                            </h3>
                            <button onClick={() => setIsCsvModalOpen(false)} className="text-brand-muted hover:text-brand-text p-1 cursor-pointer">
                                <X size={16} />
                            </button>
                        </div>

                        <div className="flex border-b border-brand-border/40">
                            <button
                                onClick={() => setCsvTab('import')}
                                className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                                    csvTab === 'import' ? 'border-primary text-primary font-bold' : 'border-transparent text-brand-muted'
                                }`}
                            >
                                Import Products from CSV
                            </button>
                            <button
                                onClick={() => setCsvTab('export')}
                                className={`pb-2.5 px-4 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                                    csvTab === 'export' ? 'border-primary text-primary font-bold' : 'border-transparent text-brand-muted'
                                }`}
                            >
                                Export Catalog (.csv)
                            </button>
                        </div>

                        {csvTab === 'import' ? (
                            <div className="space-y-4">
                                {selectedCategoryName && (
                                    <div className="p-3 bg-primary/10 border border-primary/20 text-xs rounded-xl text-primary font-semibold flex items-center justify-between">
                                        <span>Current Category Context: <strong>{selectedCategoryName}</strong></span>
                                        <span className="text-[10px] text-brand-muted font-normal">(CSV rows with other category names will match their respective categories)</span>
                                    </div>
                                )}

                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-brand-muted uppercase">SELECT CSV FILE TO UPLOAD</label>
                                    <label className="h-28 border-2 border-dashed border-brand-border hover:border-primary/50 transition-all rounded-xl flex flex-col items-center justify-center cursor-pointer bg-brand-bg/30">
                                        <UploadCloud size={24} className="text-primary mb-1" />
                                        <span className="text-xs font-bold text-brand-text">
                                            {csvFile ? csvFile.name : 'Click to select CSV file'}
                                        </span>
                                        <span className="text-[10px] text-brand-muted mt-0.5">Supports .csv files formatted with Name, Category, MRP, Price, Stock, Sizes, Colors</span>
                                        <input type="file" accept=".csv" onChange={handleCsvFileChange} className="hidden" />
                                    </label>
                                </div>

                                {csvValidationResult && (
                                    <div className="space-y-3 border-t border-brand-border pt-3">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-xs font-bold text-brand-text">Import Validation Preview</h4>
                                            <div className="flex items-center gap-2 text-[10px] font-bold">
                                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                                    {csvValidationResult.validCount} Valid
                                                </span>
                                                {csvValidationResult.errorCount > 0 && (
                                                    <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-500 border border-red-500/20">
                                                        {csvValidationResult.errorCount} Errors
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="max-h-48 overflow-y-auto border border-brand-border/60 rounded-xl">
                                            <table className="w-full text-left text-[11px]">
                                                <thead className="bg-brand-bg/80 sticky top-0 border-b border-brand-border">
                                                    <tr>
                                                        <th className="py-2 px-3">Row</th>
                                                        <th className="py-2 px-3">Product Name</th>
                                                        <th className="py-2 px-3">Category</th>
                                                        <th className="py-2 px-3">MRP / Selling</th>
                                                        <th className="py-2 px-3">Stock</th>
                                                        <th className="py-2 px-3">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {csvValidationResult.allRows.map((row) => (
                                                        <tr key={row.rowNumber} className={`border-b border-brand-border/30 ${!row.isValid ? 'bg-red-500/5' : ''}`}>
                                                            <td className="py-2 px-3 text-brand-muted">#{row.rowNumber}</td>
                                                            <td className="py-2 px-3 font-bold text-brand-text">{row.data.name || '—'}</td>
                                                            <td className="py-2 px-3 text-brand-muted">{row.data.categoryName || '—'}</td>
                                                            <td className="py-2 px-3">₹{row.data.mrp} / ₹{row.data.sellingPrice}</td>
                                                            <td className="py-2 px-3">{row.data.stock}</td>
                                                            <td className="py-2 px-3">
                                                                {row.isValid ? (
                                                                    <span className="text-emerald-500 font-bold text-[10px] flex items-center gap-1">
                                                                        <CheckCircle2 size={12} /> Ready
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-red-500 font-bold text-[10px] flex items-center gap-1" title={row.errors.join(', ')}>
                                                                        <AlertCircle size={12} /> {row.errors[0]}
                                                                    </span>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {csvImportFeedback && (
                                    <div className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                                        csvImportFeedback.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
                                    }`}>
                                        <div className="font-bold">{csvImportFeedback.message}</div>
                                        {csvImportFeedback.errors?.length > 0 && (
                                            <div className="text-[10px] text-red-300 list-disc pl-4 space-y-0.5">
                                                {csvImportFeedback.errors.map((e, idx) => (
                                                    <div key={idx}>{e}</div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setIsCsvModalOpen(false)} className="h-9 px-4 border border-brand-border text-xs font-semibold rounded-lg text-brand-text hover:bg-brand-card cursor-pointer">
                                        Close
                                    </button>
                                    <button type="button" onClick={handleConfirmCsvImport} disabled={csvImporting || !csvValidationResult || csvValidationResult.validCount === 0} className="h-9 px-4 bg-primary text-zinc-950 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm">
                                        {csvImporting ? <Loader2 size={14} className="animate-spin" /> : <span>Confirm Import ({csvValidationResult?.validCount || 0} items)</span>}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* Export Tab */
                            <div className="space-y-4 py-2">
                                <div className="p-4 bg-brand-bg/50 border border-brand-border/60 rounded-xl space-y-2">
                                    <h4 className="text-xs font-bold text-brand-text flex items-center gap-1.5">
                                        <Download size={14} className="text-primary" /> Export Product Catalog (.csv)
                                    </h4>
                                    <p className="text-[11px] text-brand-muted">
                                        {selectedCategoryName 
                                            ? `Exports products belonging strictly to category '${selectedCategoryName}'.`
                                            : 'No category filter applied. Exports ALL products across the entire store.'}
                                    </p>
                                    <button onClick={handleExportCatalog} disabled={isExporting} className="h-8 px-3 bg-brand-bg border border-brand-border hover:border-primary text-xs font-bold rounded-lg text-brand-text flex items-center gap-1.5 transition-all cursor-pointer">
                                        {isExporting ? <Loader2 size={14} className="animate-spin text-primary" /> : <Download size={14} className="text-primary" />}
                                        <span>{selectedCategoryName ? `Export '${selectedCategoryName}' CSV` : 'Export All Products CSV'}</span>
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Dialog Form for Add/Edit (Full Screen Spacious Layout) */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => !mutationLoading && closeFormModal()} />
                    <div className="glass-panel w-full max-w-6xl h-full max-h-[95vh] rounded-2xl p-5 md:p-7 relative z-10 flex flex-col space-y-5 overflow-y-auto">
                        <div className="flex items-center justify-between border-b border-brand-border pb-3">
                            <div>
                                <h3 className="text-lg font-bold text-brand-text flex items-center gap-2">
                                    {editingProduct ? 'Edit Product' : 'Add New Product'}
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 border border-primary/20 text-primary">
                                        Full Screen Editor
                                    </span>
                                </h3>
                                <p className="text-xs text-brand-muted mt-0.5">
                                    {isClothingCategory ? 'Clothing & Fashion product entry' : 'Grocery & Store product entry'}
                                </p>
                            </div>
                            <button onClick={() => closeFormModal()} disabled={mutationLoading} className="text-brand-muted hover:text-brand-text p-1.5 hover:bg-brand-bg rounded-lg cursor-pointer transition-all">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveProduct} className="flex-1 flex flex-col justify-between space-y-5 overflow-y-auto">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Left Column (7 cols): Main Details & Category Features */}
                                <div className="lg:col-span-7 space-y-4">
                                    {/* Product Name */}
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-bold text-brand-muted uppercase">PRODUCT NAME</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Fresh Tomatoes, Organic Milk, Cotton Polo T-Shirt"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full h-10 px-3.5 text-xs rounded-lg input-field font-medium"
                                            required
                                            disabled={mutationLoading}
                                        />
                                    </div>

                                    {/* Category, Unit & Status */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">CATEGORY</label>
                                            <select
                                                value={categoryId}
                                                onChange={(e) => handleFormCategorySelect(e.target.value)}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer font-medium"
                                                required
                                                disabled={mutationLoading}
                                            >
                                                <option value="" disabled>Select category</option>
                                                {categories.map((cat) => (
                                                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">MEASUREMENT UNIT</label>
                                            <select
                                                value={unit}
                                                onChange={(e) => setUnit(e.target.value)}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer font-semibold"
                                                disabled={mutationLoading}
                                            >
                                                <option value="piece">piece (Single/Grocery)</option>
                                                <option value="pair">pair (Shoes/Socks)</option>
                                                <option value="pack">pack (Box/Bundle)</option>
                                                <option value="kg">kg (Weight)</option>
                                                <option value="g">g (Grams)</option>
                                                <option value="liter">liter (Liquids)</option>
                                                <option value="ml">ml (Milliliters)</option>
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">STATUS</label>
                                            <select
                                                value={isActive ? 'active' : 'inactive'}
                                                onChange={(e) => setIsActive(e.target.value === 'active')}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer font-semibold"
                                                disabled={mutationLoading}
                                            >
                                                <option value="active">🟢 Active</option>
                                                <option value="inactive">🔴 Inactive</option>
                                            </select>
                                        </div>
                                    </div>

                                    {/* Dynamic Category Feature Banner */}
                                    {currentFormCategoryObj && (
                                        <div className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between border ${
                                            isClothingCategory 
                                                ? 'bg-primary/10 border-primary/30 text-primary'
                                                : isGroceryCategory 
                                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                                    : 'bg-brand-bg/60 border-brand-border text-brand-muted'
                                        }`}>
                                            <div className="flex items-center gap-2">
                                                {isClothingCategory && <Shirt size={16} className="text-primary flex-shrink-0" />}
                                                {isGroceryCategory && <Package size={16} className="text-emerald-400 flex-shrink-0" />}
                                                {!isClothingCategory && !isGroceryCategory && <Tag size={16} className="text-brand-muted flex-shrink-0" />}
                                                
                                                <div>
                                                    <span className="font-bold">
                                                        {isClothingCategory 
                                                            ? `👕 Category: '${currentFormCategoryObj.name}' (Clothing & Apparel)`
                                                            : isGroceryCategory
                                                                ? `🥦 Category: '${currentFormCategoryObj.name}' (Grocery & Fresh Store)`
                                                                : `🏷️ Category: '${currentFormCategoryObj.name}'`}
                                                    </span>
                                                    <p className="text-[10px] opacity-80 font-normal mt-0.5">
                                                        {isClothingCategory 
                                                            ? 'Sizes (S, M, L, XL...), Colors (Black, White...), Brand & Gender specs auto-enabled below!'
                                                            : isGroceryCategory
                                                                ? 'Standard grocery pricing & weight units active. Clothing options hidden for a clean form.'
                                                                : 'Standard product fields active.'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Pricing & Stock */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">MRP (₹)</label>
                                            <input
                                                type="number"
                                                value={mrp}
                                                onChange={(e) => setMrp(e.target.value)}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field"
                                                min="0"
                                                required
                                                disabled={mutationLoading}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">SELLING PRICE (₹)</label>
                                            <input
                                                type="number"
                                                value={sellingPrice}
                                                onChange={(e) => setSellingPrice(e.target.value)}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field font-bold text-primary"
                                                min="0"
                                                required
                                                disabled={mutationLoading}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">STOCK LEVEL</label>
                                            <input
                                                type="number"
                                                value={stock}
                                                onChange={(e) => setStock(e.target.value)}
                                                className="w-full h-10 px-3 text-xs rounded-lg input-field font-semibold"
                                                min="0"
                                                required
                                                disabled={mutationLoading}
                                            />
                                        </div>
                                    </div>

                                    {/* Clothing / Apparel Conditional Specs Section */}
                                    {shouldShowClothingSpecs ? (
                                        <div className="p-4 bg-brand-bg/50 border border-brand-border/60 rounded-xl space-y-3.5">
                                            <div className="flex items-center justify-between border-b border-brand-border/40 pb-2">
                                                <span className="text-xs font-bold text-brand-text flex items-center gap-1.5">
                                                    <Shirt size={15} className="text-primary" /> Clothing & Apparel Specifications
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    {isClothingCategory && (
                                                        <span className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[9px] font-bold">
                                                            Category: {currentFormCategoryObj?.name}
                                                        </span>
                                                    )}
                                                    {!isClothingCategory && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setShowClothingSpecsToggle(false);
                                                                setBrand('');
                                                                setGender('');
                                                                setSizes([]);
                                                                setColors([]);
                                                            }}
                                                            className="text-[10px] text-red-400 hover:underline cursor-pointer font-semibold"
                                                        >
                                                            Hide Specs
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-bold text-brand-muted uppercase">BRAND NAME</label>
                                                    <input
                                                        type="text"
                                                        placeholder="e.g. Nike, Levi's, Zara"
                                                        value={brand}
                                                        onChange={(e) => setBrand(e.target.value)}
                                                        className="w-full h-9 px-3 text-xs rounded-lg input-field"
                                                        disabled={mutationLoading}
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-bold text-brand-muted uppercase">TARGET GENDER</label>
                                                    <select
                                                        value={gender}
                                                        onChange={(e) => setGender(e.target.value)}
                                                        className="w-full h-9 px-3 text-xs rounded-lg input-field bg-brand-bg text-brand-text cursor-pointer"
                                                        disabled={mutationLoading}
                                                    >
                                                        <option value="">None / General</option>
                                                        <option value="Unisex">Unisex</option>
                                                        <option value="Men">Men</option>
                                                        <option value="Women">Women</option>
                                                        <option value="Kids">Kids</option>
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Sizes Selector */}
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-bold text-brand-muted uppercase flex items-center justify-between">
                                                    <span>AVAILABLE SIZES</span>
                                                    {sizes.length > 0 && <span className="text-primary font-bold">{sizes.length} selected</span>}
                                                </label>
                                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                    {AVAILABLE_SIZES.map(sz => {
                                                        const isSelected = sizes.includes(sz);
                                                        return (
                                                            <button
                                                                key={sz}
                                                                type="button"
                                                                onClick={() => toggleSize(sz)}
                                                                className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer border ${
                                                                    isSelected 
                                                                        ? 'bg-primary text-zinc-950 border-primary font-extrabold shadow-sm' 
                                                                        : 'bg-brand-bg/60 border-brand-border text-brand-muted hover:text-brand-text'
                                                                }`}
                                                            >
                                                                {sz}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {/* Colors Selector */}
                                            <div className="space-y-1.5">
                                                <label className="text-[9px] font-bold text-brand-muted uppercase flex items-center justify-between">
                                                    <span>AVAILABLE COLORS</span>
                                                    {colors.length > 0 && <span className="text-primary font-bold">{colors.length} selected</span>}
                                                </label>
                                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                    {AVAILABLE_COLORS.map(clr => {
                                                        const isSelected = colors.includes(clr);
                                                        return (
                                                            <button
                                                                key={clr}
                                                                type="button"
                                                                onClick={() => toggleColor(clr)}
                                                                className={`px-2.5 py-1 text-[10px] font-bold rounded-md transition-all cursor-pointer border ${
                                                                    isSelected 
                                                                        ? 'bg-emerald-500 text-zinc-950 border-emerald-500 font-extrabold shadow-sm' 
                                                                        : 'bg-brand-bg/60 border-brand-border text-brand-muted hover:text-brand-text'
                                                                }`}
                                                            >
                                                                {clr}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="p-3 bg-brand-bg/30 border border-brand-border/40 rounded-xl flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <Shirt size={16} className="text-brand-muted" />
                                                <div>
                                                    <span className="text-xs font-semibold text-brand-text">Clothing & Apparel Options</span>
                                                    <p className="text-[10px] text-brand-muted">Hidden for grocery products. Enable if adding clothing or shoes.</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setShowClothingSpecsToggle(true)}
                                                className="px-3 py-1.5 bg-brand-card hover:bg-brand-border border border-brand-border text-brand-text text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                                            >
                                                <Plus size={13} className="text-primary" /> Enable Clothing Specs
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Right Column (5 cols): Photo Upload & Description */}
                                <div className="lg:col-span-5 space-y-4">
                                    {/* Image Input Container */}
                                    <div className="space-y-2 p-4 bg-brand-bg/40 border border-brand-border/60 rounded-xl">
                                        <div className="flex items-center justify-between">
                                            <label className="text-[10px] font-bold text-brand-muted uppercase">PRODUCT PHOTO</label>
                                            <div className="flex bg-brand-bg/50 border border-brand-border/40 p-0.5 rounded-lg">
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('file')}
                                                    className={`px-2.5 py-1 text-[9px] font-bold rounded-md cursor-pointer ${
                                                        uploadMode === 'file' ? 'bg-primary text-zinc-950 font-black' : 'text-brand-muted'
                                                    }`}
                                                >
                                                    Upload File
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('url')}
                                                    className={`px-2.5 py-1 text-[9px] font-bold rounded-md cursor-pointer ${
                                                        uploadMode === 'url' ? 'bg-primary text-zinc-950 font-black' : 'text-brand-muted'
                                                    }`}
                                                >
                                                    Paste URL
                                                </button>
                                            </div>
                                        </div>

                                        {uploadMode === 'file' ? (
                                            <div className="flex items-center gap-3">
                                                {(previewUrl || imageUrl) && (
                                                    <div className="relative w-24 h-24 rounded-xl overflow-hidden bg-brand-bg/30 border border-brand-border/60 flex-shrink-0">
                                                        <img src={previewUrl || imageUrl} alt="Preview" className="w-full h-full object-contain" />
                                                        <button type="button" onClick={handleRemoveImage} className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer">
                                                            <X size={10} />
                                                        </button>
                                                    </div>
                                                )}
                                                <label className="flex-1 h-24 border-2 border-dashed border-brand-border hover:border-primary/50 transition-all rounded-xl flex flex-col items-center justify-center cursor-pointer bg-brand-bg/25">
                                                    {uploading ? (
                                                        <Loader2 size={20} className="animate-spin text-primary" />
                                                    ) : (
                                                        <div className="flex flex-col items-center gap-1 p-2 text-center">
                                                            <UploadCloud size={22} className="text-primary" />
                                                            <span className="text-[10px] font-bold text-primary">{previewUrl || imageUrl ? 'Replace Photo' : 'Select Image File'}</span>
                                                        </div>
                                                    )}
                                                    <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" disabled={uploading || mutationLoading} />
                                                </label>
                                            </div>
                                        ) : (
                                            <input
                                                type="url"
                                                placeholder="https://example.com/image.jpg"
                                                value={imageUrl}
                                                onChange={(e) => setImageUrl(e.target.value)}
                                                className="w-full h-10 px-3.5 text-xs rounded-lg input-field"
                                                disabled={mutationLoading}
                                            />
                                        )}

                                        <div className="space-y-1.5 pt-2 border-t border-brand-border/40">
                                            <span className="text-[9px] font-bold text-brand-muted uppercase flex items-center gap-1">
                                                <Sparkles size={10} className="text-primary" /> Quick Demo Presets
                                            </span>
                                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                                                {PRESET_PRODUCTS.map((preset) => (
                                                    <button
                                                        key={preset.name}
                                                        type="button"
                                                        onClick={() => applyPreset(preset)}
                                                        className="px-2.5 py-1 text-[10px] bg-brand-bg/60 border border-brand-border hover:border-primary text-brand-text rounded-md cursor-pointer font-medium transition-all"
                                                    >
                                                        {preset.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Description */}
                                    <div className="space-y-1.5 rich-text-editor">
                                        <label className="text-[10px] font-bold text-brand-muted uppercase">PRODUCT DESCRIPTION (OPTIONAL)</label>
                                        <ReactQuill
                                            theme="snow"
                                            value={description}
                                            onChange={setDescription}
                                            modules={QUILL_MODULES}
                                            readOnly={mutationLoading}
                                        />
                                    </div>
                                </div>
                            </div>

                            {formError && (
                                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-lg flex items-center gap-2">
                                    <AlertTriangle size={14} />
                                    <span>{formError}</span>
                                </div>
                            )}

                            <div className="flex items-center justify-end gap-3 border-t border-brand-border pt-4">
                                <button type="button" onClick={() => closeFormModal()} disabled={mutationLoading} className="h-10 px-5 border border-brand-border text-xs font-semibold rounded-lg text-brand-text hover:bg-brand-card cursor-pointer">
                                    Cancel
                                </button>
                                <button type="submit" disabled={mutationLoading} className="h-10 px-6 bg-primary text-zinc-950 font-bold rounded-lg text-xs cursor-pointer shadow-sm glow-btn">
                                    {mutationLoading ? <Loader2 className="animate-spin" size={14} /> : <span>{editingProduct ? 'Save Changes' : 'Add Product'}</span>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Alert */}
            {isDeleteOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !mutationLoading && setIsDeleteOpen(false)} />
                    <div className="glass-panel w-full max-w-sm rounded-2xl p-6 relative z-10 space-y-4">
                        <div className="w-12 h-12 bg-red-500/10 border border-red-500/15 text-red-500 rounded-full flex items-center justify-center mx-auto">
                            <AlertTriangle size={22} />
                        </div>
                        <div className="text-center space-y-1">
                            <h3 className="text-sm font-bold text-brand-text">Deactivate Product?</h3>
                            <p className="text-xs text-brand-muted">Product will be deactivated from store catalog.</p>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setIsDeleteOpen(false)} className="h-9 px-3 border border-brand-border text-xs font-semibold text-brand-text rounded-lg">
                                Cancel
                            </button>
                            <button onClick={handleDeleteProduct} disabled={mutationLoading} className="h-9 px-4 bg-red-500 text-white rounded-lg text-xs font-semibold">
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
