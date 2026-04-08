import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

// Mock user database with passwords (in production, use backend)
const MOCK_USERS = {
    admin: {
        id: 'admin-001',
        name: 'Dr. Rajesh Kumar',
        email: 'admin@nexus.edu',
        password: 'admin123',
        role: 'admin',
        avatar: null,
        department: 'Student Affairs',
    },
    student: {
        id: 'student-001',
        name: 'Rihan',
        email: 'student@nexus.edu',
        password: 'student123',
        role: 'student',
        avatar: null,
        department: 'Computer Science',
        year: '3rd Year',
        registeredActivities: ['act-001', 'act-003', 'act-007'],
        participationHistory: [
            { activityId: 'act-001', date: '2025-11-15', status: 'attended' },
            { activityId: 'act-003', date: '2025-12-01', status: 'attended' },
            { activityId: 'act-002', date: '2025-10-20', status: 'missed' },
        ],
    },
};

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [registeredUsers, setRegisteredUsers] = useState(MOCK_USERS);

    // Load user from localStorage on mount
    useEffect(() => {
        const savedToken = localStorage.getItem('authToken');
        const savedUser = localStorage.getItem('user');
        const savedUsers = localStorage.getItem('registeredUsers');
        
        if (savedUsers) {
            try {
                setRegisteredUsers(JSON.parse(savedUsers));
            } catch (e) {
                setRegisteredUsers(MOCK_USERS);
            }
        }
        
        if (savedToken && savedUser) {
            try {
                setToken(savedToken);
                setUser(JSON.parse(savedUser));
            } catch (e) {
                localStorage.removeItem('authToken');
                localStorage.removeItem('user');
            }
        }
    }, []);

    const login = async (email, password) => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/users/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            // Check if backend is even responding with JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Server returned non-JSON response:', text);
                if (!response.ok) {
                    throw new Error(`Server error: ${response.status}. ${text.substring(0, 50)}...`);
                }
                throw new Error('Server returned an unexpected response format.');
            }

            const data = await response.json();

            if (!response.ok) {
                console.error('Login failed with data:', data);
                throw new Error(data.message || 'Invalid email or password');
            }

            const userData = { ...data };
            const mockToken = `token_${Date.now()}_${data.id}`;
            
            setToken(mockToken);
            setUser(userData);
            localStorage.setItem('authToken', mockToken);
            localStorage.setItem('user', JSON.stringify(userData));
            
            return userData;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const signup = async (formData) => {
        setLoading(true);
        setError(null);
        try {
            const { name, email, password, confirmPassword, role } = formData;

            // Basic validation
            if (password !== confirmPassword) {
                throw new Error('Passwords do not match');
            }

            const response = await fetch('/api/users/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, role }),
            });

            // Check if backend is even responding with JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                const text = await response.text();
                console.error('Server returned non-JSON response during signup:', text);
                if (!response.ok) {
                    throw new Error(`Server error: ${response.status}. ${text.substring(0, 50)}...`);
                }
                throw new Error('Server returned an unexpected response format.');
            }

            const data = await response.json();

            if (!response.ok) {
                console.error('Signup failed with data:', data);
                throw new Error(data.message || 'Failed to create account');
            }

            // Success: Auto-login
            const mockToken = `token_${Date.now()}_${data.id}`;
            const userData = { ...data };

            setToken(mockToken);
            setUser(userData);
            localStorage.setItem('authToken', mockToken);
            localStorage.setItem('user', JSON.stringify(userData));

            return userData;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const loginAsAdmin = () => setUser(MOCK_USERS.admin);
    const loginAsStudent = () => setUser(MOCK_USERS.student);
    
    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
    };

    const registerForActivity = (activityId) => {
        if (user && user.role === 'student') {
            setUser(prev => ({
                ...prev,
                registeredActivities: prev.registeredActivities.includes(activityId)
                    ? prev.registeredActivities
                    : [...prev.registeredActivities, activityId],
            }));
        }
    };

    const unregisterFromActivity = (activityId) => {
        if (user && user.role === 'student') {
            setUser(prev => ({
                ...prev,
                registeredActivities: prev.registeredActivities.filter(id => id !== activityId),
            }));
        }
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                error,
                login,
                signup,
                loginAsAdmin,
                loginAsStudent,
                logout,
                registerForActivity,
                unregisterFromActivity,
                isAuthenticated: !!user && !!token,
                isAdmin: user?.role === 'admin',
                isStudent: user?.role === 'student',
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
