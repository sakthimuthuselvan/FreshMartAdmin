import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import { 
    Image as ImageIcon, 
    Palette, 
    FolderKanban, 
    ShoppingBag, 
    Plus, 
    Trash2, 
    Edit, 
    Check, 
    X, 
    Loader2, 
    Sparkles, 
    Smartphone, 
    Layers, 
    Tag, 
    ExternalLink, 
    Eye, 
    Power,
    UploadCloud
} from 'lucide-react';

const GRADIENT_PRESETS = [
    { label: 'Emerald Glow', gradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', textColor: '#ffffff' },
    { label: 'Sunset Amber', gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)', textColor: '#ffffff' },
    { label: 'Midnight Blue', gradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', textColor: '#ffffff' },
    { label: 'Violet Luxe', gradient: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 100%)', textColor: '#ffffff' },
    { label: 'Ruby Velvet', gradient: 'linear-gradient(135deg, #be123c 0%, #f43f5e 100%)', textColor: '#ffffff' },
    { label: 'Dark Obsidian', gradient: 'linear-gradient(135deg, #18181b 0%, #27272a 100%)', textColor: '#a3e635' }
];

const SAMPLE_BANNERS = [
    { name: 'Fresh Vegetables', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800' },
    { name: 'Juicy Fruits', url: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=800' },
    { name: 'Organic Grocery', url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800' },
    { name: 'Bakery Delights', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800' }
];

export default function BannersPage() {
    const queryClient = useQueryClient();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBanner, setEditingBanner] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const [uploadMode, setUploadMode] = useState('file'); // 'file' or 'url'
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState('');

    // Form state
    const [formData, setFormData] = useState({
        title: '',
        subtitle: '',
        badgeText: '',
        designType: 'CUSTOM_DESIGN',
        imageUrl: '',
        backgroundColor: '#10b981',
        gradient: GRADIENT_PRESETS[0].gradient,
        textColor: '#ffffff',
        targetType: 'NONE',
        targetCategoryId: '',
        targetProductId: '',
        priority: 1,
        isActive: true
    });

    // Local JS image selection without instant upload
    const handleFileSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Clean up previous blob URL if exists
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }

        const localUrl = URL.createObjectURL(file);
        setSelectedFile(file);
        setPreviewUrl(localUrl);
        setFormData(prev => ({ ...prev, imageUrl: localUrl }));
    };

    // 1. Fetch All Banners for Admin
    const { data: bannersData, isLoading: bannersLoading } = useQuery({
        queryKey: ['adminBannersList'],
        queryFn: async () => {
            const res = await api.get('/banners/admin');
            return res.data.banners || [];
        }
    });
    const banners = bannersData || [];

    // 2. Fetch Categories for target mapping
    const { data: categoriesData } = useQuery({
        queryKey: ['categoriesList'],
        queryFn: async () => {
            const res = await api.get('/categories');
            return res.data.categories || [];
        }
    });
    const categories = categoriesData || [];

    // 3. Fetch Products for target mapping
    const { data: productsData } = useQuery({
        queryKey: ['productsList'],
        queryFn: async () => {
            const res = await api.get('/products');
            return res.data.products || [];
        }
    });
    const products = productsData || [];

    // Create Banner Mutation
    const createMutation = useMutation({
        mutationFn: async (payload) => {
            const res = await api.post('/banners', payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminBannersList'] });
            closeModal();
        },
        onError: (err) => {
            setErrorMsg(err.response?.data?.error || 'Failed to create banner');
        }
    });

    // Update Banner Mutation
    const updateMutation = useMutation({
        mutationFn: async ({ id, payload }) => {
            const res = await api.put(`/banners/${id}`, payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminBannersList'] });
            closeModal();
        },
        onError: (err) => {
            setErrorMsg(err.response?.data?.error || 'Failed to update banner');
        }
    });

    // Toggle Active Status Mutation
    const toggleStatusMutation = useMutation({
        mutationFn: async (id) => {
            const res = await api.patch(`/banners/${id}/status`);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminBannersList'] });
        }
    });

    // Delete Banner Mutation
    const deleteMutation = useMutation({
        mutationFn: async (id) => {
            const res = await api.delete(`/banners/${id}`);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['adminBannersList'] });
        }
    });

    const openCreateModal = () => {
        setEditingBanner(null);
        setErrorMsg('');
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');

        setFormData({
            title: 'Weekend Organic Harvest',
            subtitle: 'Get 30% OFF on all fresh farm picks',
            badgeText: 'SPECIAL OFFER',
            designType: 'CUSTOM_DESIGN',
            imageUrl: '',
            backgroundColor: '#10b981',
            gradient: GRADIENT_PRESETS[0].gradient,
            textColor: '#ffffff',
            targetType: 'NONE',
            targetCategoryId: '',
            targetProductId: '',
            priority: banners.length + 1,
            isActive: true
        });
        setIsModalOpen(true);
    };

    const openEditModal = (banner) => {
        setEditingBanner(banner);
        setErrorMsg('');
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl(banner.imageUrl || '');

        setFormData({
            title: banner.title || '',
            subtitle: banner.subtitle || '',
            badgeText: banner.badgeText || '',
            designType: banner.designType || 'CUSTOM_DESIGN',
            imageUrl: banner.imageUrl || '',
            backgroundColor: banner.backgroundColor || '#10b981',
            gradient: banner.gradient || GRADIENT_PRESETS[0].gradient,
            textColor: banner.textColor || '#ffffff',
            targetType: banner.targetType || 'NONE',
            targetCategoryId: banner.targetCategoryId?._id || banner.targetCategoryId || '',
            targetProductId: banner.targetProductId?._id || banner.targetProductId || '',
            priority: banner.priority || 1,
            isActive: banner.isActive !== false
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(previewUrl);
        }
        setSelectedFile(null);
        setPreviewUrl('');
        setIsModalOpen(false);
        setEditingBanner(null);
        setErrorMsg('');
    };

    // Form submission handler: Uploads file to API ONLY on submit
    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        if (!formData.title.trim()) {
            setErrorMsg('Title is required');
            return;
        }

        let finalImageUrl = formData.imageUrl;

        // If in IMAGE mode & file mode with a selected File, upload now
        if (formData.designType === 'IMAGE' && uploadMode === 'file' && selectedFile) {
            setUploading(true);
            try {
                const uploadData = new FormData();
                uploadData.append('image', selectedFile);

                const uploadRes = await api.post('/admin/products/upload', uploadData, {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                });

                if (uploadRes.data?.url) {
                    finalImageUrl = uploadRes.data.url;
                }
            } catch (err) {
                setErrorMsg(err.response?.data?.error || 'Failed to upload image file on submit');
                setUploading(false);
                return;
            } finally {
                setUploading(false);
            }
        } else if (formData.imageUrl && formData.imageUrl.startsWith('blob:')) {
            // Fallback if no file is present
            finalImageUrl = '';
        }

        const finalPayload = {
            ...formData,
            imageUrl: finalImageUrl
        };

        if (editingBanner) {
            updateMutation.mutate({ id: editingBanner._id, payload: finalPayload });
        } else {
            createMutation.mutate(finalPayload);
        }
    };

    const applyPreset = (preset) => {
        setFormData(prev => ({
            ...prev,
            gradient: preset.gradient,
            textColor: preset.textColor
        }));
    };

    return (
        <div className="p-6 space-y-6">
            
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-brand-text flex items-center gap-2">
                        <Sparkles className="text-primary" size={24} /> Hero Banners Manager
                    </h2>
                    <p className="text-xs text-brand-muted mt-1">
                        Create custom graphics or vibrant gradient cards mapped to Categories & Products
                    </p>
                </div>
                <button
                    onClick={openCreateModal}
                    className="h-10 px-4 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all text-xs cursor-pointer shadow-sm shadow-primary/20"
                >
                    <Plus size={16} /> Add Hero Banner
                </button>
            </div>

            {/* Banners Grid / List */}
            {bannersLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2.5">
                    <Loader2 className="animate-spin text-primary" size={28} />
                    <p className="text-xs text-brand-muted">Loading hero banners...</p>
                </div>
            ) : banners.length === 0 ? (
                <div className="glass-panel p-12 rounded-2xl text-center space-y-3">
                    <Sparkles className="mx-auto text-brand-muted" size={36} />
                    <h3 className="text-sm font-semibold text-brand-text">No hero banners created yet</h3>
                    <p className="text-xs text-brand-muted">Click the button above to design your first customer home banner.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {banners.map((banner) => (
                        <div 
                            key={banner._id} 
                            className={`glass-panel rounded-2xl overflow-hidden border transition-all space-y-3 flex flex-col justify-between ${
                                banner.isActive ? 'border-brand-border/60 hover:border-primary/40' : 'border-red-500/20 opacity-70'
                            }`}
                        >
                            {/* Banner Visual Preview Box */}
                            <div 
                                className="h-36 p-4 relative flex flex-col justify-between overflow-hidden shadow-inner"
                                style={
                                    banner.designType === 'IMAGE' && banner.imageUrl
                                        ? { backgroundImage: `url(${banner.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                                        : { background: banner.gradient || banner.backgroundColor }
                                }
                            >
                                {/* Active Badge & Priority Pill */}
                                <div className="flex items-center justify-between z-10">
                                    {banner.designType !== 'IMAGE' && banner.badgeText ? (
                                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-black/40 text-white backdrop-blur-md border border-white/10">
                                            {banner.badgeText}
                                        </span>
                                    ) : <div />}

                                    <span className="px-2 py-0.5 rounded-md text-[9px] font-extrabold bg-zinc-950/70 text-primary border border-primary/20 backdrop-blur-md">
                                        Priority #{banner.priority}
                                    </span>
                                </div>

                                {/* Banner Main Text - Only shown for CUSTOM_DESIGN mode */}
                                {banner.designType !== 'IMAGE' && (
                                    <div className="z-10 space-y-0.5" style={{ color: banner.textColor || '#ffffff' }}>
                                        <h4 className="font-black text-sm drop-shadow-sm truncate">{banner.title}</h4>
                                        {banner.subtitle && (
                                            <p className="text-[10px] font-medium opacity-90 truncate">{banner.subtitle}</p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Card Content & Mapping Footer */}
                            <div className="p-4 pt-1 space-y-3 flex-1 flex flex-col justify-between">
                                {/* Link Target Badge */}
                                <div className="text-[10px] text-brand-muted flex items-center gap-1.5 flex-wrap">
                                    <span className="font-bold text-brand-text">Target:</span>
                                    {banner.targetType === 'CATEGORY' && banner.targetCategoryId ? (
                                        <span className="px-2 py-0.5 rounded-lg bg-sky-500/10 text-sky-500 border border-sky-500/20 font-bold flex items-center gap-1">
                                            <FolderKanban size={10} /> {banner.targetCategoryId.name}
                                        </span>
                                    ) : banner.targetType === 'PRODUCT' && banner.targetProductId ? (
                                        <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-bold flex items-center gap-1">
                                            <ShoppingBag size={10} /> {banner.targetProductId.name}
                                        </span>
                                    ) : (
                                        <span className="px-2 py-0.5 rounded-lg bg-brand-bg text-brand-muted border border-brand-border">
                                            None (Info Only)
                                        </span>
                                    )}
                                </div>

                                {/* Controls Row */}
                                <div className="flex items-center justify-between pt-2 border-t border-brand-border/40">
                                    {/* Active Status Switch */}
                                    <button
                                        onClick={() => toggleStatusMutation.mutate(banner._id)}
                                        className={`h-7 px-2.5 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                                            banner.isActive
                                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20'
                                                : 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20'
                                        }`}
                                    >
                                        <Power size={11} />
                                        {banner.isActive ? 'Active' : 'Disabled'}
                                    </button>

                                    {/* Edit & Delete Buttons */}
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            onClick={() => openEditModal(banner)}
                                            className="p-1.5 rounded-lg border border-brand-border hover:bg-brand-card text-brand-muted hover:text-brand-text transition-all cursor-pointer"
                                            title="Edit Banner"
                                        >
                                            <Edit size={13} />
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (window.confirm('Delete this hero banner permanently?')) {
                                                    deleteMutation.mutate(banner._id);
                                                }
                                            }}
                                            className="p-1.5 rounded-lg border border-brand-border hover:bg-red-500/10 text-brand-muted hover:text-red-500 transition-all cursor-pointer"
                                            title="Delete Banner"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create / Edit Modal with Live Phone Preview */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
                    
                    <div className="glass-panel w-full max-w-4xl rounded-2xl p-6 relative z-10 space-y-6 max-h-[90vh] overflow-y-auto">
                        
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-brand-border pb-4">
                            <div className="flex items-center gap-2">
                                <Sparkles size={20} className="text-primary" />
                                <h3 className="text-base font-bold text-brand-text">
                                    {editingBanner ? 'Edit Hero Banner' : 'Design New Hero Banner'}
                                </h3>
                            </div>
                            <button onClick={closeModal} className="text-brand-muted hover:text-brand-text p-1 cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        {errorMsg && (
                            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-semibold">
                                {errorMsg}
                            </div>
                        )}

                        {/* Split Form & Live Mockup */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            {/* Left Side: Form Controls (7 cols) */}
                            <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4 text-xs">
                                
                                {/* Design Type Selector */}
                                <div className="space-y-1">
                                    <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Banner Mode</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, designType: 'CUSTOM_DESIGN' }))}
                                            className={`h-9 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                                                formData.designType === 'CUSTOM_DESIGN'
                                                    ? 'bg-primary text-zinc-950 border-primary shadow-sm shadow-primary/20'
                                                    : 'border-brand-border bg-brand-bg/40 text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            <Palette size={14} /> Gradient / Text Card
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, designType: 'IMAGE' }))}
                                            className={`h-9 px-3 rounded-xl border font-bold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                                                formData.designType === 'IMAGE'
                                                    ? 'bg-primary text-zinc-950 border-primary shadow-sm shadow-primary/20'
                                                    : 'border-brand-border bg-brand-bg/40 text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            <ImageIcon size={14} /> Custom Image Graphic
                                        </button>
                                    </div>
                                </div>

                                {/* Banner Title */}
                                <div className="space-y-1">
                                    <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Banner Headline</label>
                                    <input
                                        type="text"
                                        value={formData.title}
                                        onChange={e => setFormData(p => ({ ...p, title: e.target.value }))}
                                        placeholder="e.g. Weekend Organic Harvest"
                                        className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        required
                                    />
                                </div>

                                {/* Subtitle & Badge */}
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                        <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Subtitle Text</label>
                                        <input
                                            type="text"
                                            value={formData.subtitle}
                                            onChange={e => setFormData(p => ({ ...p, subtitle: e.target.value }))}
                                            placeholder="e.g. Get 30% OFF on all fresh farm picks"
                                            className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Offer Badge Tag</label>
                                        <input
                                            type="text"
                                            value={formData.badgeText}
                                            onChange={e => setFormData(p => ({ ...p, badgeText: e.target.value }))}
                                            placeholder="e.g. SPECIAL OFFER"
                                            className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        />
                                    </div>
                                </div>

                                 {/* Conditional Mode Inputs */}
                                {formData.designType === 'IMAGE' ? (
                                    <div className="space-y-3 pt-1 border-t border-brand-border/40">
                                        <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 text-brand-text text-[10px] font-bold flex items-center gap-2">
                                            <Sparkles size={14} className="text-primary flex-shrink-0" />
                                            <div>
                                                <span className="text-primary font-black uppercase">Recommended Size:</span> 1200 × 600 px (2:1 aspect ratio) or 1200 × 675 px (16:9)
                                                <div className="text-[9px] text-brand-muted font-medium mt-0.5">Raw graphic images will display cleanly without any text overlays on the customer app.</div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider block">Banner Image Source</label>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('file')}
                                                    className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold cursor-pointer transition-all ${
                                                        uploadMode === 'file'
                                                            ? 'bg-primary text-zinc-950 font-black'
                                                            : 'bg-brand-bg text-brand-muted hover:text-brand-text border border-brand-border'
                                                    }`}
                                                >
                                                    Upload File
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setUploadMode('url')}
                                                    className={`px-2.5 py-0.5 rounded-md text-[9px] font-bold cursor-pointer transition-all ${
                                                        uploadMode === 'url'
                                                            ? 'bg-primary text-zinc-950 font-black'
                                                            : 'bg-brand-bg text-brand-muted hover:text-brand-text border border-brand-border'
                                                    }`}
                                                >
                                                    Image URL
                                                </button>
                                            </div>
                                        </div>

                                        {uploadMode === 'file' ? (
                                            <div className="space-y-2">
                                                <div 
                                                    className="border-2 border-dashed border-brand-border hover:border-primary/50 rounded-xl p-4 text-center cursor-pointer transition-all bg-brand-bg/40 relative"
                                                    onClick={() => document.getElementById('banner-file-input')?.click()}
                                                >
                                                    <input
                                                        id="banner-file-input"
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={handleFileSelect}
                                                    />
                                                    {uploading ? (
                                                        <div className="flex flex-col items-center py-2 gap-1 text-primary">
                                                            <Loader2 className="animate-spin" size={20} />
                                                            <span className="text-[10px] font-bold">Uploading image to server...</span>
                                                        </div>
                                                    ) : selectedFile ? (
                                                        <div className="flex flex-col items-center py-1 gap-1 text-emerald-500">
                                                            <Check size={22} className="text-emerald-500" />
                                                            <span className="text-xs font-bold truncate max-w-[200px]">{selectedFile.name}</span>
                                                            <span className="text-[9px] text-brand-muted">Loaded locally for preview (will upload on save)</span>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center py-1 gap-1 text-brand-muted hover:text-brand-text">
                                                            <UploadCloud size={22} className="text-primary" />
                                                            <span className="text-xs font-semibold">Click to select banner image file</span>
                                                            <span className="text-[9px]">PNG, JPG, WEBP up to 5MB</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="space-y-1">
                                                <input
                                                    type="text"
                                                    value={formData.imageUrl}
                                                    onChange={e => setFormData(p => ({ ...p, imageUrl: e.target.value }))}
                                                    placeholder="Paste Image URL (https://...)"
                                                    className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                                />
                                            </div>
                                        )}

                                        {/* Sample Preset Images for Quick Testing */}
                                        <div className="space-y-1 pt-1">
                                            <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider block">Or Pick Sample Banner Image</label>
                                            <div className="flex flex-wrap gap-1.5">
                                                {SAMPLE_BANNERS.map((sample) => (
                                                    <button
                                                        key={sample.name}
                                                        type="button"
                                                        onClick={() => setFormData(p => ({ ...p, imageUrl: sample.url }))}
                                                        className="px-2 py-1 rounded-md text-[9px] font-bold bg-brand-bg border border-brand-border hover:border-primary/50 text-brand-muted hover:text-brand-text transition-all cursor-pointer"
                                                    >
                                                        📷 {sample.name}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-2 pt-1 border-t border-brand-border/40">
                                        <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider block">Gradient Presets</label>
                                        <div className="flex flex-wrap gap-2">
                                            {GRADIENT_PRESETS.map((preset) => (
                                                <button
                                                    key={preset.label}
                                                    type="button"
                                                    onClick={() => applyPreset(preset)}
                                                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shadow-sm border border-white/20 hover:scale-105 transition-all cursor-pointer"
                                                    style={{ background: preset.gradient }}
                                                >
                                                    {preset.label}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Custom Gradient Input */}
                                        <div className="space-y-1 pt-1">
                                            <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Custom CSS Gradient string</label>
                                            <input
                                                type="text"
                                                value={formData.gradient}
                                                onChange={e => setFormData(p => ({ ...p, gradient: e.target.value }))}
                                                placeholder="linear-gradient(135deg, #059669 0%, #10b981 100%)"
                                                className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text font-mono text-[10px]"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Target Link Mapping */}
                                <div className="space-y-2 pt-2 border-t border-brand-border/40">
                                    <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider block">Click Target (Where does tapping take the user?)</label>
                                    
                                    <div className="grid grid-cols-3 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, targetType: 'NONE' }))}
                                            className={`h-8 px-2 rounded-lg border text-[10px] font-bold cursor-pointer transition-all ${
                                                formData.targetType === 'NONE'
                                                    ? 'bg-primary text-zinc-950 border-primary'
                                                    : 'border-brand-border text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            None (Info Only)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, targetType: 'CATEGORY' }))}
                                            className={`h-8 px-2 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                                                formData.targetType === 'CATEGORY'
                                                    ? 'bg-sky-500 text-white border-sky-500'
                                                    : 'border-brand-border text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            <FolderKanban size={12} /> Category
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, targetType: 'PRODUCT' }))}
                                            className={`h-8 px-2 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-all ${
                                                formData.targetType === 'PRODUCT'
                                                    ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                                                    : 'border-brand-border text-brand-muted hover:text-brand-text'
                                            }`}
                                        >
                                            <ShoppingBag size={12} /> Product
                                        </button>
                                    </div>

                                    {/* Dropdowns for Target Selector */}
                                    {formData.targetType === 'CATEGORY' && (
                                        <select
                                            value={formData.targetCategoryId}
                                            onChange={e => setFormData(p => ({ ...p, targetCategoryId: e.target.value }))}
                                            className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        >
                                            <option value="">Select Target Category...</option>
                                            {categories.map(c => (
                                                <option key={c._id} value={c._id}>{c.name}</option>
                                            ))}
                                        </select>
                                    )}

                                    {formData.targetType === 'PRODUCT' && (
                                        <select
                                            value={formData.targetProductId}
                                            onChange={e => setFormData(p => ({ ...p, targetProductId: e.target.value }))}
                                            className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        >
                                            <option value="">Select Target Product...</option>
                                            {products.map(p => (
                                                <option key={p._id} value={p._id}>{p.name} (₹{p.price})</option>
                                            ))}
                                        </select>
                                    )}
                                </div>

                                {/* Priority & Active Status */}
                                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-brand-border/40">
                                    <div className="space-y-1">
                                        <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider">Priority Order</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.priority}
                                            onChange={e => setFormData(p => ({ ...p, priority: Number(e.target.value) }))}
                                            className="w-full h-9 px-3 rounded-xl input-field bg-brand-bg text-brand-text"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="font-semibold text-brand-muted uppercase text-[9px] tracking-wider block">Status</label>
                                        <button
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, isActive: !p.isActive }))}
                                            className={`w-full h-9 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                                formData.isActive
                                                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                                    : 'bg-red-500/10 text-red-500 border-red-500/20'
                                            }`}
                                        >
                                            <Power size={13} />
                                            {formData.isActive ? 'Active on App' : 'Disabled'}
                                        </button>
                                    </div>
                                </div>

                                {/* Submit Controls */}
                                <div className="flex justify-end gap-2 pt-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="h-10 px-4 border border-brand-border hover:bg-brand-card rounded-xl text-xs font-semibold text-brand-text cursor-pointer transition-all"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createMutation.isLoading || updateMutation.isLoading}
                                        className="h-10 px-5 bg-primary hover:bg-primary-hover text-zinc-950 font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shadow-primary/20 transition-all"
                                    >
                                        {(createMutation.isLoading || updateMutation.isLoading) && <Loader2 className="animate-spin" size={14} />}
                                        {editingBanner ? 'Save Changes' : 'Create Banner'}
                                    </button>
                                </div>
                            </form>

                            {/* Right Side: Live Mobile Mockup Preview (5 cols) */}
                            <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-brand-bg/60 border border-brand-border rounded-2xl space-y-3">
                                <div className="text-[10px] font-extrabold uppercase tracking-wider text-brand-muted flex items-center gap-1.5">
                                    <Smartphone size={14} className="text-primary" /> Live Mobile App Preview
                                </div>

                                {/* Smartphone Frame */}
                                <div className="w-full max-w-[280px] bg-zinc-950 border-4 border-zinc-800 rounded-[32px] p-3 shadow-2xl space-y-3">
                                    
                                    {/* Phone Header Mockup */}
                                    <div className="flex items-center justify-between text-[9px] text-zinc-400 font-bold px-1 pt-1">
                                        <span>FreshMart Express</span>
                                        <div className="w-12 h-3 bg-zinc-800 rounded-full mx-auto" />
                                        <span>10:00</span>
                                    </div>

                                    {/* Real-time Hero Card Component */}
                                    <div 
                                        className="h-44 p-4 rounded-2xl relative flex flex-col justify-between overflow-hidden shadow-lg border border-white/10"
                                        style={
                                            formData.designType === 'IMAGE' && formData.imageUrl
                                                ? { backgroundImage: `url(${formData.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                                                : { background: formData.gradient || formData.backgroundColor }
                                        }
                                    >
                                        {/* Badge - Only for Gradient/Text Card Mode */}
                                        {formData.designType !== 'IMAGE' && formData.badgeText && (
                                            <span className="self-start px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider bg-black/40 text-white backdrop-blur-md border border-white/10">
                                                {formData.badgeText}
                                            </span>
                                        )}

                                        {/* Main Text - Only for Gradient/Text Card Mode */}
                                        {formData.designType !== 'IMAGE' && (
                                            <div className="z-10 space-y-1" style={{ color: formData.textColor || '#ffffff' }}>
                                                <h4 className="font-black text-base leading-tight drop-shadow-md">
                                                    {formData.title || 'Banner Title'}
                                                </h4>
                                                {formData.subtitle && (
                                                    <p className="text-[10px] font-medium opacity-90 leading-tight drop-shadow-sm">
                                                        {formData.subtitle}
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {/* Bottom Action Hint - Only for Gradient/Text Card Mode */}
                                        {formData.designType !== 'IMAGE' && (
                                            <div className="z-10 flex items-center justify-between pt-1 text-[9px] font-bold" style={{ color: formData.textColor || '#ffffff' }}>
                                                <span className="underline opacity-90">Shop Now</span>
                                                <ExternalLink size={10} />
                                            </div>
                                        )}
                                    </div>

                                    {/* Mockup Category Pills */}
                                    <div className="space-y-1.5 pt-1">
                                        <div className="h-2 w-16 bg-zinc-800 rounded" />
                                        <div className="flex gap-2">
                                            <div className="h-6 w-14 bg-zinc-900 border border-zinc-800 rounded-lg" />
                                            <div className="h-6 w-14 bg-zinc-900 border border-zinc-800 rounded-lg" />
                                            <div className="h-6 w-14 bg-zinc-900 border border-zinc-800 rounded-lg" />
                                        </div>
                                    </div>

                                </div>

                                <p className="text-[9px] text-brand-muted text-center italic">
                                    Changes update live as you type & choose gradients
                                </p>
                            </div>

                        </div>

                    </div>
                </div>
            )}

        </div>
    );
}
