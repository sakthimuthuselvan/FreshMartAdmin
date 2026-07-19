import React, { useState, useEffect, useRef } from 'react';
import api from '../lib/api';
import { useTheme } from '../contexts/ThemeContext';
import { Sliders, MapPin, Check, RefreshCw, Layers, Edit, Trash2, ShieldAlert } from 'lucide-react';
import L from 'leaflet';

export default function SettingsPage() {
    const { theme } = useTheme();
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    // State bindings
    const [zoneType, setZoneType] = useState('CIRCLE'); // 'CIRCLE' | 'POLYGON'
    const [deliveryRadius, setDeliveryRadius] = useState(5);
    const [storeLatitude, setStoreLatitude] = useState(13.0406);
    const [storeLongitude, setStoreLongitude] = useState(80.2337);
    const [deliveryPolygon, setDeliveryPolygon] = useState([]);
    const [isStoreOpen, setIsStoreOpen] = useState(true);
    const [isUnderMaintenance, setIsUnderMaintenance] = useState(false);
    const [maintenanceMessage, setMaintenanceMessage] = useState('We are doing some updates. Please try again later.');

    const mapContainerRef = useRef(null);
    const mapInstance = useRef(null);
    const markerRef = useRef(null);
    const circleRef = useRef(null);
    const polygonOverlayRef = useRef(null);
    const clickMarkersGroupRef = useRef(null);

    // Fetch configurations
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await api.get('/settings');
                if (res.data.settings) {
                    const s = res.data.settings;
                    setSettings(s);
                    setZoneType(s.zoneType || 'CIRCLE');
                    setDeliveryRadius(s.deliveryRadius || 5);
                    setStoreLatitude(s.storeLatitude || 13.0406);
                    setStoreLongitude(s.storeLongitude || 80.2337);
                    setDeliveryPolygon(s.deliveryPolygon || []);
                    setIsStoreOpen(s.isStoreOpen !== false);
                    setIsUnderMaintenance(s.isUnderMaintenance === true);
                    setMaintenanceMessage(s.maintenanceMessage || 'We are doing some updates. Please try again later.');
                }
            } catch (err) {
                setError('Failed to load store settings.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    // Setup Leaflet Map Instance
    useEffect(() => {
        if (loading || !mapContainerRef.current) return;

        // Initialize Map
        if (!mapInstance.current) {
            mapInstance.current = L.map(mapContainerRef.current).setView([storeLatitude, storeLongitude], 13);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(mapInstance.current);

            clickMarkersGroupRef.current = L.layerGroup().addTo(mapInstance.current);
        }

        // 1. Manage Center Location Marker
        if (!markerRef.current) {
            // Setup draggable marker for store location
            markerRef.current = L.marker([storeLatitude, storeLongitude], { draggable: true }).addTo(mapInstance.current);
            
            markerRef.current.on('dragend', () => {
                const position = markerRef.current.getLatLng();
                setStoreLatitude(Number(position.lat.toFixed(6)));
                setStoreLongitude(Number(position.lng.toFixed(6)));
            });
        } else {
            markerRef.current.setLatLng([storeLatitude, storeLongitude]);
        }

        // 2. Manage Delivery Bounds Overlay (Circle vs Polygon)
        if (zoneType === 'CIRCLE') {
            // Remove polygon overlay if exists
            if (polygonOverlayRef.current) {
                mapInstance.current.removeLayer(polygonOverlayRef.current);
                polygonOverlayRef.current = null;
            }
            clickMarkersGroupRef.current.clearLayers();

            // Render Circle
            const radiusInMeters = deliveryRadius * 1000;
            if (!circleRef.current) {
                circleRef.current = L.circle([storeLatitude, storeLongitude], {
                    radius: radiusInMeters,
                    color: '#10b981',
                    fillColor: '#10b981',
                    fillOpacity: 0.15,
                    weight: 2
                }).addTo(mapInstance.current);
            } else {
                circleRef.current.setLatLng([storeLatitude, storeLongitude]);
                circleRef.current.setRadius(radiusInMeters);
            }
            mapInstance.current.panTo([storeLatitude, storeLongitude]);
        } else {
            // Remove circle overlay if exists
            if (circleRef.current) {
                mapInstance.current.removeLayer(circleRef.current);
                circleRef.current = null;
            }

            // Render custom Polygon
            if (polygonOverlayRef.current) {
                mapInstance.current.removeLayer(polygonOverlayRef.current);
            }

            if (deliveryPolygon.length >= 3) {
                polygonOverlayRef.current = L.polygon(deliveryPolygon, {
                    color: '#10b981',
                    fillColor: '#10b981',
                    fillOpacity: 0.2,
                    weight: 2
                }).addTo(mapInstance.current);
            }

            // Draw vertex click markers
            clickMarkersGroupRef.current.clearLayers();
            deliveryPolygon.forEach((coord, index) => {
                L.circleMarker(coord, {
                    radius: 6,
                    color: '#ef4444',
                    fillColor: '#ffffff',
                    fillOpacity: 1,
                    weight: 2
                }).bindTooltip(`Node ${index + 1}`).addTo(clickMarkersGroupRef.current);
            });
        }

        // Set up Map click listeners to build polygon nodes
        const onMapClick = (e) => {
            if (zoneType !== 'POLYGON') return;
            const newCoord = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
            setDeliveryPolygon(prev => [...prev, newCoord]);
        };

        mapInstance.current.off('click');
        mapInstance.current.on('click', onMapClick);

        return () => {
            if (mapInstance.current) {
                mapInstance.current.off('click', onMapClick);
            }
        };
    }, [loading, storeLatitude, storeLongitude, zoneType, deliveryRadius, deliveryPolygon]);

    // Save operational states helper (Immediate persistence)
    const saveStateInstant = async (updatedFields) => {
        setError('');
        setSuccessMsg('');
        try {
            const payload = {
                zoneType,
                deliveryRadius: Number(deliveryRadius),
                storeLatitude: Number(storeLatitude),
                storeLongitude: Number(storeLongitude),
                deliveryPolygon,
                isStoreOpen,
                isUnderMaintenance,
                maintenanceMessage,
                ...updatedFields
            };
            const res = await api.put('/settings', payload);
            setSuccessMsg(res.data.message || 'Settings updated successfully.');
            if (res.data.settings) {
                const s = res.data.settings;
                setIsStoreOpen(s.isStoreOpen !== false);
                setIsUnderMaintenance(s.isUnderMaintenance === true);
                setMaintenanceMessage(s.maintenanceMessage || 'We are doing some updates. Please try again later.');
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update store settings.');
        }
    };

    // Toggle Store Status (Instant Save)
    const handleStoreToggle = () => {
        const nextVal = !isStoreOpen;
        setIsStoreOpen(nextVal);
        saveStateInstant({ isStoreOpen: nextVal });
    };

    // Toggle Maintenance Status (Instant Save)
    const handleMaintenanceToggle = () => {
        const nextVal = !isUnderMaintenance;
        setIsUnderMaintenance(nextVal);
        saveStateInstant({ isUnderMaintenance: nextVal });
    };

    // Save custom maintenance message explicitly
    const handleSaveMessage = () => {
        saveStateInstant({ maintenanceMessage });
    };

    // Handle form submit for delivery parameters/map values
    const handleSave = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMsg('');
        setSaving(true);

        if (zoneType === 'POLYGON' && deliveryPolygon.length < 3) {
            setError('Please draw a valid delivery boundary (minimum 3 coordinates).');
            setSaving(false);
            return;
        }

        try {
            const res = await api.put('/settings', {
                zoneType,
                deliveryRadius: Number(deliveryRadius),
                storeLatitude: Number(storeLatitude),
                storeLongitude: Number(storeLongitude),
                deliveryPolygon,
                isStoreOpen,
                isUnderMaintenance,
                maintenanceMessage
            });
            setSuccessMsg(res.data.message || 'Store settings updated successfully.');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update store settings.');
        } finally {
            setSaving(false);
        }
    };

    const clearPolygon = () => {
        setDeliveryPolygon([]);
        if (polygonOverlayRef.current) {
            mapInstance.current.removeLayer(polygonOverlayRef.current);
            polygonOverlayRef.current = null;
        }
        clickMarkersGroupRef.current.clearLayers();
    };

    const undoLastVertex = () => {
        setDeliveryPolygon(prev => prev.slice(0, -1));
    };

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <RefreshCw size={24} className="animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="p-6 max-w-6xl mx-auto space-y-6">
            <div>
                <h1 className="text-xl font-bold tracking-tight">Operation Settings</h1>
                <p className="text-sm text-brand-muted mt-1">Configure store availability and custom delivery boundaries.</p>
            </div>

            {isUnderMaintenance && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 font-semibold rounded-lg text-sm flex items-center gap-2">
                    <ShieldAlert size={18} />
                    ⚠️ Warning: The customer app is currently locked down under maintenance mode.
                </div>
            )}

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

            {/* Store Command Center Operations Grid (Option 2) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Store Availability Dial Card */}
                <div className="glass-card border border-brand-border rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden h-[300px]">
                    <div className={`absolute w-40 h-40 rounded-full blur-[60px] opacity-15 pointer-events-none -z-10 transition-colors duration-500 ${
                        isStoreOpen ? 'bg-emerald-500' : 'bg-red-500'
                    }`} />
                    
                    <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wider mb-6 absolute top-6 left-6">Store Operational Status</h3>
                    
                    <button
                        type="button"
                        onClick={handleStoreToggle}
                        className={`w-36 h-36 rounded-full flex flex-col items-center justify-center border-4 relative transition-all duration-500 cursor-pointer ${
                            isStoreOpen
                                ? 'border-emerald-500 bg-emerald-500/5 shadow-[0_0_30px_rgba(16,185,129,0.25)]'
                                : 'border-red-500 bg-red-500/5 shadow-[0_0_30px_rgba(239,68,68,0.25)]'
                        }`}
                    >
                        <div className={`absolute inset-1 rounded-full border border-dashed opacity-30 ${isStoreOpen ? 'border-emerald-400' : 'border-red-400'}`} />
                        <div className={`w-3 h-3 rounded-full mb-2 animate-pulse ${isStoreOpen ? 'bg-emerald-400 shadow-[0_0_10px_#10b981]' : 'bg-red-400'}`} />
                        <span className="text-[10px] font-extrabold text-brand-muted tracking-widest">STORE</span>
                        <span className={`text-lg font-black ${isStoreOpen ? 'text-emerald-400' : 'text-red-400'}`}>
                            {isStoreOpen ? 'OPEN' : 'CLOSED'}
                        </span>
                    </button>
                    
                    <p className="text-[10px] text-brand-muted font-bold mt-4 text-center">
                        {isStoreOpen ? '🟢 Accepting customer grocery orders' : '🔴 App checkout is disabled'}
                    </p>
                </div>

                {/* Maintenance Warning Mode Card */}
                <div className={`glass-card border rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden h-[300px] transition-all duration-500 ${
                    isUnderMaintenance
                        ? 'border-yellow-500/40 bg-yellow-500/[0.02] shadow-[0_0_30px_rgba(234,179,8,0.15)]'
                        : 'border-brand-border'
                }`}>
                    {/* Industrial warning stripes top border */}
                    <div 
                        className="absolute top-0 inset-x-0 h-1.5 opacity-60" 
                        style={{ backgroundImage: 'repeating-linear-gradient(45deg, #eab308, #eab308 10px, #18181b 10px, #18181b 20px)' }}
                    />
                    
                    <div className="flex justify-between items-start mt-2">
                        <div>
                            <h3 className="text-xs font-bold text-brand-muted uppercase tracking-wider">Maintenance Mode</h3>
                            <p className="text-[10px] text-brand-muted mt-1 leading-relaxed max-w-[200px]">
                                Force customer mobile apps to show a full-screen lockdown screen during updates.
                            </p>
                        </div>
                        
                        {/* Custom Switch Toggle */}
                        <button
                            type="button"
                            onClick={handleMaintenanceToggle}
                            className={`w-14 h-8 rounded-full p-1 transition-all duration-300 cursor-pointer ${
                                isUnderMaintenance ? 'bg-yellow-500' : 'bg-brand-border'
                            }`}
                        >
                            <div className={`w-6 h-6 rounded-full bg-zinc-950 flex items-center justify-center transform transition-transform duration-300 ${
                                isUnderMaintenance ? 'translate-x-6' : 'translate-x-0'
                            }`}>
                                <ShieldAlert size={12} className={isUnderMaintenance ? 'text-yellow-500' : 'text-brand-muted'} />
                            </div>
                        </button>
                    </div>

                    {isUnderMaintenance ? (
                        <div className="space-y-1.5 transition-all duration-500">
                            <div className="flex justify-between items-center">
                                <label className="block text-[10px] font-bold text-yellow-500 uppercase tracking-wider">Lockdown Notice Message</label>
                                <button
                                    type="button"
                                    onClick={handleSaveMessage}
                                    className="px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/30 rounded text-[9px] font-bold text-yellow-400 hover:bg-yellow-500/20 cursor-pointer"
                                >
                                    Update Message
                                </button>
                            </div>
                            <textarea
                                value={maintenanceMessage}
                                onChange={(e) => setMaintenanceMessage(e.target.value)}
                                rows={3}
                                maxLength={100}
                                className="w-full bg-brand-bg/60 border border-yellow-500/30 rounded-lg px-3 py-2 text-xs text-brand-text focus:border-yellow-500 outline-none resize-none shadow-inner"
                                placeholder="Enter custom message to show to customers..."
                            />
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-6 text-brand-muted opacity-45">
                            <ShieldAlert size={36} />
                            <span className="text-[10px] font-bold uppercase tracking-wider mt-2">App is Active & Secure</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Delivery Map & Boundaries Config */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Operations configuration panel */}
                <div className="lg:col-span-1 glass-card border border-brand-border rounded-xl p-5 space-y-6 flex flex-col justify-between">
                    <div>
                        <h2 className="text-base font-bold flex items-center gap-2 mb-4 border-b border-brand-border pb-3">
                            <Sliders size={18} className="text-primary" /> Delivery Area parameters
                        </h2>

                        <div className="space-y-4">
                            {/* Zone Type Selector */}
                            <div>
                                <label className="block text-xs font-semibold text-brand-muted uppercase tracking-wider mb-2">Delivery Boundary Mode</label>
                                <div className="grid grid-cols-2 gap-2 bg-brand-bg/50 p-1 rounded-lg border border-brand-border">
                                    <button
                                        type="button"
                                        onClick={() => setZoneType('CIRCLE')}
                                        className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                            zoneType === 'CIRCLE'
                                                ? 'bg-primary text-zinc-950 shadow-sm'
                                                : 'text-brand-muted hover:text-brand-text'
                                        }`}
                                    >
                                        Radial Circle
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setZoneType('POLYGON')}
                                        className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                                            zoneType === 'POLYGON'
                                                ? 'bg-primary text-zinc-950 shadow-sm'
                                                : 'text-brand-muted hover:text-brand-text'
                                        }`}
                                    >
                                        Custom Polygon
                                    </button>
                                </div>
                            </div>

                            {/* Dynamic inputs based on mode */}
                            {zoneType === 'CIRCLE' ? (
                                <div className="space-y-3">
                                    <div className="flex justify-between text-xs font-semibold">
                                        <span className="text-brand-muted">Delivery Radius:</span>
                                        <span className="text-primary font-bold">{deliveryRadius} KM</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="1"
                                        max="25"
                                        value={deliveryRadius}
                                        onChange={(e) => setDeliveryRadius(Number(e.target.value))}
                                        className="w-full h-1.5 bg-brand-border rounded-lg appearance-none cursor-pointer accent-primary"
                                    />
                                    <div className="flex justify-between text-[10px] text-brand-muted">
                                        <span>1 KM</span>
                                        <span>10 KM</span>
                                        <span>25 KM</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-3 border border-brand-border bg-brand-bg/20 p-3 rounded-lg">
                                    <div className="text-xs font-bold flex items-center gap-1.5">
                                        <Edit size={14} className="text-primary" /> Polygon Drawing
                                    </div>
                                    <p className="text-[10px] text-brand-muted leading-relaxed">
                                        Click inside the map to draw points enclosing your delivery boundary. Minimum of 3 nodes required.
                                    </p>
                                    <div className="flex justify-between text-[10px] text-brand-text font-semibold bg-brand-bg/50 px-2.5 py-1.5 rounded border border-brand-border">
                                        <span>Total Nodes:</span>
                                        <span className="text-primary">{deliveryPolygon.length} Vertices</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={undoLastVertex}
                                            disabled={deliveryPolygon.length === 0}
                                            className="px-3 py-1.5 text-xs border border-brand-border hover:bg-brand-card hover:text-brand-text text-brand-muted rounded font-semibold cursor-pointer disabled:opacity-50"
                                        >
                                            Undo Node
                                        </button>
                                        <button
                                            type="button"
                                            onClick={clearPolygon}
                                            disabled={deliveryPolygon.length === 0}
                                            className="px-3 py-1.5 text-xs bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded font-semibold cursor-pointer disabled:opacity-50"
                                        >
                                            Reset Zone
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Store coordinates preview */}
                            <div className="border-t border-brand-border pt-4 space-y-3.5">
                                <div className="text-xs font-bold text-brand-muted uppercase tracking-wider">Store Center Location</div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-semibold text-brand-muted mb-1">Latitude</label>
                                        <input
                                            type="number"
                                            step="0.0001"
                                            value={storeLatitude}
                                            onChange={(e) => setStoreLatitude(Number(e.target.value))}
                                            className="w-full bg-brand-bg border border-brand-border rounded px-2.5 py-1.5 text-xs text-brand-text focus:border-primary outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-semibold text-brand-muted mb-1">Longitude</label>
                                        <input
                                            type="number"
                                            step="0.0001"
                                            value={storeLongitude}
                                            onChange={(e) => setStoreLongitude(Number(e.target.value))}
                                            className="w-full bg-brand-bg border border-brand-border rounded px-2.5 py-1.5 text-xs text-brand-text focus:border-primary outline-none"
                                        />
                                    </div>
                                </div>
                                <p className="text-[10px] text-brand-muted">
                                    💡 You can drag the store location pin directly on the map to automatically capture coordinates.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full bg-primary hover:bg-primary/95 text-zinc-950 font-bold h-11 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/10 transition-all disabled:opacity-50 mt-4"
                    >
                        {saving ? (
                            <RefreshCw size={16} className="animate-spin" />
                        ) : (
                            <Check size={16} className="stroke-[3]" />
                        )}
                        Save Configuration
                    </button>
                </div>

                {/* Map Display area */}
                <div className="lg:col-span-2 glass-card border border-brand-border rounded-xl p-3 flex flex-col h-[550px]">
                    <div className="flex items-center justify-between mb-3 px-2">
                        <div className="flex items-center gap-1.5 text-sm font-bold">
                            <MapPin size={16} className="text-primary" /> Delivery Area Map Overlay
                        </div>
                        {zoneType === 'POLYGON' && (
                            <div className="text-[10px] text-brand-muted bg-brand-card border border-brand-border px-2 py-1 rounded">
                                Mode: Click to Draw Boundary Line
                            </div>
                        )}
                    </div>
                    <div className="flex-1 w-full bg-brand-bg/50 rounded-lg overflow-hidden border border-brand-border relative">
                        {/* Leaflet Mount node */}
                        <div ref={mapContainerRef} className="w-full h-full z-0" />
                    </div>
                </div>

            </div>
        </div>
    );
}
