import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
    const { isAuthenticated, isAdmin, isStudent } = useAuth();

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Check role-based access if requiredRole is specified
    if (requiredRole === 'admin' && !isAdmin) {
        return <Navigate to="/" replace />;
    }

    if (requiredRole === 'student' && !isStudent) {
        return <Navigate to="/" replace />;
    }

    return children;
}
