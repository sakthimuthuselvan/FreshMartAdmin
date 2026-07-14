import React from 'react';
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children, allowedRoles }) {
    const token = localStorage.getItem('token');
    const userString = localStorage.getItem('user');

    if (!token || !userString) {
        return <Navigate to="/" replace />;
    }

    try {
        const user = JSON.parse(userString);
        if (allowedRoles && !allowedRoles.includes(user.role)) {
            if (user.role === 'DELIVERY_PARTNER') {
                return <Navigate to="/partner/dashboard" replace />;
            } else {
                return <Navigate to="/admin/dashboard" replace />;
            }
        }
    } catch (e) {
        localStorage.clear();
        return <Navigate to="/" replace />;
    }

    return children;
}
