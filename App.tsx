import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Customers from './pages/Customers';
import CMS from './pages/CMS';
import Categories from './pages/Categories';
import Collections from './pages/Collections';
import InteriorDesignEnquiries from './pages/InteriorDesignEnquiries';
import InteriorDesignEnquiryDetail from './pages/InteriorDesignEnquiryDetail';
import { api } from './services/api';

const ProtectedRoute = () => {
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized'>('checking');
  const token = localStorage.getItem('accessToken');

  useEffect(() => {
    if (!token) {
      setAuthState('unauthorized');
      return;
    }

    let cancelled = false;
    api.auth
      .getProfile()
      .then((profile) => {
        if (cancelled) return;
        if (profile.is_staff || profile.is_superuser) {
          setAuthState('authorized');
        } else {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          setAuthState('unauthorized');
        }
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setAuthState('unauthorized');
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (!token || authState === 'unauthorized') {
    return <Navigate to="/login" replace />;
  }

  if (authState === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    );
  }

  return <Outlet />;
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Layout isStaff={true} />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<Products />} />
            <Route path="products/new" element={<ProductDetail />} />
            <Route path="products/:slug" element={<ProductDetail />} />
            <Route path="categories" element={<Categories />} />
            <Route path="collections" element={<Collections />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="interior-design-enquiries" element={<InteriorDesignEnquiries />} />
            <Route path="interior-design-enquiries/:referenceId" element={<InteriorDesignEnquiryDetail />} />
            <Route path="customers" element={<Customers />} />
            <Route path="cms" element={<CMS />} />
          </Route>
        </Route>
      </Routes>
    </HashRouter>
  );
};

export default App;