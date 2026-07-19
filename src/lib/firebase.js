import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyDFKezewpcYS70VDS5VK4fKIjMiJZJnb3E",
    authDomain: "freshmart-3c4a7.firebaseapp.com",
    projectId: "freshmart-3c4a7",
    storageBucket: "freshmart-3c4a7.firebasestorage.app",
    messagingSenderId: "732067878436",
    appId: "1:732067878436:web:fc6f53d17f60ed35b4eab1"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export default app;
