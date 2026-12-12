import React, { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { OrderAddress, Order } from '../types';
import {
  Search,
  Loader2,
  Mail,
  Phone,
  Eye,
  X,
  Filter,
  ShoppingBag,
  Calendar,
  CreditCard
} from 'lucide-react';

interface CustomerProfile extends OrderAddress {
  type: 'Customer' | 'Abandoned';
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string;
  orders: Order[]; // Keep track of all orders for this customer
  hasPaid: boolean;
}

const Customers: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] =
    useState<'all' | 'Customer' | 'Abandoned'>('all');
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerProfile | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const orders = await api.orders.list();
      const map = new Map<string, CustomerProfile>();

      orders.forEach(order => {
        if (!order.address) return;

        const email = order.address.email;
        const isPaid = order.payment_status === 'completed';
        const amount = Number(order.total_amount);
        const createdAt = order.created_at;

        const existing = map.get(email);

        if (existing) {
          existing.totalOrders += 1;
          existing.orders.push(order);

          if (isPaid) {
            existing.totalSpent += amount;
            existing.hasPaid = true;
          }

          if (new Date(createdAt) > new Date(existing.lastOrderDate)) {
            existing.lastOrderDate = createdAt;
            // Update address details to latest
            Object.assign(existing, { 
                ...order.address, 
                // Preserve stats
                type: existing.type, 
                totalOrders: existing.totalOrders, 
                totalSpent: existing.totalSpent, 
                lastOrderDate: existing.lastOrderDate,
                orders: existing.orders,
                hasPaid: existing.hasPaid
            });
          }
        } else {
          map.set(email, {
            ...order.address,
            type: isPaid ? 'Customer' : 'Abandoned',
            totalOrders: 1,
            totalSpent: isPaid ? amount : 0,
            lastOrderDate: createdAt,
            orders: [order],
            hasPaid: isPaid
          });
        }
      });

      const customerArray = Array.from(map.values()).map(c => ({
        ...c,
        type: c.hasPaid ? 'Customer' : 'Abandoned'
      })) as CustomerProfile[];

      setCustomers(
        customerArray.sort(
          (a, b) =>
            new Date(b.lastOrderDate).getTime() -
            new Date(a.lastOrderDate).getTime()
        )
      );
    } catch (err) {
      console.error('Failed to load customers', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchesSearch =
        c.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.last_name.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType =
        typeFilter === 'all' || c.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [customers, searchTerm, typeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Customers</h2>
        <p className="text-sm text-gray-500">
          Paid customers and abandoned checkouts
        </p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b flex flex-col sm:flex-row gap-4 justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search name or email"
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="relative w-full sm:w-60">
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value as any)}
              className="w-full py-2 pl-4 pr-10 border rounded-lg"
            >
              <option value="all">All</option>
              <option value="Customer">Customers</option>
              <option value="Abandoned">Abandoned</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="h-60 flex items-center justify-center">
              <Loader2 className="animate-spin text-indigo-600" size={30} />
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-sm font-semibold">Customer</th>
                  <th className="px-6 py-3 text-sm font-semibold">Contact</th>
                  <th className="px-6 py-3 text-sm font-semibold">Status</th>
                  <th className="px-6 py-3 text-sm font-semibold">Spent</th>
                  <th className="px-6 py-3 text-sm font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredCustomers.map((c, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium">
                        {c.first_name} {c.last_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        Last active: {new Date(c.lastOrderDate).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm space-y-1">
                      <div className="flex gap-2"><Mail size={14} /> {c.email}</div>
                      <div className="flex gap-2"><Phone size={14} /> {c.phone}</div>
                    </td>

                    <td className="px-6 py-4">
                      {c.type === 'Customer' ? (
                        <span className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded-full">
                          Customer
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs bg-orange-100 text-orange-700 rounded-full">
                          Abandoned
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 font-semibold">
                      ₹{c.totalSpent.toLocaleString()}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setSelectedCustomer(c)}
                        className="p-2 rounded-full hover:bg-indigo-50 text-gray-500 hover:text-indigo-600"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-500">
                      No customers found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-5 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-lg text-gray-800">Customer Profile</h3>
              <button onClick={() => setSelectedCustomer(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
               <div className="flex flex-col md:flex-row gap-8 mb-8">
                  {/* Avatar / Initials */}
                  <div className="flex-shrink-0">
                      <div className="h-20 w-20 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-2xl">
                          {selectedCustomer.first_name[0]}{selectedCustomer.last_name[0]}
                      </div>
                  </div>
                  
                  {/* Main Info */}
                  <div className="flex-1 space-y-3">
                      <div>
                          <h2 className="text-xl font-bold text-gray-900">{selectedCustomer.first_name} {selectedCustomer.last_name}</h2>
                          <p className="text-gray-500 text-sm flex items-center gap-1 mt-1">
                              <Mail size={14} /> {selectedCustomer.email}
                          </p>
                          <p className="text-gray-500 text-sm flex items-center gap-1 mt-1">
                              <Phone size={14} /> {selectedCustomer.phone}
                          </p>
                      </div>
                      <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                           {selectedCustomer.address_line1}, {selectedCustomer.address_line2 ? selectedCustomer.address_line2 + ',' : ''} {selectedCustomer.city}, {selectedCustomer.state}, {selectedCustomer.postal_code}, {selectedCustomer.country}
                      </div>
                  </div>
               </div>

               {/* Stats Grid */}
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                   <div className="p-4 bg-gray-50 rounded-lg text-center border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Total Spent</p>
                       <p className="font-bold text-indigo-600 text-lg">₹{selectedCustomer.totalSpent.toLocaleString()}</p>
                   </div>
                   <div className="p-4 bg-gray-50 rounded-lg text-center border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Orders</p>
                       <p className="font-bold text-gray-800 text-lg">{selectedCustomer.totalOrders}</p>
                   </div>
                   <div className="p-4 bg-gray-50 rounded-lg text-center border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Avg. Order</p>
                       <p className="font-bold text-gray-800 text-lg">
                           ₹{selectedCustomer.totalOrders > 0 
                               ? Math.round(selectedCustomer.totalSpent / selectedCustomer.totalOrders).toLocaleString() 
                               : 0}
                       </p>
                   </div>
                   <div className="p-4 bg-gray-50 rounded-lg text-center border border-gray-100">
                       <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Last Active</p>
                       <p className="font-bold text-gray-800 text-sm mt-1">
                           {new Date(selectedCustomer.lastOrderDate).toLocaleDateString()}
                       </p>
                   </div>
               </div>

               {/* Recent Orders */}
               <div>
                   <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                       <ShoppingBag size={18} /> Recent Orders
                   </h4>
                   <div className="border rounded-lg overflow-hidden">
                       <table className="w-full text-left text-sm">
                           <thead className="bg-gray-50 border-b">
                               <tr>
                                   <th className="px-4 py-2 font-medium text-gray-600">Order ID</th>
                                   <th className="px-4 py-2 font-medium text-gray-600">Date</th>
                                   <th className="px-4 py-2 font-medium text-gray-600">Status</th>
                                   <th className="px-4 py-2 font-medium text-gray-600 text-right">Amount</th>
                               </tr>
                           </thead>
                           <tbody className="divide-y">
                               {selectedCustomer.orders.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5).map(order => (
                                   <tr key={order.id} className="hover:bg-gray-50">
                                       <td className="px-4 py-3 font-medium text-indigo-600">#{order.order_id || order.id}</td>
                                       <td className="px-4 py-3 text-gray-600">{new Date(order.created_at).toLocaleDateString()}</td>
                                       <td className="px-4 py-3">
                                            <span className={`px-2 py-0.5 rounded text-xs border ${
                                                order.payment_status === 'completed' 
                                                ? 'bg-green-50 text-green-700 border-green-200' 
                                                : 'bg-yellow-50 text-yellow-700 border-yellow-200'
                                            }`}>
                                                {order.payment_status}
                                            </span>
                                       </td>
                                       <td className="px-4 py-3 text-right font-medium">₹{Number(order.total_amount).toLocaleString()}</td>
                                   </tr>
                               ))}
                           </tbody>
                       </table>
                   </div>
               </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;