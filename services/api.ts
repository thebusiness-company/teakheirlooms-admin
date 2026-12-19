import { AuthResponse, Product, Order, UserProfile, Category, SubCategory, Customer, HomeBanner, ShopMainBanner, VideoBanner, Blog, Testimonial, ShopCollection, Room, RTShip, HomeCategory, InteriorDesignEnquiry, InteriorDesignEnquiryStatus, PaginatedResponse, InteriorEnquiryQueryParams } from '../types';

// Updated to point to the correct backend API path
// services/api.ts
export const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const API_BASE_URL = `${API_URL}/api`;


const getHeaders = (requiresAuth = true) => {
  const headers: Record<string, string> = {
    // Remove Content-Type here so it can be overridden (e.g. for FormData which needs browser boundary)
    // We will add it by default in fetchAPI if not present
  };
  
  if (requiresAuth) {
    const token = localStorage.getItem('accessToken');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
};

// Generic fetch wrapper
async function fetchAPI<T>(endpoint: string, options: RequestInit = {}, retryCount = 0): Promise<T> {
  // Ensure we don't have double slashes
  const cleanBase = API_BASE_URL.replace(/\/$/, '');
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${cleanBase}${cleanEndpoint}`;

  // Determine if this is a public endpoint (login/refresh) to avoid circular logic or unnecessary headers
  const isPublicEndpoint = cleanEndpoint === '/token/' || cleanEndpoint === '/token/refresh/';
  
  // Construct headers
  const defaultHeaders = getHeaders(!isPublicEndpoint);
  // Merge default headers with options.headers. 
  // If options.body is NOT FormData, default to application/json
  const isFormData = options.body instanceof FormData;
  const contentHeaders = isFormData ? {} : { 'Content-Type': 'application/json' };
  
  const headers = { 
      ...contentHeaders, 
      ...defaultHeaders, 
      ...options.headers as Record<string, string> 
  };

  // If using FormData, let the browser set Content-Type (to handle boundary)
  if (isFormData && headers['Content-Type']) {
      delete headers['Content-Type'];
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  // Handle 401 Unauthorized (Token expired)
  // Skip retry for public endpoints like login (where 401 means bad credentials)
  if (response.status === 401 && !isPublicEndpoint && retryCount < 1) {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
        try {
            // Attempt refresh
            // We use fetch directly here to avoid infinite recursion of fetchAPI
            const refreshResponse = await fetch(`${cleanBase}/token/refresh/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh: refreshToken }),
            });

            if (refreshResponse.ok) {
                const data = await refreshResponse.json();
                localStorage.setItem('accessToken', data.access);
                // If backend rotates refresh tokens:
                if (data.refresh) localStorage.setItem('refreshToken', data.refresh);

                // Retry original request
                return fetchAPI<T>(endpoint, options, retryCount + 1);
            } else {
                // Refresh failed
                throw new Error('Session expired');
            }
        } catch (e) {
             // Clear tokens and redirect
             localStorage.removeItem('accessToken');
             localStorage.removeItem('refreshToken');
             window.location.href = '#/login';
             throw new Error('Session expired. Please login again.');
        }
    } else {
        // No refresh token, force login
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '#/login';
    }
  }

  if (!response.ok) {
    let errorData;
    try {
        errorData = await response.json();
    } catch (e) {
        // Fallback if response is not JSON (e.g. 500 HTML or 404 HTML)
        throw new Error(`Request failed with status ${response.status}: ${response.statusText}`);
    }

    // Handle common DRF/SimpleJWT error formats
    const errorMessage = 
        errorData.detail || 
        errorData.message || 
        errorData.non_field_errors?.[0] ||
        (typeof errorData === 'object' 
            ? Object.entries(errorData).map(([k, v]) => `${k}: ${v}`).join(', ') 
            : 'API request failed');
            
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null as T;
  }
  const text = await response.text();
  if(!text) {
    return null as T;
  }
  try {
    return JSON.parse(text);

  }catch{
    throw new Error("Invalid response from server");

  }
}

