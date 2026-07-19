import React, { useState } from 'react';
import api from '../lib/api';
import { useTheme } from '../contexts/ThemeContext';
import { Send, Bell, RefreshCw, Users, Sparkles, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';

export default function BroadcastPage() {
    const { theme } = useTheme();
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [targetRole, setTargetRole] = useState('ALL'); // 'ALL' | 'CUSTOMER' | 'DELIVERY_PARTNER'
    
    // Smart layout states
    const [isFullImage, setIsFullImage] = useState(false);
    const [targetCategory, setTargetCategory] = useState('');
    
    // Image attachment states
    const [imageSourceMode, setImageSourceMode] = useState('URL'); // 'URL' | 'UPLOAD'
    const [imageUrl, setImageUrl] = useState('');
    const [imageFile, setImageFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            setFilePreview(URL.createObjectURL(file));
        }
    };

    const handleSendBroadcast = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        
        // Title and Body are only optional if we are sending a full-bleed banner card
        if (!isFullImage && (!title.trim() || !body.trim())) {
            setError('Please enter both Title and Message content.');
            return;
        }

        setLoading(true);
        try {
            let finalImageUrl = '';

            // Step 1: If there is a local file, upload it first to get the URL
            if (imageSourceMode === 'UPLOAD' && imageFile) {
                const uploadFormData = new FormData();
                uploadFormData.append('image', imageFile);
                
                const uploadRes = await api.post('/admin/products/upload', uploadFormData, {
                    headers: {
                        'Content-Type': 'multipart/form-data'
                    }
                });
                
                if (uploadRes.data?.url) {
                    finalImageUrl = uploadRes.data.url;
                } else {
                    throw new Error('Image upload failed to return a valid URL.');
                }
            } else if (imageSourceMode === 'URL' && imageUrl.trim()) {
                finalImageUrl = imageUrl.trim();
            }

            // Step 2: Send broadcast message as a clean JSON payload
            const payload = {
                title: isFullImage && !title.trim() ? 'FreshMart Deal' : title.trim(),
                body: isFullImage && !body.trim() ? 'Tap to see the latest exclusive offer!' : body.trim(),
                targetRole,
                isFullImage: String(isFullImage),
                targetCategory,
                ...(finalImageUrl && { imageUrl: finalImageUrl })
            };

            const res = await api.post('/admin/send-broadcast', payload);

            setSuccessMsg(res.data.message || 'Campaign broadcast successfully triggered.');
            
            // Clear inputs
            setTitle('');
            setBody('');
            setImageUrl('');
            setImageFile(null);
            setFilePreview(null);
            setIsFullImage(false);
            setTargetCategory('');
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Failed to send broadcast.');
        } finally {
            setLoading(false);
        }
    };

    // Calculate active preview image
    const activePreviewImage = imageSourceMode === 'UPLOAD' ? filePreview : imageUrl.trim();

    return (
        <div className="p-6 max-w-5xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold tracking-tight">Notification Center</h1>
                <p className="text-sm text-brand-muted mt-1">Send real-time system alerts and promotions directly to mobile apps.</p>
            </div>

            {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm">
                    {error}
                </div>
            )}
            {successMsg && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg text-sm">
                    {successMsg}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                
                {/* Broadcast inputs */}
                <form onSubmit={handleSendBroadcast} className="md:col-span-3 glass-card border border-brand-border rounded-xl p-5 space-y-5">
                    <h2 className="text-base font-bold flex items-center gap-2 mb-2 border-b border-brand-border pb-3">
                        <Sparkles size={18} className="text-primary" /> Create Campaign
                    </h2>

                    {/* Target Audience selection */}
                    <div>
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">Target Audience</label>
                        <div className="grid grid-cols-3 gap-2 bg-brand-bg/50 p-1 rounded-lg border border-brand-border">
                            {[
                                { id: 'ALL', label: 'All Users' },
                                { id: 'CUSTOMER', label: 'Customers Only' },
                                { id: 'DELIVERY_PARTNER', label: 'Partners Only' }
                            ].map((role) => (
                                <button
                                    key={role.id}
                                    type="button"
                                    onClick={() => setTargetRole(role.id)}
                                    className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                        targetRole === role.id
                                            ? 'bg-primary text-zinc-950 shadow-sm'
                                            : 'text-brand-muted hover:text-brand-text'
                                    }`}
                                >
                                    {role.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Notification Title */}
                    <div>
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Notification Title</label>
                        <input
                            type="text"
                            placeholder="e.g. Fresh Mangoes are back in season! 🥭"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={50}
                            className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-2.5 text-sm text-brand-text focus:border-primary outline-none"
                            required={!isFullImage}
                        />
                    </div>

                    {/* Notification Message */}
                    <div>
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Description / Body Text</label>
                        <textarea
                            placeholder="e.g. Order sweet organic Alphonso mangoes at 20% discount today only. Deliveries in 15 mins!"
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={3}
                            maxLength={150}
                            className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-2.5 text-sm text-brand-text focus:border-primary outline-none resize-none"
                            required={!isFullImage}
                        />
                        <div className="text-right text-[10px] text-brand-muted mt-1">
                            {body.length} / 150 characters
                        </div>
                    </div>

                    {/* Rich Image Attachment Option */}
                    <div className="border-t border-brand-border pt-4">
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">Campaign Image (Optional)</label>
                        
                        <div className="grid grid-cols-2 gap-2 bg-brand-bg/50 p-1 rounded-lg border border-brand-border mb-3 max-w-xs">
                            <button
                                type="button"
                                onClick={() => setImageSourceMode('URL')}
                                className={`py-1 flex items-center justify-center gap-1.5 text-xs font-semibold rounded transition-all cursor-pointer ${
                                    imageSourceMode === 'URL'
                                        ? 'bg-brand-card border border-brand-border text-brand-text shadow-sm'
                                        : 'text-brand-muted hover:text-brand-text'
                                }`}
                            >
                                <LinkIcon size={12} /> Image URL
                            </button>
                            <button
                                type="button"
                                onClick={() => setImageSourceMode('UPLOAD')}
                                className={`py-1 flex items-center justify-center gap-1.5 text-xs font-semibold rounded transition-all cursor-pointer ${
                                    imageSourceMode === 'UPLOAD'
                                        ? 'bg-brand-card border border-brand-border text-brand-text shadow-sm'
                                        : 'text-brand-muted hover:text-brand-text'
                                }`}
                            >
                                <ImageIcon size={12} /> Upload File
                            </button>
                        </div>

                        {imageSourceMode === 'URL' ? (
                            <input
                                type="url"
                                placeholder="Paste banner image URL (e.g. https://images.unsplash.com/...)"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                                className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-2.5 text-xs text-brand-text focus:border-primary outline-none"
                            />
                        ) : (
                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 px-4 py-2 bg-brand-card border border-brand-border rounded-lg text-xs font-semibold text-brand-text hover:bg-brand-bg cursor-pointer transition-all">
                                    <ImageIcon size={14} className="text-primary" />
                                    Choose Banner Image
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                </label>
                                {imageFile && (
                                    <span className="text-[10px] text-brand-muted font-bold truncate max-w-[150px]">
                                        {imageFile.name}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Layout Configuration Settings */}
                    <div className="border-t border-brand-border pt-4 space-y-4">
                        <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider">Mobile Layout Customization</label>

                        {/* Full-bleed Checkbox Toggle */}
                        <div className="flex items-center justify-between bg-brand-card border border-brand-border p-3 rounded-lg">
                            <div className="pr-4">
                                <span className="text-xs font-bold text-brand-text block">Full-Bleed Graphic Mode</span>
                                <span className="text-[10px] text-brand-muted mt-0.5 block leading-relaxed">
                                    Renders your campaign image across the entire banner (hides title and text overlays). Perfect for designed promo flyers!
                                </span>
                            </div>
                            <input
                                type="checkbox"
                                checked={isFullImage}
                                onChange={(e) => setIsFullImage(e.target.checked)}
                                className="w-4 h-4 accent-primary rounded cursor-pointer shrink-0"
                            />
                        </div>

                        {/* Category Link Dropdown */}
                        <div>
                            <label className="block text-[11px] font-semibold text-brand-muted uppercase tracking-wider mb-1.5">Action Redirect (On Click)</label>
                            <select
                                value={targetCategory}
                                onChange={(e) => setTargetCategory(e.target.value)}
                                className="w-full bg-brand-bg border border-brand-border rounded-lg px-4 py-2.5 text-xs text-brand-text focus:border-primary outline-none cursor-pointer"
                            >
                                <option value="">No Redirect (Just Open App Home)</option>
                                <option value="Veggies">Redirect to Vegetables Category</option>
                                <option value="Fruits">Redirect to Fruits Category</option>
                                <option value="Bakery">Redirect to Bakery Category</option>
                                <option value="Dairy & Eggs">Redirect to Dairy & Eggs Category</option>
                                <option value="Snacks">Redirect to Snacks Category</option>
                                <option value="Beverages">Redirect to Beverages Category</option>
                                <option value="Rice & Grains">Redirect to Grains Category</option>
                                <option value="Household">Redirect to Household Category</option>
                            </select>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-primary hover:bg-primary/95 text-zinc-950 font-bold h-11 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10 transition-all disabled:opacity-50"
                    >
                        {loading ? (
                            <RefreshCw size={16} className="animate-spin" />
                        ) : (
                            <Send size={16} />
                        )}
                        Broadcast Push Message
                    </button>
                </form>

                {/* Device Notification Live Preview mockup */}
                <div className="md:col-span-2 flex flex-col justify-center items-center">
                    <div className="w-full max-w-[280px] aspect-[9/18] bg-zinc-950 rounded-[36px] p-3 border-4 border-zinc-800 shadow-2xl relative flex flex-col items-center overflow-hidden">
                        
                        {/* Speaker & camera notch */}
                        <div className="w-24 h-4 bg-zinc-800 rounded-b-2xl absolute top-0 z-30" />

                        {/* Wallpaper lockscreen bg */}
                        <div className="absolute inset-0 bg-gradient-to-tr from-brand-bg via-zinc-900 to-indigo-950/40 z-0" />

                        {/* Lock screen top stats */}
                        <div className="w-full flex justify-between px-4 mt-3 text-[9px] text-zinc-400 font-bold z-10">
                            <span>10:42 AM</span>
                            <div className="flex gap-1 items-center">
                                <Users size={8} />
                                <span>5G</span>
                            </div>
                        </div>

                        {/* Mock lock screen clock */}
                        <div className="text-center mt-6 text-zinc-100 z-10">
                            <h3 className="text-3xl font-light tracking-tight">10:42</h3>
                            <p className="text-[8px] font-semibold text-zinc-400 tracking-wide uppercase mt-1">Saturday, July 18</p>
                        </div>

                        {/* Notification Push Bubble Card */}
                        <div className="w-full px-2 mt-12 z-10">
                            <div className="w-full bg-zinc-900/90 border border-zinc-800/80 rounded-2xl p-3 shadow-lg backdrop-blur-md transition-all duration-300">
                                
                                {/* Header */}
                                <div className="flex justify-between items-center mb-1.5">
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-3.5 h-3.5 bg-primary/20 rounded flex items-center justify-center text-primary">
                                            <Bell size={8} />
                                        </div>
                                        <span className="text-[8px] font-bold text-zinc-300">FreshMart</span>
                                    </div>
                                    <span className="text-[7px] text-zinc-500 font-medium">now</span>
                                </div>

                                {/* Content */}
                                <div className="space-y-1">
                                    <h4 className="text-[10px] font-bold text-zinc-100 truncate">
                                        {title.trim() || 'Notification Title'}
                                    </h4>
                                    <p className="text-[8px] text-zinc-400 font-medium leading-relaxed break-words">
                                        {body.trim() || 'Your campaign or announcement description will appear here inside the app notification.'}
                                    </p>
                                    
                                    {/* Real-time Rich Image Preview overlay */}
                                    {activePreviewImage && (
                                        <div className="w-full h-24 rounded-lg overflow-hidden border border-zinc-800 mt-2">
                                            <img
                                                src={activePreviewImage}
                                                alt="Notification banner preview"
                                                className="w-full h-full object-cover"
                                                onError={(e) => { e.target.style.display = 'none'; }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Swipe bottom bar */}
                        <div className="w-20 h-1 bg-zinc-700/80 rounded-full absolute bottom-2 z-20" />
                    </div>
                    <span className="text-[10px] text-brand-muted mt-3 font-semibold uppercase tracking-wider">Mobile Push Preview</span>
                </div>

            </div>
        </div>
    );
}
