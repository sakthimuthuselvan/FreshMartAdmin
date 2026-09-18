import axios from 'axios';

// Dynamically resolve backend host based on active window hostname (e.g. 192.168.1.11 or localhost)
const apiHost = typeof window !== 'undefined' && window.location && window.location.hostname 
    ? window.location.hostname 
    : '192.168.1.11';

const api = axios.create({
    baseURL: `http://${apiHost}:3000/api`,
    timeout: 10000,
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
