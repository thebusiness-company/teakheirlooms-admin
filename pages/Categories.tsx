import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Category, SubCategory } from '../types';
import { 
    Loader2, 
    Plus, 
    Edit, 
    Trash2, 
    Image as ImageIcon,
    Search,
    X,
    Check
} from 'lucide-react';

type Tab = 'categories' | 'subcategories';

const Categories: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('categories');
    const [categories, setCategories] = useState<Category[]>([]);
    const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editItem, setEditItem] = useState<Category | SubCategory | null>(null);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalError, setModalError] = useState('');
    
    // Form State
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        categorySlug: ''
    });
    const [imageFile, setImageFile] = useState<File | null>(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [cats, subs] = await Promise.all([
                api.categories.list(),
                api.subcategories.list()
            ]);
            setCategories(cats);
            setSubCategories(subs);
        } catch (error) {
            console.error('Failed to load data', error);
        } finally {
            setLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditItem(null);
        setFormData({ name: '', description: '', categorySlug: '' });
        setImageFile(null);
        setModalError('');
        setIsModalOpen(true);
    };

    const openEditModal = (item: Category | SubCategory) => {
        setEditItem(item);
        setModalError('');
        if (activeTab === 'categories') {
            const cat = item as Category;
            setFormData({ 
                name: cat.name, 
                description: cat.description || '', 
                categorySlug: '' 
            });
        } else {
            const sub = item as SubCategory;
            setFormData({ 
                name: sub.name, 
                description: '', 
                categorySlug: sub.category 
            });
        }
        setImageFile(null);
        setIsModalOpen(true);
    };

    const handleDelete = async (slug: string) => {
        if (!window.confirm('Are you sure you want to delete this item?')) return;
        
        try {
            if (activeTab === 'categories') {
                await api.categories.delete(slug);
                setCategories(prev => prev.filter(c => c.slug !== slug));
            } else {
                await api.subcategories.delete(slug);
                setSubCategories(prev => prev.filter(s => s.slug !== slug));
            }
        } catch (error: any) {
            alert(error.message || 'Failed to delete');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setModalLoading(true);
        setModalError('');

        try {
            if (activeTab === 'categories') {
                const data = new FormData();
                data.append('name', formData.name);
                data.append('description', formData.description);
                if (imageFile) {
                    data.append('image', imageFile);
                }

                if (editItem) {
                    const updated = await api.categories.update(editItem.slug, data);
                    setCategories(prev => prev.map(c => c.slug === editItem.slug ? updated : c));
                } else {
                    const created = await api.categories.create(data);
                    setCategories(prev => [...prev, created]);
                }
            } else {
                // Subcategories
                const data = new FormData();
                data.append('name', formData.name);
                data.append('category', formData.categorySlug);
                if (imageFile){
                    data.append('image',imageFile);
                }

                if (editItem) {
                    const updated = await api.subcategories.update(editItem.slug, data);
                    setSubCategories(prev => prev.map(s => s.slug === editItem.slug ? updated : s));
                } else {
                    const created = await api.subcategories.create(data);
                    setSubCategories(prev => [...prev, created]);
                }
            }
            setIsModalOpen(false);
        } catch (error: any) {
            setModalError(error.message || 'Operation failed');
        } finally {
            setModalLoading(false);
        }
    };

    const filteredItems = activeTab === 'categories' 
        ? categories.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
        : subCategories.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const getParentCategoryName = (slug: string) => {
        const cat = categories.find(c => c.slug === slug);
        return cat ? cat.name : slug;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Categories & Subcategories</h2>
                    <p className="text-gray-500 text-sm mt-1">Organize your product catalog</p>
                </div>
                <button 
                    onClick={openCreateModal}
                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                >
                    <Plus size={20} />
                    <span>Add {activeTab === 'categories' ? 'Category' : 'Subcategory'}</span>
                </button>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                    <button
                        onClick={() => setActiveTab('categories')}
                        className={`
                            whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm
                            ${activeTab === 'categories' 
                                ? 'border-indigo-500 text-indigo-600' 
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                        `}
                    >
                        Categories
                    </button>
                    <button
                        onClick={() => setActiveTab('subcategories')}
                        className={`
                            whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm
                            ${activeTab === 'subcategories' 
                                ? 'border-indigo-500 text-indigo-600' 
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                        `}
                    >
                        Subcategories
                    </button>
                </nav>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                {/* Toolbar */}
                <div className="p-4 border-b border-gray-100">
                    <div className="relative w-full sm:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input 
                            type="text" 
                            placeholder={`Search ${activeTab}...`} 
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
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
                                    <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Name</th>
                                    {activeTab === 'categories' ? (
                                        <>
                                            <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Image</th>
                                            <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Description</th>
                                        </>
                                    ) : (
                                        <>
                                            <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Image</th>
                                            <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Parent Category</th>
                                        </>
                                    )}
                                    <th className="px-6 py-4 font-semibold text-gray-600 text-sm">Slug</th>
                                    <th className="px-6 py-4 font-semibold text-gray-600 text-sm text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 font-medium text-gray-900">{item.name}</td>
                                        
                                        {activeTab === 'categories' ? (
                                            <>
                                                <td className="px-6 py-4">
                                                    {(item as Category).image ? (
                                                        <img src={(item as Category).image} alt={item.name} className="h-10 w-10 object-cover rounded-lg border border-gray-200" />
                                                    ) : (
                                                        <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                                                            <ImageIcon size={16} />
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-gray-500 text-sm truncate max-w-xs">{(item as Category).description || '-'}</td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-6 py-4">
                                                    {(item as any).image ? (
                                                        <img src={(item as any).image} alt={item.name} className="h-10 w-10 object-cover rounded-lg border border-gray-200" />
                                                    ) : (
                                                        <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                                                            <ImageIcon size={16} />
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-md text-xs font-medium">
                                                        {getParentCategoryName((item as SubCategory).category)}
                                                    </span>
                                                </td>
                                            </>
                                        )}
                                        
                                        <td className="px-6 py-4 text-gray-400 text-sm">{item.slug}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button 
                                                    onClick={() => openEditModal(item)}
                                                    className="p-2 text-gray-400 hover:text-indigo-600 rounded-full hover:bg-indigo-50 transition-colors"
                                                >
                                                    <Edit size={18} />
                                                </button>
                                                <button 
                                                    onClick={() => handleDelete(item.slug)}
                                                    className="p-2 text-gray-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredItems.length === 0 && (
                                    <tr>
                                        <td colSpan={activeTab === 'categories' ? 5 : 4} className="px-6 py-12 text-center text-gray-500">
                                            No {activeTab} found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-semibold text-lg text-gray-800">
                                {editItem ? 'Edit' : 'Add'} {activeTab === 'categories' ? 'Category' : 'Subcategory'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={20} />
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {modalError && (
                                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-200 flex items-start gap-2">
                                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                                    <span>{modalError}</span>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                <input 
                                    type="text" 
                                    required
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={formData.name}
                                    onChange={e => setFormData({...formData, name: e.target.value})}
                                />
                            </div>

                            {activeTab === 'categories' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                        <textarea 
                                            className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            rows={3}
                                            value={formData.description}
                                            onChange={e => setFormData({...formData, description: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Category Image</label>
                                        <div className="flex items-center gap-4">
                                            {editItem && (editItem as Category).image && !imageFile && (
                                                <img src={(editItem as Category).image} alt="Current" className="h-12 w-12 rounded object-cover border" />
                                            )}
                                            <input 
                                                type="file" 
                                                accept="image/*"
                                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                                onChange={e => e.target.files && setImageFile(e.target.files[0])}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            {activeTab === 'subcategories' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Parent Category</label>
                                    <select 
                                        required
                                        className="w-full rounded-lg border-gray-300 border px-3 py-2 mb-4 focus:ring-indigo-500 focus:border-indigo-500"
                                        value={formData.categorySlug}
                                        onChange={e => setFormData({...formData, categorySlug: e.target.value})}
                                    >
                                        <option value="">Select a category</option>
                                        {categories.map(c => (
                                            <option key={c.id} value={c.slug}>{c.name}</option>
                                        ))}
                                    </select>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory Image</label>
                                        <div className="flex items-center gap-4">
                                            {editItem && (editItem as SubCategory).image && !imageFile && (
                                                <img src={(editItem as SubCategory).image} alt="Current" className="h-12 w-12 rounded object-cover border" />
                                            )}
                                            <input 
                                                type="file" 
                                                accept="image/*"
                                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                                onChange={e => e.target.files && setImageFile(e.target.files[0])}
                                            />
                                        </div>
                                </div>
                            )}

                            <div className="pt-4 flex justify-end gap-3">
                                <button 
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit"
                                    disabled={modalLoading}
                                    className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-70"
                                >
                                    {modalLoading && <Loader2 className="animate-spin" size={16} />}
                                    <span>{editItem ? 'Save Changes' : 'Create'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper icon for error
const AlertCircle = ({ size, className }: { size: number, className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
);

export default Categories;