// Helper to safely fetch lists, returning empty array on 404 instead of throwing
// This prevents the dashboard from crashing if optional features (like Blogs/CMS) aren't implemented on backend yet.
async function fetchListSafely<T>(endpoint: string, fallbackEndpoint?: string): Promise<T[]> {
    try {
        return await fetchAPI<T[]>(endpoint);
    } catch (error: any) {
        // Check for 404 string in error message (thrown by fetchAPI)
        if (error.message && error.message.includes('404')) {
            if (fallbackEndpoint) {
                try {
                     return await fetchAPI<T[]>(fallbackEndpoint);
                } catch (fallbackError: any) {
                    if (fallbackError.message && fallbackError.message.includes('404')) {
                        console.warn(`Endpoint ${endpoint} and ${fallbackEndpoint} not found. Returning empty list.`);
                        return [];
                    }
                    throw fallbackError;
                }
            }
            console.warn(`Endpoint ${endpoint} not found. Returning empty list.`);
            return [];
        }
        throw error;
    }
}

export const api = {
  auth: {
    login: async (username: string, password: string): Promise<AuthResponse> => {
      // Endpoint: /api/token/
      // We send both email and username keys to support both backend configurations (Email as Username or Standard Username)
      return fetchAPI<AuthResponse>('/token/', {
        method: 'POST',
        body: JSON.stringify({ 
            email: username, 
            username: username, 
            password 
        }),
      });
    },
    getProfile: async (): Promise<UserProfile> => {
        // Endpoint: /api/profile/ (from core.urls)
        return fetchAPI<UserProfile>('/profile/');
    }
  },
  products: {
    list: async (): Promise<Product[]> => {
      // Endpoint: /api/products/ (from product.urls)
      return fetchAPI<Product[]>('/products/');
    },
    get: async (slug: string): Promise<Product> => {
        return fetchAPI<Product>(`/products/${slug}/`);
    },
    create: async (data: FormData): Promise<Product> => {
      // Endpoint: /api/products/
      return fetchAPI<Product>('/products/', {
        method: 'POST',
        body: data
      });
    },
    update: async (slug: string, data: FormData): Promise<Product> => {
        return fetchAPI<Product>(`/products/${slug}/`, {
            method: 'PATCH',
            body: data
        });
    },
    delete: async (slug: string): Promise<void> => {
        // Endpoint: /api/products/<slug>/
        await fetchAPI(`/products/${slug}/`, { method: 'DELETE' });
    }
  },
  orders: {
  // ======================
  // ADMIN ORDERS ONLY
  // ======================

  // GET /api/admin/orders/
  list: async (): Promise<Order[]> => {
    return fetchAPI<Order[]>('/admin/orders/');
  },

  // GET /api/admin/orders/<id>/
  getDetail: async (id: number): Promise<Order> => {
    return fetchAPI<Order>(`/admin/orders/${id}/`);
  },

  // PATCH /api/admin/orders/<id>/update/
  updateStatus: async (id: number, status: string): Promise<Order> => {
    return fetchAPI<Order>(
      `/admin/orders/${id}/update/`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: status }),
      }
    );
  },

  // DELETE /api/admin/orders/<id>/delete/
  delete: async (id: number): Promise<void> => {
    await fetchAPI(`/admin/orders/${id}/delete/`, {
      method: 'DELETE',
    });
  },
},

  categories: {
      list: async (): Promise<Category[]> => {
          // Endpoint: /api/categories/ (from product.urls)
          return fetchAPI<Category[]>('/categories/');
      },
      create: async (data: FormData): Promise<Category> => {
          return fetchAPI<Category>('/categories/', {
              method: 'POST',
              body: data
          });
      },
      update: async (slug: string, data: FormData): Promise<Category> => {
           return fetchAPI<Category>(`/categories/${slug}/`, {
               method: 'PATCH',
               body: data
           });
      },
      delete: async (slug: string): Promise<boolean> => {
          await fetchAPI(`/categories/${slug}/`, { method: 'DELETE' });
          return true;
      }
  },
  subcategories: {
      list: async (): Promise<SubCategory[]> => {
          return fetchListSafely<SubCategory>('/subcategories/');
      },
      create: async (data: FormData): Promise<SubCategory> => {
           return fetchAPI<SubCategory>('/subcategories/', {
               method: 'POST',
               body: data
           });
      },
      update: async (slug: string, data: FormData): Promise<SubCategory> => {
           return fetchAPI<SubCategory>(`/subcategories/${slug}/`, {
               method: 'PATCH',
               body: data
           });
      },
      delete: async (slug: string): Promise<void> => {
          await fetchAPI(`/subcategories/${slug}/`, { method: 'DELETE' });
      }
  },
  customers: {
      list: async (): Promise<Customer[]> => {
          // Endpoint: /api/users/ or /api/customers/
          return fetchListSafely<Customer>('/users/', '/customers/');
      }
  },
  cms: {
      // Home Banner (Single Instance)
      getHomeBanner: async (): Promise<HomeBanner> => {
          return fetchAPI<HomeBanner>('/homebanner/');
      },
      createHomeBanner: async (data: FormData): Promise<HomeBanner> => {
          return fetchAPI<HomeBanner>('/homebanner/', {
            method: 'POST',
            body: data
          });
      },
      deleteHomeBanner: async (): Promise<void> => {
          await fetchAPI(`/homebanner/`, { method: 'DELETE' });
      },

      // Video Banner (Single Instance)
      getVideoBanner: async (): Promise<VideoBanner> => {
          return fetchAPI<VideoBanner>('/latest-video/');
      },
      createVideoBanner: async (data: { youtube_url: string }): Promise<VideoBanner> => {
          return fetchAPI<VideoBanner>('/latest-video/', {
            method: 'POST',
            body: JSON.stringify(data)
          });
      },
      deleteVideoBanner: async (): Promise<void> => {
          await fetchAPI(`/latest-video/`, { method: 'DELETE' });
      },

      // Shop Main Banners (List)
      listShopBanners: async (): Promise<ShopMainBanner[]> => {
          return fetchListSafely<ShopMainBanner>('/banners/');
      },
      createShopBanner: async (data: FormData): Promise<ShopMainBanner> => {
          return fetchAPI<ShopMainBanner>('/banners/', {
            method: 'POST',
            body: data
          });
      },
      deleteShopBanner: async (id: number): Promise<void> => {
          await fetchAPI(`/banners/${id}/`, { method: 'DELETE' });
      },
      
      // Blogs
      listBlogs: async (): Promise<Blog[]> => {
          return fetchListSafely<Blog>('/blogs/');
      },
      createBlog: async (data: FormData): Promise<Blog> => {
          return fetchAPI<Blog>('/blogs/', {
            method: 'POST',
            body: data
          });
      },
      updateBlog: async (id: number, data: FormData): Promise<Blog> => {
          return fetchAPI<Blog>(`/blogs/${id}/`, {
            method: 'PATCH',
            body: data
          });
      },
      deleteBlog: async (id: number): Promise<void> => {
          await fetchAPI(`/blogs/${id}/`, { method: 'DELETE' });
      },

      // Testimonials
      listTestimonials: async (): Promise<Testimonial[]> => {
          return fetchListSafely<Testimonial>('/testimonials/');
      },
      createTestimonial: async (data: FormData): Promise<Testimonial> => {
          return fetchAPI<Testimonial>('/testimonials/', {
            method: 'POST',
            body: data
          });
      },
      updateTestimonial: async (id: number, data: FormData): Promise<Testimonial> => {
          return fetchAPI<Testimonial>(`/testimonials/${id}/`, {
            method: 'PATCH',
            body: data
          });
      },
      deleteTestimonial: async (id: number): Promise<void> => {
          await fetchAPI(`/testimonials/${id}/`, { method: 'DELETE' });
      },
  },
  homeCategories: {
      list: async (): Promise<HomeCategory[]> => {
          return fetchListSafely<HomeCategory>('/home-categories/');
      },
      create: async (data: FormData): Promise<HomeCategory> => {
          return fetchAPI<HomeCategory>('/home-categories/', {
              method: 'POST',
              body: data
          });
      },
      update: async (id: number, data: FormData): Promise<HomeCategory> => {
          return fetchAPI<HomeCategory>(`/home-categories/${id}/`, {
              method: 'PATCH',
              body: data
          });
      },
      delete: async (id: number): Promise<void> => {
          await fetchAPI(`/home-categories/${id}/`, { method: 'DELETE' });
      }
  },
  collections: {
      // Shop Collections
      list: async (): Promise<ShopCollection[]> => {
          return fetchListSafely<ShopCollection>('/shop-collections/');
      },
      create: async (data: FormData): Promise<ShopCollection> => {
          return fetchAPI<ShopCollection>('/shop-collections/', {
              method: 'POST',
              body: data
          });
      },
      update: async (id: string, data: FormData): Promise<ShopCollection> => {
          return fetchAPI<ShopCollection>(`/shop-collections/${id}/`, {
              method: 'PATCH',
              body: data
          });
      },
      delete: async (id: string): Promise<void> => {
          await fetchAPI(`/shop-collections/${id}/`, { method: 'DELETE' });
      },

      // Rooms
      listRooms: async (): Promise<Room[]> => {
          return fetchListSafely<Room>('/rooms/');
      },
      createRoom: async (data: FormData): Promise<Room> => {
          return fetchAPI<Room>('/rooms/', {
              method: 'POST',
              body: data
          });
      },
      updateRoom: async (id: number, data: FormData): Promise<Room> => {
          return fetchAPI<Room>(`/rooms/${id}/`, {
              method: 'PATCH',
              body: data
          });
      },
      deleteRoom: async (id: number): Promise<void> => {
          await fetchAPI(`/rooms/${id}/`, { method: 'DELETE' });
      },

      // RT Ship
      listRTShip: async (): Promise<RTShip[]> => {
          return fetchListSafely<RTShip>('/RTShip/'); 
      },
      createRTShip: async (data: FormData): Promise<RTShip> => {
          return fetchAPI<RTShip>('/RTShip/', {
              method: 'POST',
              body: data
          });
      },
      updateRTShip: async (id: number, data: FormData): Promise<RTShip> => {
          return fetchAPI<RTShip>(`/RTShip/${id}/`, {
              method: 'PATCH',
              body: data
          });
      },
      deleteRTShip: async (id: number): Promise<void> => {
          await fetchAPI(`/RTShip/${id}/`, { method: 'DELETE' });
      }
  },
  interiorEnquiries: {
      list: async (params: InteriorEnquiryQueryParams = {}): Promise<PaginatedResponse<InteriorDesignEnquiry>> => {
          const query = new URLSearchParams();
          if (params.page) query.set('page', String(params.page));
          if (params.page_size) query.set('page_size', String(params.page_size));
          if (params.search?.trim()) query.set('search', params.search.trim());
          if (params.status) query.set('status', params.status);
          if (params.date_from) query.set('date_from', params.date_from);
          if (params.date_to) query.set('date_to', params.date_to);
          if (params.ordering) query.set('ordering', params.ordering);
          const qs = query.toString();
          return fetchAPI<PaginatedResponse<InteriorDesignEnquiry>>(
              `/v1/admin/interior-design/enquiries/${qs ? `?${qs}` : ''}`
          );
      },
      getDetail: async (referenceId: string): Promise<InteriorDesignEnquiry> => {
          return fetchAPI<InteriorDesignEnquiry>(
              `/v1/admin/interior-design/enquiries/${encodeURIComponent(referenceId)}/`
          );
      },
      updateStatus: async (
          referenceId: string,
          status: InteriorDesignEnquiryStatus
      ): Promise<InteriorDesignEnquiry> => {
          return fetchAPI<InteriorDesignEnquiry>(
              `/v1/admin/interior-design/enquiries/${encodeURIComponent(referenceId)}/`,
              {
                  method: 'PATCH',
                  body: JSON.stringify({ status }),
              }
          );
      },
      delete: async (referenceId: string): Promise<void> => {
          await fetchAPI<void>(
              `/v1/admin/interior-design/enquiries/${encodeURIComponent(referenceId)}/`,
              {
                  method: 'DELETE',
              }
          );
      },
  }
};