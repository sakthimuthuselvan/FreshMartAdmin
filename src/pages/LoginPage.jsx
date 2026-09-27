import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useTheme } from '../contexts/ThemeContext';
import { Mail, Phone, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, ChevronLeft, Sun, Moon } from 'lucide-react';
import { auth } from '../lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, getIdToken } from 'firebase/auth';

export default function LoginPage() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState('identifier'); // identifier, password, otp
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirmationResult, setConfirmationResult] = useState(null);
    const navigate = useNavigate();
    const { theme, toggleTheme } = useTheme();

    const setupRecaptcha = () => {
        if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
                size: 'invisible',
                callback: (response) => {
                    // reCAPTCHA solved
                }
            });
        }
    };

    // Check if user session is already active
    useEffect(() => {
        const token = localStorage.getItem('token');
        const userString = localStorage.getItem('user');
        if (token && userString) {
            try {
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                        type: 'ADMIN_TOKEN_UPDATE',
                        authToken: token
                    }));
                }
                const user = JSON.parse(userString);
                if (user.role === 'DELIVERY_PARTNER') {
                    navigate('/partner/dashboard', { replace: true });
                } else if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
                    navigate('/admin/dashboard', { replace: true });
                }
            } catch (e) {
                localStorage.clear();
            }
        }
    }, [navigate]);


    // Classification checks
    const isEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
    const isPhone = (val) => /^\d{10}$/.test(val.trim());

    const handleContinue = async (e) => {
        e.preventDefault();
        setError('');
        let val = identifier.trim();
        if (!val) {
            setError('Please enter your email or phone number.');
            return;
        }

        if (isEmail(val)) {
            val = val.toLowerCase();
            setIdentifier(val);
            setStep('password');
        } else if (isPhone(val)) {
            setLoading(true);
            try {
                setupRecaptcha();
                const appVerifier = window.recaptchaVerifier;
                const formatPhone = `+91${val}`;
                console.log(`[Firebase Phone Auth] Trying real SMS via Firebase to ${formatPhone}...`);
                const confirmation = await signInWithPhoneNumber(auth, formatPhone, appVerifier);
                setConfirmationResult(confirmation);
                setStep('otp');
            } catch (firebaseErr) {
                console.warn('[Firebase Web Auth] Real SMS failed or not configured. Falling back to Mock OTP:', firebaseErr.message);
                try {
                    const res = await api.post('/partner/send-otp', { phone: val });
                    if (res.data.otp) {
                        console.log(`🔑 [MOCK OTP]: ${res.data.otp}`);
                    }
                    setConfirmationResult(null);
                    setStep('otp');
                } catch (err) {
                    setError(err.response?.data?.error || 'Failed to send OTP. Try again.');
                }
            } finally {
                setLoading(false);
            }
        } else {
            setError('Enter a valid email address or 10-digit phone number.');
        }
    };

    const handleAdminLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await api.post('/admin/login', {
                email: identifier.trim().toLowerCase(),
                password
            });

            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify({
                id: res.data.admin.id,
                name: res.data.admin.name,
                email: res.data.admin.email,
                role: res.data.admin.role
            }));

            if (window.ReactNativeWebView) {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'ADMIN_TOKEN_UPDATE',
                    authToken: res.data.token
                }));
            }

            // Navigate to admin panel
            navigate('/admin/dashboard');

        } catch (err) {
            setError(err.response?.data?.error || 'Invalid credentials. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handlePartnerLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (confirmationResult) {
                console.log(`[Firebase Auth Client] Verifying OTP: ${otp}`);
                const userCredential = await confirmationResult.confirm(otp);
                const idToken = await getIdToken(userCredential.user);

                console.log('[Firebase Auth Client] Exchanging token with backend server...');
                const res = await api.post('/partner/verify-otp', {
                    firebaseToken: idToken
                });

                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify({
                    id: res.data.partner.id,
                    name: res.data.partner.name,
                    phone: res.data.partner.phone,
                    role: 'DELIVERY_PARTNER'
                }));

                navigate('/partner/dashboard');
            } else {
                const res = await api.post('/partner/verify-otp', {
                    phone: identifier.trim(),
                    otp
                });

                localStorage.setItem('token', res.data.token);
                localStorage.setItem('user', JSON.stringify({
                    id: res.data.partner.id,
                    name: res.data.partner.name,
                    phone: res.data.partner.phone,
                    role: 'DELIVERY_PARTNER'
                }));

                navigate('/partner/dashboard');
            }
        } catch (err) {
            console.error('[Firebase Auth Verification Error]:', err);
            setError(err.response?.data?.error || err.message || 'Invalid or expired OTP.');
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        setStep('identifier');
        setPassword('');
        setOtp('');
        setError('');
    };

    return (
        <div className="relative flex items-center justify-center min-h-screen bg-brand-bg p-4 overflow-hidden transition-colors duration-300">
            <div id="recaptcha-container"></div>
            {/* Glowing background shapes */}
            <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-slow"></div>
            <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

            {/* Theme Toggle Button */}
            <button
                onClick={toggleTheme}
                className="absolute top-6 right-6 text-brand-muted hover:text-brand-text flex items-center justify-center p-2.5 rounded-lg bg-brand-card border border-brand-border hover:bg-brand-bg transition-all cursor-pointer shadow-sm"
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="relative w-full max-w-md glass-panel rounded-2xl p-8 transition-all duration-300">

                {/* Back Button */}
                {step !== 'identifier' && (
                    <button
                        onClick={handleBack}
                        className="absolute top-6 left-6 text-brand-muted hover:text-brand-text flex items-center gap-1 text-xs font-medium bg-brand-bg/50 border border-brand-border px-2 py-1 rounded-md transition-colors cursor-pointer"
                    >
                        <ChevronLeft size={14} /> Back
                    </button>
                )}

                {/* Brand / Logo */}
                <div className="flex flex-col items-center mt-4 mb-8">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20 mb-3 text-primary">
                        <ShieldCheck size={26} />
                    </div>
                    <h2 className="text-xl font-bold tracking-tight text-brand-text">FreshMart portal</h2>
                    <p className="text-xs text-brand-muted mt-1">Management & Delivery Partner Access</p>
                </div>

                {/* Form Logic */}
                {step === 'identifier' && (
                    <form onSubmit={handleContinue} className="space-y-5">
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-brand-muted">EMAIL OR PHONE NUMBER</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="admin@store.com or 10-digit mobile"
                                    value={identifier}
                                    onChange={(e) => setIdentifier(e.target.value)}
                                    autoCapitalize="none"
                                    autoCorrect="off"
                                    spellCheck="false"
                                    className="w-full h-11 px-4 pl-10 text-sm rounded-lg input-field text-brand-text placeholder-brand-muted/50"
                                />
                                <div className="absolute left-3.5 top-3.5 text-brand-muted flex items-center justify-center">
                                    {identifier && isPhone(identifier) ? <Phone size={16} /> : <Mail size={16} />}
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !identifier}
                            className="w-full h-11 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all glow-btn cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-sm"
                        >
                            {loading ? 'Requesting...' : 'Continue'} <ArrowRight size={16} />
                        </button>
                    </form>
                )}

                {step === 'password' && (
                    <form onSubmit={handleAdminLogin} className="space-y-5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-brand-muted">EMAIL ADDRESS</label>
                            <div className="text-sm font-semibold text-brand-text bg-brand-bg/40 py-2 px-3 rounded border border-brand-border">{identifier}</div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium text-brand-muted">PASSWORD</label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full h-11 px-4 pl-10 pr-10 text-sm rounded-lg input-field text-brand-text placeholder-brand-muted/50"
                                    autoFocus
                                />
                                <div className="absolute left-3.5 top-3.5 text-brand-muted">
                                    <Lock size={16} />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-3.5 text-brand-muted hover:text-brand-text"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !password}
                            className="w-full h-11 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center justify-center transition-all glow-btn cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-sm"
                        >
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>
                )}

                {step === 'otp' && (
                    <form onSubmit={handlePartnerLogin} className="space-y-5">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-brand-muted">MOBILE NUMBER</label>
                            <div className="text-sm font-semibold text-brand-text bg-brand-bg/40 py-2 px-3 rounded border border-brand-border">+91 {identifier}</div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-xs font-medium text-brand-muted">VERIFICATION CODE (OTP)</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    maxLength="6"
                                    placeholder="000000"
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    className="w-full h-11 px-4 pl-10 text-sm rounded-lg tracking-[0.5em] font-mono text-center input-field text-brand-text placeholder-brand-muted/50"
                                    autoFocus
                                />
                                <div className="absolute left-3.5 top-3.5 text-brand-muted">
                                    <Lock size={16} />
                                </div>
                            </div>
                            <p className="text-[10px] text-brand-muted/70">
                                {confirmationResult
                                    ? 'Enter the real verification code sent to your mobile phone.'
                                    : 'Enter the mock code 123456 to verify.'}
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading || otp.length !== 6}
                            className="w-full h-11 bg-primary hover:bg-primary-hover text-zinc-950 font-semibold rounded-lg flex items-center justify-center transition-all glow-btn cursor-pointer disabled:opacity-50 disabled:pointer-events-none text-sm"
                        >
                            {loading ? 'Verifying...' : 'Verify OTP'}
                        </button>
                    </form>
                )}

                {/* Error Banner */}
                {error && (
                    <div className="mt-6 p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs flex items-center gap-2 animate-bounce-short">
                        <span>{error}</span>
                    </div>
                )}

            </div>
        </div>
    );
}
