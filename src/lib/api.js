import axios from 'axios';

// Dynamically resolve backend host based on VITE_API_URL env or active window hostname

const getBaseUrl = () => {
    if (import.meta.env.VITE_API_URL) {
        return import.meta.env.VITE_API_URL;
    }
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
        return `http://${window.location.hostname}:3000/api`;
    }
    return 'http://localhost:3000/api';
};
console.log("getBaseUrl ", getBaseUrl());

const api = axios.create({
    baseURL: "http://206.189.142.242/api",
    timeout: 15000,
    headers: {
        'Content-Type': 'application/json'
    }
});


// Interceptor to add JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Interceptor to handle expired token redirects
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            localStorage.clear();
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);

export default api;
