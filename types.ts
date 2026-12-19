// types.ts

// Auth
export interface AuthResponse {
    access: string;
    refresh: string;
}
  
export interface UserProfile {
    id?: number;
    email: string;
    username: string;
    first_name: string;
    last_name: string;
    is_superuser: boolean;
    is_staff?: boolean;
    phone_number?: string;
    profile_picture?: string;
}

// Reuse UserProfile structure for Customers for now, but explicit type helps clarity
export interface Customer extends UserProfile {
    date_joined?: string;
    is_active?: boolean;
}

// Product & Shop
export interface Category {
    id: number;
    name: string;
    slug: string;
    image?: string;
    description?: string;
}

export interface SubCategory {
    id: number;
    name: string;
    slug: string;
    category: string; // Slug related field in serializer
    image?: string;
}

export interface ProductImage {
    image: string;
    id?: number;
}

export interface Product {
    id: number;
    name: string;
    description?: string;
    slug: string;
    price: number;
    category: string; // Slug
    subcategory?: string; // Slug
    in_stock: boolean;
    stock_quantity: number;
    images: ProductImage[];
    ratings: number;
    created_at: string;
    // Extended fields from Django model
    trending?: boolean;
    topselling?: boolean;
    newin?: boolean;
    customizable?: boolean;
    newarrived?: boolean;
    mostsold?: boolean;
    dimensions?: any; // JSONField in Django
    finishes?: any[]; // JSONField (list) in Django
}

// Orders
export interface OrderItem {
    id: number;
    product: Product; // Assumes backend returns nested product details
    quantity: number;
    price?: number; // Unit price at time of purchase (Optional now)
    total?: number; // Total price (quantity * price), often returned by CartItemSerializer
    finishes?: string; // Optional finishes selected
}

export interface OrderAddress {
    id: number;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
}

export interface CartStructure {
    id?: number;
    items: OrderItem[];
    cart_code?: string;
}

export interface Order {
    id: number;
    order_id?: string; // Generated in save() method
    total_amount: number;
    payment_status: 'pending' | 'completed' | 'cancelled';
    status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    created_at: string;
    razorpay_order_id: string;
    address?: OrderAddress;
    items?: OrderItem[];
    order_items?: OrderItem[]; // Support for 'order_items' field name
    cart_items?: OrderItem[]; // Support for 'cart_items' field name
    cart?: CartStructure; // Support for nested cart object
}

// CMS
export interface HomeBanner {
    id: number;
    image: string;
    uploaded_at?: string;
}

export interface VideoBanner {
    id?: number;
    youtube_url: string;
    uploaded_at?: string;
}

export interface ShopMainBanner {
    id: number;
    title?: string;
    description?: string;
    price_text: string;
    image_left: string;
    image_right: string;
    url?: string;
    created_at?: string;
}

export interface Blog {
    id: number;
    title: string;
    slug?: string;
    content: string;
    image?: string;
    author?: string;
    created_at: string;
    is_active?: boolean;
}

export interface Testimonial {
    id: number;
    title?: string;
    text: string;
    name: string;
    rating?: number;
    image?: string;
    created_at: string;
    is_active?: boolean;
}

export interface HomeCategory {
    id: number;
    title: string;
    subtitle?: string;
    description?: string;
    price?: string; // CharField in backend
    image: string;
    name?: string;
    url?: string;
    created_at?: string;
}

// Collections & Rooms
export interface ShopCollection {
    id: string; // Backend serializer returns custom_id or string(id)
    title: string;
    subtitle?: string;
    description?: string; // Kept for frontend compatibility if needed, though model might not have it explicitly
    price: number;
    trending: boolean; // mapped from is_trending
    image: string;
    custom_id?: string;
}

export interface Room {
    id: number;
    name: string; // Changed from title to name based on model
    description?: string;
    image: string;
    products?: any[];
}

export interface RTShip {
    id: number;
    product: Product; // Backend returns nested serializer
    NewArrival?: boolean;
    MostSold?: boolean;
    title?: string; // Optional helper for frontend display if needed
}

export interface DashboardStats {
    totalRevenue: number;
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
}

// Interior Design Enquiries
export type InteriorDesignEnquiryStatus =
    | 'NEW'
    | 'CONTACTED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'CANCELLED';

export interface InteriorDesignEnquiry {
    reference_id: string;
    name: string;
    phone: string;
    location: string;
    timeline: string;
    message: string;
    status: InteriorDesignEnquiryStatus;
    created_at: string;
    updated_at: string;
}

export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}

export interface InteriorEnquiryQueryParams {
    page?: number;
    page_size?: number;
    search?: string;
    status?: InteriorDesignEnquiryStatus | '';
    date_from?: string;
    date_to?: string;
    ordering?: 'created_at' | '-created_at';
}