import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Order, OrderItem } from '../types';
import { 
    ArrowLeft, 
    Calendar, 
    MapPin, 
    CreditCard, 
    Package, 
    Truck, 
    CheckCircle, 
    Clock, 
    XCircle,
    Printer,
    Mail,
    Loader2,
    ShoppingBag,
    Phone,
    User,
    ChevronDown,
    Tag
} from 'lucide-react';

const OrderDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [statusUpdating, setStatusUpdating] = useState(false);

    useEffect(() => {
        const fetchOrder = async () => {
            if (!id) return;
            try {
                // Ensure ID is parsed as number if API expects number, though string usually works in URL
                const data = await api.orders.getDetail(parseInt(id));
                console.log(data,"order");
                
                setOrder(data);
            } catch (err: any) {
                console.error("Failed to load order:", err);
                setError(err.message || 'Failed to load order details');
            } finally {
                setLoading(false);
            }
        };
        fetchOrder();
    }, [id]);

    const handleStatusChange = async (newStatus: string) => {
        if (!order) return;
        setStatusUpdating(true);
        try {
            const updatedOrder = await api.orders.updateStatus(order.id, newStatus);
            setOrder(updatedOrder);
        } catch (err: any) {
            alert(err.message || 'Failed to update status');
        } finally {
            setStatusUpdating(false);
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status.toLowerCase()) {
            case 'delivered': return <CheckCircle className="text-green-600" size={16} />;
            case 'shipped': return <Truck className="text-purple-600" size={16} />;
            case 'processing': return <Package className="text-blue-600" size={16} />;
            case 'cancelled': return <XCircle className="text-red-600" size={16} />;
            default: return <Clock className="text-yellow-600" size={16} />;
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'delivered': return 'bg-green-100 text-green-700 border-green-200';
            case 'shipped': return 'bg-purple-100 text-purple-700 border-purple-200';
            case 'processing': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-yellow-100 text-yellow-700 border-yellow-200';
        }
    };

    // Helper to get product details safely (handles if product is just ID or object)
    const getProductName = (item: OrderItem) => {
        if (!item.product) return `Item #${item.id}`;
        if (typeof item.product === 'object' && item.product.name) return item.product.name;
        // If product is just an ID or object without name
        return `Product #${typeof item.product === 'object' ? item.product.id : item.product}`;
    };

    const getProductImage = (item: OrderItem) => {
    if (
        item.product &&
        typeof item.product === 'object' &&
        item.product.images &&
        item.product.images.length > 0
    ) {
        const img = item.product.images[0].image;
        return img.startsWith('http')
            ? img
            : `${import.meta.env.VITE_API_BASE_URL}${img}`;
    }
    return null;
};


    const getProductPrice = (item: OrderItem) => {
        // Prefer item.price (snapshot), fallback to product.price (current)
        if (item.price !== undefined) return item.price;
        if (item.product && typeof item.product === 'object') return item.product.price;
        return 0;
    };

    const getItemTotal = (item: OrderItem) => {
        if (item.total !== undefined) return item.total;
        return getProductPrice(item) * item.quantity;
    };

    // Determine items array: check 'items', 'order_items', 'cart_items', and nested 'cart.items'
    const orderItems = order ? (
        order.items || 
        order.order_items || 
        order.cart_items || 
        (order.cart ? order.cart.items : []) || 
        []
    ) : [];

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[50vh]">
                <Loader2 className="animate-spin text-indigo-600" size={48} />
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-100 mb-4">
                    <XCircle className="text-red-600" size={32} />
                </div>
                <h3 className="text-xl font-semibold text-gray-800">Order not found</h3>
                <p className="text-gray-500 mt-2">{error || "The requested order could not be retrieved."}</p>
                <button 
                    onClick={() => navigate('/orders')}
                    className="mt-6 text-indigo-600 hover:text-indigo-800 font-medium flex items-center justify-center gap-2"
                >
                    <ArrowLeft size={16} /> Back to Orders
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate('/orders')}
                        className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-gray-800">
                                Order #{order.order_id || order.id}
                            </h1>
                            <div className="relative">
                                <select 
                                    disabled={statusUpdating}
                                    value={order.status}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    className={`appearance-none pl-3 pr-8 py-1 rounded-full text-xs font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-indigo-500 uppercase ${getStatusColor(order.status)}`}
                                >
                                    <option value="pending">Pending</option>
                                    <option value="processing">Processing</option>
                                    <option value="shipped">Shipped</option>
                                    <option value="delivered">Delivered</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-70">
                                   {statusUpdating ? (
                                       <Loader2 size={12} className="animate-spin" />
                                   ) : (
                                       <ChevronDown size={14} />
                                   )}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                                <Calendar size={14} />
                                {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}
                            </span>
                            <span className="hidden sm:inline">|</span>
                            <span className="flex items-center gap-1">
                                <CreditCard size={14} />
                                Payment: {order.payment_status.toUpperCase()}
                            </span>
                        </div>
                    </div>
                </div>
                {/* <div className="flex gap-2">
                     <button className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors bg-white shadow-sm">
                        <Printer size={18} />
                        <span className="hidden sm:inline">Print Invoice</span>
                     </button>
                     <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">
                        <Mail size={18} />
                        <span className="hidden sm:inline">Email Customer</span>
                     </button>
                </div> */}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Items */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Order Items */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                                <ShoppingBag size={18} className="text-gray-500" />
                                Order Items
                            </h3>
                            <span className="text-sm text-gray-500">{orderItems.length} items</span>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {orderItems.map((item) => {
                                const imgSrc = getProductImage(item);
                                const prodName = getProductName(item);
                                const isProductLinkable = typeof item.product === 'object' && item.product.slug;
                                const unitPrice = getProductPrice(item);
                                const total = getItemTotal(item);
                                const category = typeof item.product === 'object' ? item.product?.category : null;
                                const subcategory = typeof item.product === 'object' ? item.product?.subcategory : null;

                                return (
                                    <div key={item.id} className="p-6 flex flex-col sm:flex-row gap-6">
                                        <div className="h-24 w-24 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden border border-gray-200">
                                            {imgSrc ? (
                                                <img 
                                                    src={imgSrc} 
                                                    alt={prodName} 
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                                    <ShoppingBag size={24} />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-2">
                                                <div>
                                                    <h4 
                                                        className={`font-semibold text-gray-900 text-lg ${isProductLinkable ? 'hover:text-indigo-600 cursor-pointer' : ''}`} 
                                                        onClick={() => isProductLinkable && navigate(`/products/${item.product.slug}`)}
                                                    >
                                                        {prodName}
                                                    </h4>
                                                    {(category || subcategory) && (
                                                        <div className="flex flex-wrap items-center gap-2 mt-2 mb-2">
                                                            {typeof category === 'string' && (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full shadow-sm text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                                                                    <Tag size={12} className="mr-1" />
                                                                    {category.replace(/-/g, ' ')}
                                                                </span>
                                                            )}
                                                            {typeof subcategory === 'string' && (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full shadow-sm text-xs font-medium bg-purple-50 text-purple-700 border border-purple-200 capitalize">
                                                                    {subcategory.replace(/-/g, ' ')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                    <div className="text-sm text-gray-500 mt-1 space-y-1">
                                                        <p>ID: {typeof item.product === 'object' ? item.product.id : item.product || 'N/A'}</p>
                                                        {item.finishes && (
                                                            <p className="flex items-center gap-1">
                                                                <span className="font-medium">Finishes:</span> {item.finishes}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-medium text-gray-900">₹{unitPrice.toLocaleString()}</p>
                                                    <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                                                </div>
                                            </div>
                                            <div className="mt-4 flex justify-between items-center pt-4 border-t border-gray-50">
                                                <span className="text-sm text-gray-500">Subtotal</span>
                                                <span className="font-semibold text-gray-900">₹{total.toLocaleString()}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            {orderItems.length === 0 && (
                                <div className="p-8 text-center text-gray-500">
                                    No items found in this order.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Payment Info (Simple View) */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <CreditCard size={18} className="text-gray-500" />
                            Payment Details
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="space-y-1">
                                <p className="text-gray-500">Payment Status</p>
                                <p className={`font-medium ${order.payment_status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>
                                    {order.payment_status.toUpperCase()}
                                </p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-gray-500">Razorpay ID</p>
                                <p className="font-mono text-gray-700">{order.razorpay_order_id || 'N/A'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column - Customer & Summary */}
                <div className="space-y-6">
                    {/* Customer Info */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <User size={18} className="text-gray-500" />
                            Customer
                        </h3>
                        {order.address ? (
                            <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 font-bold">
                                        {order.address.first_name[0]}{order.address.last_name[0]}
                                    </div>
                                    <div>
                                        <p className="font-medium text-gray-900">{order.address.first_name} {order.address.last_name}</p>
                                        <p className="text-xs text-gray-500">Customer</p>
                                    </div>
                                </div>
                                <div className="border-t border-gray-100 pt-4 space-y-3">
                                    <div className="flex items-start gap-3 text-sm">
                                        <Mail size={16} className="text-gray-400 mt-0.5" />
                                        <a href={`mailto:${order.address.email}`} className="text-indigo-600 hover:underline break-all">
                                            {order.address.email}
                                        </a>
                                    </div>
                                    <div className="flex items-start gap-3 text-sm">
                                        <Phone size={16} className="text-gray-400 mt-0.5" />
                                        <span className="text-gray-600">{order.address.phone}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-gray-500 text-sm">No customer details available.</p>
                        )}
                    </div>

                    {/* Shipping Address */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                         <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                            <MapPin size={18} className="text-gray-500" />
                            Shipping Address
                        </h3>
                        {order.address ? (
                            <div className="text-sm text-gray-600 space-y-1 leading-relaxed">
                                <p className="font-medium text-gray-900">{order.address.address_line1}</p>
                                <p>{order.address.city}, {order.address.state}</p>
                                <p>{order.address.country} - {order.address.postal_code}</p>
                            </div>
                        ) : (
                            <p className="text-gray-500 text-sm italic">No shipping address provided.</p>
                        )}
                    </div>

                    {/* Order Summary */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                        <h3 className="font-semibold text-gray-800 mb-4">Order Summary</h3>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between text-gray-600">
                                <span>Subtotal</span>
                                <span>₹{order.total_amount.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between text-gray-600">
                                <span>Shipping</span>
                                <span className="text-green-600 font-medium">500</span>
                            </div>
                            
                            <div className="pt-3 border-t border-gray-100 flex justify-between font-bold text-lg text-gray-900">
                                <span>Total</span>
                                <span>₹{order.total_amount.toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OrderDetail;