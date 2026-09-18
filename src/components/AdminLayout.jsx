import React, { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { 
    LayoutDashboard, 
    FolderKanban, 
    ShoppingBag, 
    ClipboardList, 
    Users2, 
    LogOut, 
    Menu, 
    X, 
    Sun, 
    Moon, 
    ShieldAlert,
    Settings,
    Send,
    Sparkles,
    BarChart3
} from 'lucide-react';

export default function AdminLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();

    // Retrieve user metadata
    const userString = localStorage.getItem('user');
    let user = { name: 'Admin', email: 'admin@store.com', role: 'ADMIN' };
    if (userString) {
        try {
            user = JSON.parse(userString);
        } catch (e) {}
    }

    const navigation = [
        { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        { name: 'Sales & Analytics', path: '/admin/analytics', icon: BarChart3, roles: ['SUPER_ADMIN'] },
        { name: 'Hero Banners', path: '/admin/banners', icon: Sparkles },
        { name: 'Categories', path: '/admin/categories', icon: FolderKanban },
        { name: 'Products', path: '/admin/products', icon: ShoppingBag },
        { name: 'Orders', path: '/admin/orders', icon: ClipboardList },
        { name: 'Delivery Partners', path: '/admin/partners', icon: Users2 },
        { name: 'Staff Management', path: '/admin/management', icon: Users2 },
        { name: 'Settings', path: '/admin/settings', icon: Settings },
        { name: 'Push Campaigns', path: '/admin/broadcast', icon: Send }
    ].filter(item => !item.roles || item.roles.includes(user.role));

    const handleLogout = () => {
        localStorage.clear();
        navigate('/', { replace: true });
    };

    return (
        <div className="min-h-screen bg-brand-bg text-brand-text flex transition-colors duration-300">
            
            {/* Sidebar Desktop */}
            <aside className="hidden md:flex flex-col w-64 glass-panel border-r border-brand-border h-screen sticky top-0 z-20">
                <div className="h-16 flex items-center px-6 gap-2 border-b border-brand-border">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                        <ShieldAlert size={20} />
                    </div>
                    <span className="font-bold tracking-tight text-brand-text">FreshMart Manager</span>
                </div>

                {/* Sidebar Navigation */}
                <nav className="flex-1 px-4 py-6 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.name}
                                to={item.path}
                                className={`flex items-center gap-3 px-4 h-11 text-sm font-medium rounded-lg transition-all ${
                                    isActive 
                                        ? 'bg-primary text-zinc-950 shadow-sm shadow-primary/20' 
                                        : 'text-brand-muted hover:text-brand-text hover:bg-brand-card'
                                }`}
                            >
                                <Icon size={18} />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Sidebar Footer */}
                <div className="p-4 border-t border-brand-border space-y-3">
                    <div className="px-3 py-2 bg-brand-bg/40 rounded-lg border border-brand-border">
                        <div className="text-xs font-semibold text-brand-text truncate">{user.name}</div>
                        <div className="text-[10px] text-brand-muted truncate">{user.email}</div>
                        <div className="inline-block text-[9px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded mt-1">{user.role}</div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full h-10 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold text-red-500 hover:text-red-400 hover:bg-red-500/5 transition-all cursor-pointer border border-transparent hover:border-red-500/10"
                    >
                        <LogOut size={14} /> Logout
                    </button>
                </div>
            </aside>

            {/* Sidebar Mobile Overlay */}
            {sidebarOpen && (
                <div 
                    onClick={() => setSidebarOpen(false)}
                    className="md:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm transition-opacity duration-300"
                />
            )}

            {/* Sidebar Mobile Drawer */}
            <aside 
                className={`md:hidden fixed inset-y-0 left-0 w-64 glass-panel border-r border-brand-border h-full z-40 transform transition-transform duration-300 flex flex-col ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                <div className="h-16 flex items-center justify-between px-6 border-b border-brand-border">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                            <ShieldAlert size={20} />
                        </div>
                        <span className="font-bold tracking-tight text-brand-text">FreshMart</span>
                    </div>
                    <button 
                        onClick={() => setSidebarOpen(false)}
                        className="text-brand-muted hover:text-brand-text cursor-pointer p-1"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="flex-1 px-4 py-6 space-y-1">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.name}
                                to={item.path}
                                onClick={() => setSidebarOpen(false)}
                                className={`flex items-center gap-3 px-4 h-11 text-sm font-medium rounded-lg transition-all ${
                                    isActive 
                                        ? 'bg-primary text-zinc-950 shadow-sm shadow-primary/20' 
                                        : 'text-brand-muted hover:text-brand-text hover:bg-brand-card'
                                }`}
                            >
                                <Icon size={18} />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-brand-border space-y-3">
                    <div className="px-3 py-2 bg-brand-bg/40 rounded-lg border border-brand-border">
                        <div className="text-xs font-semibold text-brand-text truncate">{user.name}</div>
                        <div className="text-[10px] text-brand-muted truncate">{user.email}</div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="w-full h-10 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold text-red-500 hover:bg-red-500/5 transition-all cursor-pointer"
                    >
                        <LogOut size={14} /> Logout
                    </button>
                </div>
            </aside>

            {/* Main Area */}
            <div className="flex-1 flex flex-col min-w-0 min-h-screen">
                
                {/* Header */}
                <header className="h-16 flex items-center justify-between px-6 border-b border-brand-border sticky top-0 bg-brand-bg/85 backdrop-blur-md z-10">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setSidebarOpen(true)}
                            className="md:hidden text-brand-muted hover:text-brand-text cursor-pointer p-1.5 bg-brand-card border border-brand-border rounded-lg"
                        >
                            <Menu size={18} />
                        </button>
                        <h1 className="text-base font-semibold text-brand-text capitalize">
                            {location.pathname.split('/').pop()?.replace('-', ' ')}
                        </h1>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Theme Toggler */}
                        <button
                            onClick={toggleTheme}
                            className="text-brand-muted hover:text-brand-text p-2 rounded-lg bg-brand-card border border-brand-border hover:bg-brand-bg transition-all cursor-pointer shadow-sm"
                            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                        >
                            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                        </button>
                    </div>
                </header>

                {/* Dashboard Page Render Outlet */}
                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>

            </div>
        </div>
    );
}
