import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { Product, Category } from '../types';
import { 
    Plus, 
    Search, 
    Filter, 
    Loader2, 
    ImageOff, 
    Edit, 
    Trash2,
    ArrowUpDown,
    ArrowUp,
    ArrowDown
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Products: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Product; direction: 'asc' | 'desc' } | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsData, categoriesData] = await Promise.all([
          api.products.list(),
          api.categories.list()
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (slug: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (window.confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
          try {
              await api.products.delete(slug);
              setProducts(prev => prev.filter(p => p.slug !== slug));
          } catch (error: any) {
              alert(error.message || 'Failed to delete product');
          }
      }
  };

  const handleSort = (key: keyof Product) => {
      let direction: 'asc' | 'desc' = 'asc';
      if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
          direction = 'desc';
      }
      setSortConfig({ key, direction });
  };

  const processedProducts = useMemo(() => {
      let result = [...products];

      // 1. Search
      if (searchTerm) {
          const lowerTerm = searchTerm.toLowerCase();
          result = result.filter(p => 
            p.name.toLowerCase().includes(lowerTerm) || 
            p.category?.toLowerCase().includes(lowerTerm)
          );
      }

      // 2. Filter by Category
      if (categoryFilter) {
          result = result.filter(p => p.category === categoryFilter);
      }

      // 3. Sort
      if (sortConfig) {
          result.sort((a, b) => {
              // @ts-ignore - Dynamic access
              const aValue = a[sortConfig.key];
              // @ts-ignore - Dynamic access
              const bValue = b[sortConfig.key];

              if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
              if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
              return 0;
          });
      }

      return result;
  }, [products, searchTerm, categoryFilter, sortConfig]);

  const SortIcon = ({ columnKey }: { columnKey: keyof Product }) => {
      if (sortConfig?.key !== columnKey) return <ArrowUpDown size={14} className="text-gray-400 ml-1" />;
      return sortConfig.direction === 'asc' 
        ? <ArrowUp size={14} className="text-indigo-600 ml-1" />
        : <ArrowDown size={14} className="text-indigo-600 ml-1" />;
  };

  // Helper to get category name from slug
  const getCategoryName = (slug: string) => {
      const cat = categories.find(c => c.slug === slug);
      return cat ? cat.name : slug;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
             <h2 className="text-2xl font-bold text-gray-800">Products</h2>
             {!loading && (
                 <span className="bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full text-sm font-medium border border-indigo-100">
                    {products.length}
                 </span>
             )}
          </div>
          <p className="text-gray-500 text-sm mt-1">Manage your inventory and catalog</p>
        </div>
        <button 
          onClick={() => navigate('/products/new')}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <Plus size={20} />
          <span>Add Product</span>
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row gap-4 justify-between items-center bg-gray-50/50">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input 
              type="text" 
              placeholder="Search products..." 
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
             {/* If filtering, show filtered count */}
             {(searchTerm || categoryFilter) && (
                 <span className="text-sm text-gray-500 hidden md:inline-block mr-2">
                     Showing {processedProducts.length} of {products.length}
                 </span>
             )}
            <div className="relative w-full sm:w-48">
                <select
                    className="w-full appearance-none pl-4 pr-10 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white text-gray-600"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                >
                    <option value="">All Categories</option>
                    {categories.map(cat => (
                        <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    ))}
                </select>
                <Filter size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th 
                    className="px-6 py-4 font-semibold text-gray-600 text-sm cursor-pointer hover:bg-gray-100 transition-colors group select-none"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center">
                        Product <SortIcon columnKey="name" />
                    </div>
                  </th>
                  <th 
                    className="px-6 py-4 font-semibold text-gray-600 text-sm cursor-pointer hover:bg-gray-100 transition-colors group select-none"
                    onClick={() => handleSort('category')}
                  >
                    <div className="flex items-center">
                        Category <SortIcon columnKey="category" />
                    </div>
                  </th>
                  <th 
                    className="px-6 py-4 font-semibold text-gray-600 text-sm cursor-pointer hover:bg-gray-100 transition-colors group select-none"
                    onClick={() => handleSort('price')}
                  >
                    <div className="flex items-center">
                        Price <SortIcon columnKey="price" />
                    </div>
                  </th>
                  <th 
                    className="px-6 py-4 font-semibold text-gray-600 text-sm cursor-pointer hover:bg-gray-100 transition-colors group select-none"
                    onClick={() => handleSort('stock_quantity')}
                  >
                    <div className="flex items-center">
                        Stock <SortIcon columnKey="stock_quantity" />
                    </div>
                  </th>
                  <th className="px-6 py-4 font-semibold text-gray-600 text-sm text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {processedProducts.map((product) => (
                  <tr 
                    key={product.id} 
                    className="hover:bg-gray-50 transition-colors cursor-pointer group"
                    onClick={() => navigate(`/products/${product.slug}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex-shrink-0 relative">
                          {product.images && product.images.length > 0 ? (
                            <img 
                              src={product.images[0].image} 
                              alt={product.name} 
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-gray-400">
                              <ImageOff size={20} />
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">{product.name}</p>
                          <p className="text-xs text-gray-500">ID: {product.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {getCategoryName(product.category)}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      ₹{product.price.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`h-2 w-2 rounded-full ${product.stock_quantity > 0 ? 'bg-green-500' : 'bg-red-500'}`} />
                        <span className={`text-sm ${product.stock_quantity > 0 ? 'text-gray-600' : 'text-red-500 font-medium'}`}>
                          {product.stock_quantity > 0 ? `${product.stock_quantity} in stock` : 'Out of stock'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/products/${product.slug}`);
                            }}
                            className="p-2 text-gray-400 hover:text-indigo-600 rounded-full hover:bg-indigo-50 transition-colors"
                            title="Edit"
                          >
                            <Edit size={18} />
                          </button>
                          <button 
                            onClick={(e) => handleDelete(product.slug, e)}
                            className="p-2 text-gray-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                      </div>
                    </td>
                  </tr>
                ))}
                
                {processedProducts.length === 0 && (
                    <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 bg-white">
                            <div className="flex flex-col items-center justify-center">
                                <Search size={48} className="text-gray-200 mb-4" />
                                <p className="text-lg font-medium text-gray-900">No products found</p>
                                <p className="text-sm text-gray-500 mt-1">Try adjusting your search or filters</p>
                            </div>
                        </td>
                    </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Products;