import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { HomeBanner, ShopMainBanner, VideoBanner, Blog, Testimonial, HomeCategory } from '../types';
import { Upload, Trash2, Loader2, Image as ImageIcon, Plus, Edit, X, Save, AlertCircle, Link as LinkIcon, Youtube, PlayCircle } from 'lucide-react';

type Tab = 'home-banner' | 'video-banner' | 'shop-banners' | 'blogs' | 'testimonials' | 'home-categories';

const CMS: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('home-banner');
  
  // Data State
  const [homeBanner, setHomeBanner] = useState<HomeBanner | null>(null);
  const [videoBanner, setVideoBanner] = useState<VideoBanner | null>(null);
  const [shopBanners, setShopBanners] = useState<ShopMainBanner[]>([]);
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [homeCategories, setHomeCategories] = useState<HomeCategory[]>([]);
  
  // UI State
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  
  // Single Inputs (Video)
  const [videoUrlInput, setVideoUrlInput] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Blog | Testimonial | HomeCategory | null>(null);
  
  // Unified Form Data
  const [modalFormData, setModalFormData] = useState({
      title: '', // used for Title in Blog/HomeCategory/ShopBanner/Testimonial
      subtitle: '', // used for Subtitle in HomeCategory, Description in ShopBanner
      content: '', // used for Text in Testimonial, Content in Blog, Description in HomeCategory
      price: '', // HomeCategory, Price Text in ShopBanner
      name: '', // HomeCategory, Testimonial Name
      url: '', // HomeCategory, ShopBanner
      rating: '5' // Testimonial Rating
  });
  const [modalImage, setModalImage] = useState<File | null>(null); // Main or Left Image
  const [modalImageRight, setModalImageRight] = useState<File | null>(null); // Right Image for Shop Banner
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'home-banner') {
         const data = await api.cms.getHomeBanner();
         setHomeBanner(data);
      } else if (activeTab === 'video-banner') {
         const data = await api.cms.getVideoBanner();
         setVideoBanner(data);
         if(data?.youtube_url) setVideoUrlInput(data.youtube_url);
      } else if (activeTab === 'shop-banners') {
        const data = await api.cms.listShopBanners();
        setShopBanners(data);
      } else if (activeTab === 'blogs') {
        const data = await api.cms.listBlogs();
        setBlogs(data);
      } else if (activeTab === 'testimonials') {
        const data = await api.cms.listTestimonials();
        setTestimonials(data);
      } else if (activeTab === 'home-categories') {
        const data = await api.homeCategories.list();
        setHomeCategories(data);
      }
    } catch (error: any) {
      console.error('Failed to fetch data', error);
      // Don't show error for 404 on singles (just means no banner set)
      if (activeTab === 'home-banner' || activeTab === 'video-banner') {
         if (error.message?.includes('404')) return;
      }
      setError(error.message || 'Could not load content.');
    } finally {
      setLoading(false);
    }
  };

  // Helper to resolve image URLs
  const getImageUrl = (url: string | undefined) => {
    if (!url) return '';
    if (url.startsWith('http') || url.startsWith('data:')) return url;
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    return `${baseUrl.replace(/\/$/, '')}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  // --- Home Banner Logic ---
  const handleHomeBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploading(true);
      setError('');
      try {
        const formData = new FormData();
        formData.append('image', e.target.files[0]);
        const newBanner = await api.cms.createHomeBanner(formData);
        setHomeBanner(newBanner);
      } catch (err: any) {
        setError(err.message || 'Failed to upload banner');
      } finally {
        setUploading(false);
        e.target.value = '';
      }
    }
  };

  const handleHomeBannerDelete = async () => {
      if (!window.confirm('Delete home banner?')) return;
      try {
          await api.cms.deleteHomeBanner();
          setHomeBanner(null);
      } catch (err: any) {
          alert(err.message || 'Failed to delete');
      }
  };

  // --- Video Banner Logic ---
  const handleVideoBannerSave = async () => {
      if (!videoUrlInput) return;
      setUploading(true);
      try {
          const newVid = await api.cms.createVideoBanner({ youtube_url: videoUrlInput });
          setVideoBanner(newVid);
      } catch (err: any) {
          setError(err.message || 'Failed to save video');
      } finally {
          setUploading(false);
      }
  };

  const handleVideoBannerDelete = async () => {
      if (!window.confirm('Delete video banner?')) return;
      try {
          await api.cms.deleteVideoBanner();
          setVideoBanner(null);
          setVideoUrlInput('');
      } catch (err: any) {
          alert(err.message || 'Failed to delete');
      }
  };

  // --- Shop Banner Logic (Delete) ---
  const handleShopBannerDelete = async (id: number) => {
      if (!window.confirm('Delete shop banner?')) return;
      try {
          await api.cms.deleteShopBanner(id);
          setShopBanners(prev => prev.filter(b => b.id !== id));
      } catch (err: any) {
          alert(err.message || 'Failed to delete');
      }
  };

  // --- General Modal Logic ---
  const openModal = (item?: any) => {
      setEditItem(item || null);
      setModalImage(null);
      setModalImageRight(null);
      
      const defaultState = { title: '', subtitle: '', content: '', price: '', name: '', url: '', rating: '5' };
      
      if (item) {
          if (activeTab === 'blogs') {
              setModalFormData({ ...defaultState, title: item.title, content: item.content });
          } else if (activeTab === 'testimonials') {
              setModalFormData({ ...defaultState, title: item.title || '', name: item.name || '', content: item.text || '', rating: item.rating ? item.rating.toString() : '5' });
          } else if (activeTab === 'home-categories') {
              setModalFormData({
                  title: item.title || '',
                  subtitle: item.subtitle || '',
                  content: item.description || '',
                  price: item.price || '',
                  name: item.name || '',
                  url: item.url || ''
              });
          } 
          // Note: Shop Banners usually don't support Edit in this simplified implementation, 
          // because they are complex (multi-image). We will support CREATE only for now or simple delete.
          // If update is needed, logic would be added here.
      } else {
          setModalFormData(defaultState);
      }
      setIsModalOpen(true);
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setModalLoading(true);
      
      try {
          const formData = new FormData();
          if (modalImage) {
              // For Shop Banners, 'image_left'
              formData.append(activeTab === 'shop-banners' ? 'image_left' : 'image', modalImage);
          }

          if (activeTab === 'shop-banners') {
              formData.append('title', modalFormData.title);
              formData.append('description', modalFormData.subtitle); // subtitle mapped to description
              formData.append('price_text', modalFormData.price); // price mapped to price_text
              formData.append('url', modalFormData.url);
              if (modalImageRight) formData.append('image_right', modalImageRight);
              
              await api.cms.createShopBanner(formData);
          } else if (activeTab === 'blogs') {
              formData.append('title', modalFormData.title);
              formData.append('content', modalFormData.content);
              if (editItem) await api.cms.updateBlog(editItem.id, formData);
              else await api.cms.createBlog(formData);
          } else if (activeTab === 'testimonials') {
              formData.append('title', modalFormData.title);
              formData.append('name', modalFormData.name);
              formData.append('text', modalFormData.content);
              formData.append('rating', modalFormData.rating);
              if (editItem) await api.cms.updateTestimonial(editItem.id, formData);
              else await api.cms.createTestimonial(formData);
          } else if (activeTab === 'home-categories') {
              formData.append('title', modalFormData.title);
              formData.append('subtitle', modalFormData.subtitle);
              formData.append('description', modalFormData.content);
              formData.append('price', modalFormData.price);
              formData.append('name', modalFormData.name);
              formData.append('url', modalFormData.url);
              if (editItem) await api.homeCategories.update(editItem.id, formData);
              else await api.homeCategories.create(formData);
          }
          
          setIsModalOpen(false);
          fetchData(); // Refresh list
      } catch (err: any) {
          alert(err.message || 'Operation failed');
      } finally {
          setModalLoading(false);
      }
  };

  const handleDeleteItem = async (id: number) => {
      if(!window.confirm('Are you sure you want to delete this item?')) return;
      try {
          if (activeTab === 'blogs') {
              await api.cms.deleteBlog(id);
              setBlogs(prev => prev.filter(b => b.id !== id));
          } else if (activeTab === 'testimonials') {
              await api.cms.deleteTestimonial(id);
              setTestimonials(prev => prev.filter(t => t.id !== id));
          } else if (activeTab === 'home-categories') {
              await api.homeCategories.delete(id);
              setHomeCategories(prev => prev.filter(h => h.id !== id));
          }
      } catch (err: any) {
          alert(err.message || 'Failed to delete');
      }
  };

  const getAddButtonLabel = () => {
      switch(activeTab) {
          case 'blogs': return 'Blog';
          case 'testimonials': return 'Testimonial';
          case 'home-categories': return 'Home Category';
          case 'shop-banners': return 'Shop Banner';
          default: return 'Item';
      }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Website Content</h2>
            <p className="text-gray-500 text-sm mt-1">Manage banners, videos, blogs, and layouts</p>
        </div>
        {(activeTab === 'blogs' || activeTab === 'testimonials' || activeTab === 'home-categories' || activeTab === 'shop-banners') && (
            <button 
                onClick={() => openModal()}
                className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors shadow-sm"
            >
                <Plus size={20} />
                <span>Add {getAddButtonLabel()}</span>
            </button>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-6 overflow-x-auto">
            {[
                {id: 'home-banner', label: 'Home Banner'},
                {id: 'video-banner', label: 'Video Banner'},
                {id: 'shop-banners', label: 'Shop Banners'},
                {id: 'home-categories', label: 'Home Categories'},
                {id: 'blogs', label: 'Blogs'},
                {id: 'testimonials', label: 'Testimonials'}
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

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm border border-red-200">
            {error}
        </div>
      )}

      <div className="space-y-4">
          
          {/* HOME BANNER (Single) */}
          {activeTab === 'home-banner' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                 {loading ? (
                    <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>
                 ) : (
                    <div className="space-y-6">
                         {homeBanner ? (
                             <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden border border-gray-200 group max-w-2xl mx-auto">
                                 <img src={getImageUrl(homeBanner.image)} alt="Home Banner" className="w-full h-full object-cover" />
                                 <button 
                                     onClick={handleHomeBannerDelete}
                                     className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
                                 >
                                     <Trash2 size={20} />
                                 </button>
                             </div>
                         ) : (
                             <div className="aspect-video bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center max-w-2xl mx-auto py-12">
                                 <ImageIcon className="text-gray-300 mb-2" size={48} />
                                 <p className="text-gray-500">No home banner set</p>
                             </div>
                         )}
                         
                         <div className="max-w-md mx-auto">
                             <label className="block text-sm font-medium text-gray-700 mb-2">Upload New Banner (Replaces Current)</label>
                             <div className="flex gap-4">
                                 <input 
                                     type="file" 
                                     accept="image/*"
                                     className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                     onChange={handleHomeBannerUpload}
                                     disabled={uploading}
                                 />
                                 {uploading && <Loader2 className="animate-spin text-indigo-600" size={24} />}
                             </div>
                         </div>
                    </div>
                 )}
              </div>
          )}

          {/* VIDEO BANNER (Single) */}
          {activeTab === 'video-banner' && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                  {loading ? (
                    <div className="flex justify-center py-12"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>
                 ) : (
                     <div className="space-y-6 max-w-3xl mx-auto">
                         <div className="flex gap-4 items-end">
                             <div className="flex-1">
                                 <label className="block text-sm font-medium text-gray-700 mb-1">YouTube Video URL</label>
                                 <div className="relative">
                                     <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                                     <input 
                                         type="url" 
                                         placeholder="https://www.youtube.com/watch?v=..." 
                                         className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500"
                                         value={videoUrlInput}
                                         onChange={e => setVideoUrlInput(e.target.value)}
                                     />
                                 </div>
                             </div>
                             <button 
                                 onClick={handleVideoBannerSave}
                                 disabled={uploading || !videoUrlInput}
                                 className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                             >
                                 {uploading ? 'Saving...' : 'Save Video'}
                             </button>
                         </div>
                         
                         {videoBanner?.youtube_url ? (
                             <div className="relative bg-black aspect-video rounded-xl overflow-hidden shadow-lg">
                                 {/* Simple Embed Display */}
                                 <iframe 
                                     width="100%" 
                                     height="100%" 
                                     src={videoBanner.youtube_url.replace("watch?v=", "embed/")} 
                                     title="YouTube video player" 
                                     frameBorder="0" 
                                     allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                     allowFullScreen
                                 ></iframe>
                                 <button 
                                     onClick={handleVideoBannerDelete}
                                     className="absolute top-4 right-4 bg-red-600 text-white p-2 rounded-full shadow-lg hover:bg-red-700 transition-colors z-10"
                                     title="Remove Video"
                                 >
                                     <Trash2 size={20} />
                                 </button>
                             </div>
                         ) : (
                             <div className="aspect-video bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center">
                                 <PlayCircle className="text-gray-300 mb-2" size={48} />
                                 <p className="text-gray-500">No video banner set</p>
                             </div>
                         )}
                     </div>
                 )}
              </div>
          )}

          {/* SHOP BANNERS (List) */}
          {activeTab === 'shop-banners' && (
               <div className="grid grid-cols-1 gap-6">
                   {loading ? (
                      <div className="py-12 flex justify-center"><Loader2 className="animate-spin text-indigo-600" size={32} /></div>
                  ) : shopBanners.length > 0 ? (
                      shopBanners.map(banner => (
                          <div key={banner.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col md:flex-row">
                              <div className="md:w-1/3 h-48 md:h-auto relative bg-gray-100 border-r border-gray-100">
                                   <img src={getImageUrl(banner.image_left)} className="w-full h-full object-cover" alt="Left" />
                                   <span className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">Left</span>
                              </div>
                              <div className="md:w-1/3 h-48 md:h-auto relative bg-gray-100 border-r border-gray-100">
                                   <img src={getImageUrl(banner.image_right)} className="w-full h-full object-cover" alt="Right" />
                                   <span className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">Right</span>
                              </div>
                              <div className="md:w-1/3 p-6 flex flex-col justify-center">
                                  <h3 className="font-bold text-gray-800 text-lg mb-1">{banner.title}</h3>
                                  <p className="text-gray-500 text-sm mb-3">{banner.description}</p>
                                  <p className="font-semibold text-indigo-600 mb-4">{banner.price_text}</p>
                                  {banner.url && (
                                      <a href={banner.url} target="_blank" rel="noreferrer" className="text-xs text-gray-400 hover:text-indigo-500 flex items-center gap-1 mb-4">
                                          <LinkIcon size={12} /> {banner.url}
                                      </a>
                                  )}
                                  <button 
                                      onClick={() => handleShopBannerDelete(banner.id)}
                                      className="self-start flex items-center gap-2 text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors text-sm font-medium"
                                  >
                                      <Trash2 size={16} /> Delete Banner
                                  </button>
                              </div>
                          </div>
                      ))
                  ) : (
                    <div className="py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                        <p>No shop banners found.</p>
                    </div>
                  )}
               </div>
          )}

          {/* HOME CATEGORIES VIEW */}
          {activeTab === 'home-categories' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {loading ? (
                      <div className="col-span-full py-12 flex justify-center">
                          <Loader2 className="animate-spin text-indigo-600" size={32} />
                      </div>
                  ) : homeCategories.length > 0 ? (
                      homeCategories.map(cat => (
                          <div key={cat.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden group">
                               <div className="aspect-[3/2] relative bg-gray-100">
                                  {cat.image ? (
                                      <img src={getImageUrl(cat.image)} alt={cat.title} className="w-full h-full object-cover" />
                                  ) : (
                                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                                          <ImageIcon size={48} />
                                      </div>
                                  )}
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100 gap-2">
                                     <button 
                                        onClick={() => openModal(cat)}
                                        className="bg-white text-gray-700 p-2 rounded-full hover:bg-indigo-50 hover:text-indigo-600 transition-transform hover:scale-110 shadow-lg"
                                     >
                                        <Edit size={20} />
                                     </button>
                                     <button 
                                        onClick={() => handleDeleteItem(cat.id)}
                                        className="bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition-transform hover:scale-110 shadow-lg"
                                     >
                                        <Trash2 size={20} />
                                     </button>
                                </div>
                               </div>
                               <div className="p-4">
                                   <div className="flex justify-between items-start mb-2">
                                       <h3 className="font-bold text-gray-800">{cat.title || cat.name}</h3>
                                       {cat.price && <span className="text-sm font-semibold text-indigo-600">{cat.price}</span>}
                                   </div>
                                   {cat.subtitle && <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">{cat.subtitle}</p>}
                                   {cat.description && <p className="text-sm text-gray-600 line-clamp-2 mb-3">{cat.description}</p>}
                                   {cat.url && (
                                       <a href={cat.url} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline flex items-center gap-1">
                                           <LinkIcon size={12} /> {cat.url}
                                       </a>
                                   )}
                               </div>
                          </div>
                      ))
                  ) : (
                    <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                        <p>No home categories found.</p>
                    </div>
                  )}
              </div>
          )}

          {/* BLOGS VIEW */}
          {activeTab === 'blogs' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {loading ? (
                      <div className="col-span-full py-12 flex justify-center">
                          <Loader2 className="animate-spin text-indigo-600" size={32} />
                      </div>
                  ) : blogs.length > 0 ? (
                      blogs.map(blog => (
                          <div key={blog.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                              <div className="aspect-video relative bg-gray-100">
                                  {blog.image ? (
                                      <img src={getImageUrl(blog.image)} alt={blog.title} className="w-full h-full object-cover" />
                                  ) : (
                                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                                          <ImageIcon size={48} />
                                      </div>
                                  )}
                              </div>
                              <div className="p-4 flex-1 flex flex-col">
                                  <h3 className="font-bold text-gray-800 line-clamp-2 mb-2">{blog.title}</h3>
                                  <p className="text-sm text-gray-600 line-clamp-3 flex-1 mb-4">{blog.content}</p>
                                  <div className="flex justify-end items-center pt-3 border-t border-gray-100">
                                      <div className="flex gap-2">
                                          <button onClick={() => openModal(blog)} className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"><Edit size={16} /></button>
                                          <button onClick={() => handleDeleteItem(blog.id)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      ))
                  ) : (
                    <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                        <p>No blogs found.</p>
                    </div>
                  )}
              </div>
          )}

          {/* TESTIMONIALS VIEW */}
          {activeTab === 'testimonials' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {loading ? (
                      <div className="col-span-full py-12 flex justify-center">
                          <Loader2 className="animate-spin text-indigo-600" size={32} />
                      </div>
                  ) : testimonials.length > 0 ? (
                      testimonials.map(testimonial => (
                          <div key={testimonial.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex gap-4">
                              <div className="flex-shrink-0">
                                  {testimonial.image ? (
                                      <img src={getImageUrl(testimonial.image)} alt={testimonial.name} className="w-16 h-16 rounded-full object-cover border border-gray-100" />
                                  ) : (
                                      <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xl">
                                          {testimonial.name[0]}
                                      </div>
                                  )}
                              </div>
                              <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                      <div>
                                          <h3 className="font-bold text-gray-800">{testimonial.name}</h3>
                                          {testimonial.title && <p className="text-sm text-indigo-600 font-medium">{testimonial.title}</p>}
                                          {testimonial.rating && (
                                              <div className="text-yellow-500 text-xs mt-1">
                                                  {'★'.repeat(testimonial.rating)}{'☆'.repeat(5 - testimonial.rating)}
                                              </div>
                                          )}
                                      </div>
                                      <div className="flex gap-1">
                                          <button onClick={() => openModal(testimonial)} className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"><Edit size={16} /></button>
                                          <button onClick={() => handleDeleteItem(testimonial.id)} className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"><Trash2 size={16} /></button>
                                      </div>
                                  </div>
                                  <p className="text-gray-600 text-sm mt-3 italic">"{testimonial.text}"</p>
                              </div>
                          </div>
                      ))
                  ) : (
                    <div className="col-span-full py-12 text-center text-gray-500 bg-white rounded-xl border border-dashed border-gray-200">
                        <p>No testimonials found.</p>
                    </div>
                  )}
              </div>
          )}
      </div>

      {/* MODAL */}
      {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
              <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto">
                  <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                      <h3 className="font-semibold text-lg text-gray-800">
                          {editItem ? 'Edit' : 'Add'} {getAddButtonLabel()}
                      </h3>
                      <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                          <X size={20} />
                      </button>
                  </div>
                  
                  <form onSubmit={handleModalSubmit} className="p-6 space-y-4">
                      
                      {/* Title Field (Common) */}
                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                              {activeTab === 'testimonials' ? 'Review Title' : 'Title'}
                          </label>
                          <input 
                              type="text" 
                              required={activeTab !== 'home-categories'}
                              className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                              value={modalFormData.title}
                              onChange={e => setModalFormData({...modalFormData, title: e.target.value})}
                          />
                      </div>

                      {/* Name & Rating for Testimonial */}
                      {activeTab === 'testimonials' && (
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
                                  <input 
                                      type="text" 
                                      required
                                      className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                      value={modalFormData.name}
                                      onChange={e => setModalFormData({...modalFormData, name: e.target.value})}
                                  />
                              </div>
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
                                  <select 
                                      className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                      value={modalFormData.rating}
                                      onChange={e => setModalFormData({...modalFormData, rating: e.target.value})}
                                  >
                                      <option value="5">5 Stars</option>
                                      <option value="4">4 Stars</option>
                                      <option value="3">3 Stars</option>
                                      <option value="2">2 Stars</option>
                                      <option value="1">1 Star</option>
                                  </select>
                              </div>
                          </div>
                      )}

                      {/* Subtitle / Role / Description */}
                      {(activeTab === 'home-categories' || activeTab === 'shop-banners') && (
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                  {activeTab === 'shop-banners' ? 'Description' : 'Subtitle'}
                              </label>
                              <input 
                                  type="text" 
                                  className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                  value={modalFormData.subtitle}
                                  onChange={e => setModalFormData({...modalFormData, subtitle: e.target.value})}
                              />
                          </div>
                      )}

                      {/* Specific Home Category Fields */}
                      {activeTab === 'home-categories' && (
                          <>
                             <div className="grid grid-cols-2 gap-4">
                                 <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Price Text</label>
                                    <input 
                                        type="text" 
                                        className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        value={modalFormData.price}
                                        onChange={e => setModalFormData({...modalFormData, price: e.target.value})}
                                        placeholder="e.g. From $99"
                                    />
                                 </div>
                                 <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Internal Name</label>
                                    <input 
                                        type="text" 
                                        className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                        value={modalFormData.name}
                                        onChange={e => setModalFormData({...modalFormData, name: e.target.value})}
                                    />
                                 </div>
                             </div>
                          </>
                      )}

                      {/* Shop Banner Fields */}
                      {activeTab === 'shop-banners' && (
                          <>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Price Text</label>
                                <input 
                                    type="text" 
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={modalFormData.price}
                                    onChange={e => setModalFormData({...modalFormData, price: e.target.value})}
                                    placeholder="e.g. Starting from $199"
                                    required
                                />
                             </div>
                             {/* Images for Shop Banner */}
                             <div className="grid grid-cols-2 gap-4">
                                 <div>
                                     <label className="block text-sm font-medium text-gray-700 mb-1">Left Image</label>
                                     <input 
                                        type="file" 
                                        accept="image/*"
                                        className="block w-full text-xs text-gray-500"
                                        onChange={e => e.target.files && setModalImage(e.target.files[0])}
                                        required
                                     />
                                 </div>
                                 <div>
                                     <label className="block text-sm font-medium text-gray-700 mb-1">Right Image</label>
                                     <input 
                                        type="file" 
                                        accept="image/*"
                                        className="block w-full text-xs text-gray-500"
                                        onChange={e => e.target.files && setModalImageRight(e.target.files[0])}
                                        required
                                     />
                                 </div>
                             </div>
                          </>
                      )}

                      {/* URL (Common for Shop Banner & Home Cat) */}
                      {(activeTab === 'home-categories' || activeTab === 'shop-banners') && (
                          <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Link URL</label>
                                <input 
                                    type="url" 
                                    className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                    value={modalFormData.url}
                                    onChange={e => setModalFormData({...modalFormData, url: e.target.value})}
                                />
                         </div>
                      )}

                      {/* Content / Description (Blog/Testimonial/HomeCat) */}
                      {(activeTab === 'blogs' || activeTab === 'testimonials' || activeTab === 'home-categories') && (
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                  {activeTab === 'testimonials' ? 'Testimonial Text' : activeTab === 'home-categories' ? 'Description' : 'Content'}
                              </label>
                              <textarea 
                                  required={activeTab !== 'home-categories'}
                                  rows={activeTab === 'blogs' ? 6 : 3}
                                  className="w-full rounded-lg border-gray-300 border px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500"
                                  value={modalFormData.content}
                                  onChange={e => setModalFormData({...modalFormData, content: e.target.value})}
                              />
                          </div>
                      )}

                      {/* Standard Single Image Upload (Blog/Testimonial/HomeCat) */}
                      {activeTab !== 'shop-banners' && (
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">
                                  {activeTab === 'testimonials' ? 'Customer Photo' : 'Featured Image'}
                              </label>
                              <div className="flex items-center gap-4">
                                  {editItem && (editItem as any).image && !modalImage && (
                                      <img src={getImageUrl((editItem as any).image)} alt="Current" className="h-12 w-12 rounded object-cover border" />
                                  )}
                                  <input 
                                      type="file" 
                                      accept="image/*"
                                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                      onChange={e => e.target.files && setModalImage(e.target.files[0])}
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

export default CMS;