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
            // Find user by email
            const foundUser = Object.values(registeredUsers).find(u => u.email === email);
            
            if (!foundUser || foundUser.password !== password) {
                throw new Error('Invalid email or password');
            }

            // Create a mock token
            const mockToken = `token_${Date.now()}_${foundUser.id}`;
            const userData = { ...foundUser };
            delete userData.password; // Remove password from stored user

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

            // Validation
            if (!name || !email || !password || !confirmPassword || !role) {
                throw new Error('All fields are required');
            }

            if (name.length < 2) {
                throw new Error('Name must be at least 2 characters');
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error('Invalid email format');
            }

            if (password.length < 6) {
                throw new Error('Password must be at least 6 characters');
            }

            if (password !== confirmPassword) {
                throw new Error('Passwords do not match');
            }

            // Check if email already exists
            if (Object.values(registeredUsers).some(u => u.email === email)) {
                throw new Error('Email already registered');
            }

            // Create new user with unique ID
            const newUserId = `${role}-${Date.now()}`;
            const newUser = {
                id: newUserId,
                name,
                email,
                password,
                role,
                avatar: null,
                department: role === 'admin' ? 'Administration' : 'Student',
                ...(role === 'student' && {
                    year: '1st Year',
                    registeredActivities: [],
                    participationHistory: [],
                }),
            };

            // Update registered users
            const updatedUsers = { ...registeredUsers, [newUserId]: newUser };
            setRegisteredUsers(updatedUsers);
            localStorage.setItem('registeredUsers', JSON.stringify(updatedUsers));

            // Auto-login after signup
            const mockToken = `token_${Date.now()}_${newUserId}`;
            const userData = { ...newUser };
            delete userData.password;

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
