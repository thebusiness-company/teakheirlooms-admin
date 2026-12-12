import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Product, Category, SubCategory } from '../types';
import { 
  Save, 
  ArrowLeft, 
  Loader2, 
  Upload, 
  AlertCircle,
  Image as ImageIcon,
  Check,
  Plus
} from 'lucide-react';

const ProductDetail: React.FC = () => {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const isEditMode = Boolean(slug);
    
    // UI State
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    
    // Data State
    const [product, setProduct] = useState<Product | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
    
    // Form State
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        stock_quantity: '',
        category: '',
        subcategory: '',
        ratings:'',
        in_stock: true,
        trending: false,
        newin: false,
        topselling: false,
        customizable: false,
        newarrived: false,
        mostsold: false,
        dimensions: '', // Keeping as string to parse later for editing
        finishes: ''    // Keeping as string (comma separated or JSON)
    });
    
    const [newImages, setNewImages] = useState<FileList | null>(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                // Always fetch categories and subcategories
                const [cats, subs] = await Promise.all([
                    api.categories.list(),
                    api.subcategories.list()
                ]);
                setCategories(cats);
                setSubCategories(subs);

                // If editing, fetch product details
                if (isEditMode && slug) {
                    const productData = await api.products.get(slug);
                    setProduct(productData);
                    
                    // Initialize Form with existing data
                    setFormData({
                        name: productData.name,
                        description: productData.description || '',
                        price: productData.price.toString(),
                        stock_quantity: productData.stock_quantity.toString(),
                        category: productData.category,
                        subcategory: productData.subcategory || '',
                        ratings: productData.ratings || '',
                        in_stock: productData.in_stock,
                        trending: productData.trending || false,
                        newin: productData.newin || false,
                        topselling: productData.topselling || false,
                        customizable: productData.customizable || false,
                        newarrived: productData.newarrived || false,
                        mostsold: productData.mostsold || false,
                        dimensions: JSON.stringify(productData.dimensions || {}, null, 2),
                        finishes: JSON.stringify(productData.finishes || [], null, 2)
                    });
                }
            } catch (err: any) {
                setError(err.message || 'Failed to load data');
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [slug, isEditMode]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setNewImages(e.target.files);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setSaving(true);
        setError('');
        setSuccessMsg('');
        
        try {
            const data = new FormData();
            data.append('name', formData.name);
            data.append('description', formData.description);
            data.append('price', formData.price);
            data.append('stock_quantity', formData.stock_quantity);
            data.append('category', formData.category);
            data.append('ratings', formData.ratings);
            if (formData.subcategory) data.append('subcategory', formData.subcategory);
            
            // Boolean fields
            const booleans = ['in_stock', 'trending', 'newin', 'topselling', 'customizable', 'newarrived', 'mostsold'];
            booleans.forEach(key => {
                // @ts-ignore
                data.append(key, formData[key] ? 'true' : 'false');
            });

            // JSON fields validation and append
            if (formData.dimensions) {
                try {
                    const dimJson = JSON.parse(formData.dimensions);
                    data.append('dimensions', JSON.stringify(dimJson));
                } catch (e) {
                    throw new Error("Invalid JSON format for Dimensions");
                }
            }

            if (formData.finishes) {
                try {
                    const finJson = JSON.parse(formData.finishes);
                    data.append('finishes', JSON.stringify(finJson));
                } catch (e) {
                    throw new Error("Invalid JSON format for Finishes");
                }
            }

            // Images
            if (newImages && newImages.length > 0) {
                for (let i = 0; i < newImages.length; i++) {
                    data.append('images', newImages[i]);
                }
            }

            if (isEditMode && slug) {
                await api.products.update(slug, data);
                setSuccessMsg('Product updated successfully!');
                const updatedProduct = await api.products.get(slug);
                setProduct(updatedProduct);
                setNewImages(null);
            } else {
                await api.products.create(data);
                setSuccessMsg('Product created successfully!');
                setTimeout(() => navigate('/products'), 1500);
            }
            
        } catch (err: any) {
             setError(err.message || 'Failed to save product');
        } finally {
             setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center min-h-[50vh]">
                <Loader2 className="animate-spin text-indigo-600" size={48} />
            </div>
        );
    }

    if (isEditMode && !product) {
        return (
            <div className="text-center py-12">
                <h3 className="text-xl font-semibold text-gray-800">Product not found</h3>
                <button 
                    onClick={() => navigate('/products')}
                    className="mt-4 text-indigo-600 hover:text-indigo-800 font-medium"
                >
                    Back to products
                </button>
            </div>
        );
    }

    // Filter subcategories based on selected category
    const filteredSubCategories = subCategories.filter(
        sub => !formData.category || sub.category === formData.category
    );

    return (
        <div className="space-y-6 max-w-7xl mx-auto pb-12">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={() => navigate('/products')}
                        className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">
                            {isEditMode ? 'Edit Product' : 'Add New Product'}
                        </h1>
                        <p className="text-gray-500 text-sm">
                            {isEditMode ? `Update details for ${product?.name}` : 'Create a new product entry'}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {successMsg && (
                        <span className="text-green-600 text-sm font-medium flex items-center gap-1 bg-green-50 px-3 py-1 rounded-full">
                            <Check size={16} /> {successMsg}
                        </span>
                    )}
                    <button 
                        onClick={handleSubmit}
                        disabled={saving}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-70 shadow-sm"
                    >
                        {saving ? <Loader2 className="animate-spin" size={20} /> : (isEditMode ? <Save size={20} /> : <Plus size={20} />)}
                        <span>{isEditMode ? 'Save Changes' : 'Create Product'}</span>
                    </button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-3 border border-red-200">
                    <AlertCircle size={20} />
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Info */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                        <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">General Information</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                    placeholder="e.g. Vintage Teak Chair"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
                                <input
                                    type="number"
                                    name="price"
                                    value={formData.price}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
                                <input
                                    type="number"
                                    name="stock_quantity"
                                    value={formData.stock_quantity}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    required
                                    min="0"
                                    placeholder="0"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    rows={4}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    placeholder="Describe the product..."
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                         <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">Advanced Details (JSON)</h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Dimensions (JSON Object)</label>
                                <textarea
                                    name="dimensions"
                                    value={formData.dimensions}
                                    onChange={handleInputChange}
                                    rows={5}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                                    placeholder='{"length": 10, "width": 5}'
                                />
                             </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Finishes (JSON List)</label>
                                <textarea
                                    name="finishes"
                                    value={formData.finishes}
                                    onChange={handleInputChange}
                                    rows={5}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm"
                                    placeholder='["Wood", "Metal", "Glass"]'
                                />
                             </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ratings(0 - 5)</label>
                                <input 
                                    type="number"
                                    name="ratings"
                                    value={formData.ratings}
                                    onChange={handleInputChange}
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    min="0"
                                    max="5"
                                    step="0.1"
                                    placeholder="4.5"
                                />
                             </div>
                         </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                        <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">Product Images</h3>
                        
                        {/* Existing Images - Only in Edit Mode */}
                        {isEditMode && product && (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                {product.images?.map((img, idx) => (
                                    <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group">
                                        <img src={img.image} alt={`Product ${idx}`} className="w-full h-full object-cover" />
                                    </div>
                                ))}
                                {(!product.images || product.images.length === 0) && (
                                    <div className="col-span-full py-8 text-center text-gray-400 bg-gray-50 rounded-lg">
                                        <ImageIcon className="mx-auto mb-2" size={32} />
                                        No images uploaded
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Upload New */}
                        <div className="mt-4">
                            <label className="block w-full cursor-pointer">
                                <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <Upload className="w-8 h-8 mb-3 text-gray-400" />
                                        <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload</span> {isEditMode ? 'new images' : 'images'}</p>
                                        <p className="text-xs text-red-500">
                                            {isEditMode 
                                                ? "Warning: Uploading new images will replace existing ones."
                                                : "Supported formats: JPG, PNG, WEBP"
                                            }
                                        </p>
                                    </div>
                                    <input 
                                        type="file" 
                                        className="hidden" 
                                        multiple 
                                        onChange={handleImageChange} 
                                        accept="image/*"
                                    />
                                </div>
                            </label>
                            {newImages && (
                                <div className="mt-2 text-sm text-indigo-600 font-medium">
                                    {newImages.length} file(s) selected
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                        <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">Organization</h3>
                        
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                            <select
                                name="category"
                                value={formData.category}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                required
                            >
                                <option value="">Select Category</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.slug}>{cat.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory</label>
                            <select
                                name="subcategory"
                                value={formData.subcategory}
                                onChange={handleInputChange}
                                className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                            >
                                <option value="">Select Subcategory</option>
                                {filteredSubCategories.map(sub => (
                                    <option key={sub.id} value={sub.slug}>{sub.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 space-y-4">
                        <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">Visibility & Status</h3>
                        
                        <div className="space-y-3">
                            {[
                                { name: 'in_stock', label: 'In Stock' },
                                { name: 'trending', label: 'Trending' },
                                { name: 'newin', label: 'New In' },
                                { name: 'topselling', label: 'Top Selling' },
                                { name: 'newarrived', label: 'New Arrived' },
                                { name: 'mostsold', label: 'Most Sold' },
                                { name: 'customizable', label: 'Customizable' }
                            ].map((item) => (
                                <div key={item.name} className="flex items-center">
                                    <input
                                        id={item.name}
                                        name={item.name}
                                        type="checkbox"
                                        // @ts-ignore
                                        checked={formData[item.name]}
                                        onChange={handleInputChange}
                                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                                    />
                                    <label htmlFor={item.name} className="ml-2 block text-sm text-gray-700">
                                        {item.label}
                                    </label>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default ProductDetail;