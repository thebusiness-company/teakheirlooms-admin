import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { ShopCollection, Room, RTShip } from '../types';
import { 
    Loader2, 
    Plus, 
    Edit, 
    Trash2, 
    Image as ImageIcon,
    X,
    Save,
    AlertCircle,
    ShoppingBag,
    Star
} from 'lucide-react';

type Tab = 'collections' | 'rooms' | 'rtship';

const Collections: React.FC = () => {
    const [activeTab, setActiveTab] = useState<Tab>('collections');
    
    // Data State
    const [collections, setCollections] = useState<ShopCollection[]>([]);
    const [rooms, setRooms] = useState<Room[]>([]);
    const [rtShips, setRtShips] = useState<RTShip[]>([]);
    
    const [loading, setLoading] = useState(true);
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editItem, setEditItem] = useState<ShopCollection | Room | RTShip | null>(null);
    const [modalLoading, setModalLoading] = useState(false);
    const [modalError, setModalError] = useState('');
    
    // Form State (Unified state for simplicity, distinct fields used per type)
    const [formData, setFormData] = useState({
        title: '',
        subtitle: '',
        description: '',
        price: '',
        customId: '',
        isTrending: false,
    });
    const [imageFile, setImageFile] = useState<File | null>(null);

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'collections') {
                const data = await api.collections.list();
                setCollections(data);
            } else if (activeTab === 'rooms') {
                // If Rooms API is not ready, this might fail, added try catch block safety
                try {
                     const data = await api.collections.listRooms();
                     setRooms(data);
                } catch(e) {
                     setRooms([]); // Fallback
                }
            } else {
                const data = await api.collections.listRTShip();
                setRtShips(data);
            }
        } catch (error) {
            console.error('Failed to load data', error);
        } finally {
            setLoading(false);
        }
    };

    const openModal = (item?: ShopCollection | Room | RTShip) => {
        setEditItem(item || null);
        setImageFile(null);
        setModalError('');
        
        if (activeTab === 'collections') {
            const col = item as ShopCollection;
            setFormData({ 
                title: col?.title || '', 
                subtitle: col?.subtitle || '',
                description: '', 
                price: col?.price?.toString() || '',
                customId: col?.custom_id || '',
                isTrending: col?.trending || false
            });
        } else if (activeTab === 'rooms') {
            const room = item as Room;
            setFormData({
                title: room?.name || '',
                subtitle: '',
                description: '',
                price: '',
                customId: '',
                isTrending: false
            });
        } else {
            // RTShip
             setFormData({
                title: '',
                subtitle: '',
                description: '',
                price: '',
                customId: '',
                isTrending: false
            });
        }

        setIsModalOpen(true);
    };

    const handleDelete = async (id: number | string) => {
        if (!window.confirm('Are you sure you want to delete this item?')) return;
        
        try {
            if (activeTab === 'collections') {
                await api.collections.delete(id as string);
                setCollections(prev => prev.filter(c => c.id !== id));
            } else if (activeTab === 'rooms') {
                await api.collections.deleteRoom(id as number);
                setRooms(prev => prev.filter(r => r.id !== id));
            } else {
                await api.collections.deleteRTShip(id as number);
                setRtShips(prev => prev.filter(r => r.id !== id));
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
            const data = new FormData();
            
            if (activeTab === 'collections') {
                data.append('title', formData.title);
                data.append('subtitle', formData.subtitle);
                data.append('price', formData.price);
                data.append('is_trending', formData.isTrending ? 'true' : 'false');
                if(formData.customId) data.append('custom_id', formData.customId);
                
                if (imageFile) {
                    data.append('image', imageFile);
                }

                if (editItem) {
                    await api.collections.update((editItem as ShopCollection).id, data);
                } else {
                    await api.collections.create(data);
                }
            } else if (activeTab === 'rooms') {
                 data.append('name', formData.title);
                 if (imageFile) {
                    data.append('image', imageFile);
                 }
                 if (editItem) {
                    await api.collections.updateRoom(editItem.id as number, data);
                 } else {
                    await api.collections.createRoom(data);
                 }
            } 
            
            await fetchData();
            setIsModalOpen(false);
        } catch (error: any) {
            setModalError(error.message || 'Operation failed');
        } finally {
            setModalLoading(false);
        }
    };

    const getCurrentData = () => {
        switch(activeTab) {
            case 'collections': return collections;
            case 'rooms': return rooms;
            case 'rtship': return rtShips;
            default: return [];
        }
    };

    const getTabLabel = () => {
         switch(activeTab) {
            case 'collections': return 'Shop Collection';
            case 'rooms': return 'Shop by Room';
            case 'rtship': return 'Ready to Ship';
            default: return '';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Collections & Rooms</h2>
                    <p className="text-gray-500 text-sm mt-1">Manage special sections and room categories</p>
                </div>
                {activeTab !== 'rtship' && (
                    <button 
                        onClick={() => openModal()}
                        className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} />
                        <span>Add {getTabLabel().replace('Shop ', '')}</span>
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8 overflow-x-auto">
                    {[
                        { id: 'collections', label: 'Shop Collections' },
                        { id: 'rooms', label: 'Shop by Room' },
                        { id: 'rtship', label: 'Ready to Ship' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as Tab)}
                            className={`
                                whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm
                                ${activeTab === tab.id 
                                    ? 'border-indigo-500 text-indigo-600' 
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}
                            `}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-12 flex justify-center">
                        <Loader2 className="animate-spin text-indigo-600" size={32} />
                    </div>
                ) : getCurrentData().length > 0 ? (
                    getCurrentData().map((item: any) => (
                        <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden group flex flex-col">
                            {/* Logic for RTShip distinct display since it has Nested Product */}
                            {activeTab === 'rtship' ? (
                                <div className="p-4 flex gap-4">
                                     <div className="h-24 w-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                                        {item.product?.images?.[0]?.image ? (
                                             <img src={item.product.images[0].image} className="w-full h-full object-cover" />
                                        ) : <ImageIcon className="m-auto mt-8 text-gray-400" />}
                                     </div>
                                     <div>
                                         <h3 className="font-bold text-gray-800">{item.product?.name}</h3>
                                         <p className="text-indigo-600 font-medium">₹{item.product?.price}</p>
                                         <div className="flex gap-2 mt-2">
                                            {item.NewArrival && <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded">New</span>}
                                            {item.MostSold && <span className="text-[10px] bg-orange-100 text-orange-700 px-2 py-0.5 rounded">Best Seller</span>}
                                         </div>
                                     </div>
                                     <button 
                                        onClick={() => handleDelete(item.id)}
                                        className="ml-auto text-gray-400 hover:text-red-500"
                                     >
                                        <Trash2 size={18} />
                                     </button>
                                </div>
                            ) : (
                                <>
                                    <div className="aspect-[4/3] relative bg-gray-100 overflow-hidden">
                                        {item.image ? (
                                            <img 
                                                src={item.image} 
                                                alt={item.title || item.name} 
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                                                <ImageIcon size={48} />
                                            </div>
                                        )}
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100 gap-2">
                                            <button 
                                                onClick={() => openModal(item)}
                                                className="bg-white text-gray-700 p-2 rounded-full hover:bg-indigo-50 hover:text-indigo-600 transition-transform hover:scale-110 shadow-lg"
                                            >
                                                <Edit size={20} />
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(item.id)}
                                                className="bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition-transform hover:scale-110 shadow-lg"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    </div>
                                    <div className="p-4 flex-1 flex flex-col">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <h3 className="font-bold text-gray-900 text-lg mb-0.5">{item.title || item.name}</h3>
                                                {item.subtitle && <p className="text-sm text-indigo-600 font-medium">{item.subtitle}</p>}
                                            </div>
                                            {item.trending && <Star size={16} className="text-orange-400 fill-orange-400" />}
                                        </div>
                                        {item.price !== undefined && (
                                            <p className="text-gray-700 font-bold mt-2">₹{item.price}</p>
                                        )}
                                        {item.description && (
                                            <p className="text-sm text-gray-500 line-clamp-2 mt-1">{item.description}</p>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                        <ImageIcon className="mx-auto mb-2 text-gray-300" size={48} />
                        <p>No items found in {getTabLabel()}.</p>
                    </div>
                )}
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                            <h3 className="font-semibold text-lg text-gray-800">
                                {editItem ? 'Edit' : 'Add'} {getTabLabel()}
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
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    {activeTab === 'rooms' ? 'Room Name' : 'Title'}
                                </label>
                                <input 
                                    type="text" 
                                    required
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={formData.title}
                                    onChange={e => setFormData({...formData, title: e.target.value})}
                                />
                            </div>

                            {activeTab === 'collections' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Subtitle</label>
                                        <input 
                                            type="text" 
                                            className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                            value={formData.subtitle}
                                            onChange={e => setFormData({...formData, subtitle: e.target.value})}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Price</label>
                                            <input 
                                                type="number" 
                                                step="0.01"
                                                required
                                                className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                                value={formData.price}
                                                onChange={e => setFormData({...formData, price: e.target.value})}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">Custom ID</label>
                                            <input 
                                                type="text" 
                                                placeholder="e.g. col_01"
                                                className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                                value={formData.customId}
                                                onChange={e => setFormData({...formData, customId: e.target.value})}
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center">
                                        <input
                                            id="trending"
                                            type="checkbox"
                                            checked={formData.isTrending}
                                            onChange={e => setFormData({...formData, isTrending: e.target.checked})}
                                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                                        />
                                        <label htmlFor="trending" className="ml-2 block text-sm text-gray-700">
                                            Mark as Trending
                                        </label>
                                    </div>
                                </>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Image</label>
                                <div className="flex items-center gap-4">
                                    {editItem && (editItem as any).image && !imageFile && (
                                        <img src={(editItem as any).image} alt="Current" className="h-16 w-16 rounded object-cover border" />
                                    )}
                                    <input 
                                        type="file" 
                                        accept="image/*"
                                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                        onChange={e => e.target.files && setImageFile(e.target.files[0])}
                                    />
                                </div>
                            </div>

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
                                    {modalLoading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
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

export default Collections;