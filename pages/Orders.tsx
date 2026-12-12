import React, { useEffect, useMemo, useState } from 'react'
import { api } from '../services/api'
import { Order } from '../types'
import { Eye, Loader2, Calendar, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

type StatusFilter =
  | 'all'
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

const Orders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')

  const navigate = useNavigate()

  useEffect(() => {
    fetchOrders()
  }, [])

  const fetchOrders = async () => {
    try {
      const data = await api.orders.list()
      setOrders(data)
    } catch (error) {
      console.error('Failed to fetch orders', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (id: number, newStatus: string) => {
    setUpdatingId(id)
    try {
      const updatedOrder = await api.orders.updateStatus(id, newStatus)
      setOrders(prev => prev.map(o => (o.id === id ? updatedOrder : o)))
    } catch {
      alert('Failed to update order status')
    } finally {
      setUpdatingId(null)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'delivered':
        return 'bg-green-100 text-green-700 border-green-200'
      case 'processing':
        return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'cancelled':
        return 'bg-red-100 text-red-700 border-red-200'
      case 'shipped':
        return 'bg-purple-100 text-purple-700 border-purple-200'
      default:
        return 'bg-yellow-100 text-yellow-700 border-yellow-200'
    }
  }

  const filtered = useMemo(() => {
    return orders.filter(o =>
      statusFilter === 'all' ? true : o.status === statusFilter
    )
  }, [orders, statusFilter])

  const paidOrders = filtered.filter(
    o => o.payment_status === 'completed'
  )

  const abandonedOrders = filtered.filter(
    o => o.payment_status !== 'completed'
  )

  const renderTable = (data: Order[], title: string) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 border-b bg-gray-50">
        <h3 className="font-semibold text-gray-800">{title}</h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Order ID</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Date</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Customer</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Total</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Payment</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600">Status</th>
              <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {data.map(order => (
              <tr
                key={order.id}
                className="hover:bg-gray-50 cursor-pointer"
                onClick={() => navigate(`/orders/${order.id}`)}
              >
                <td className="px-6 py-4 font-medium text-indigo-600">
                  #{order.order_id || order.id}
                </td>

                <td className="px-6 py-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-gray-400" />
                    {new Date(order.created_at).toLocaleDateString()}
                  </div>
                </td>

                <td className="px-6 py-4 text-sm">
                  {order.address ? (
                    <>
                      <p className="font-medium">
                        {order.address.first_name} {order.address.last_name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {order.address.city}
                      </p>
                    </>
                  ) : (
                    <span className="text-gray-400">N/A</span>
                  )}
                </td>

                <td className="px-6 py-4 font-medium">
                  ₹{Number(order.total_amount).toLocaleString()}
                </td>

                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-1 rounded-md text-xs font-medium border ${
                      order.payment_status === 'completed'
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : 'bg-orange-50 text-orange-700 border-orange-200'
                    }`}
                  >
                    {order.payment_status.toUpperCase()}
                  </span>
                </td>

                <td
                  className="px-6 py-4"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="relative inline-block">
                    <select
                      disabled={updatingId === order.id}
                      value={order.status}
                      onChange={e =>
                        handleStatusUpdate(order.id, e.target.value)
                      }
                      className={`appearance-none pl-3 pr-8 py-1.5 rounded-full text-xs font-bold border w-36 ${getStatusColor(
                        order.status
                      )}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <ChevronDown
                      size={14}
                      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60"
                    />
                  </div>
                </td>

                <td className="px-6 py-4 text-right">
                  <button
                    onClick={e => {
                      e.stopPropagation()
                      navigate(`/orders/${order.id}`)
                    }}
                    className="p-2 rounded-full hover:bg-indigo-50 text-gray-400 hover:text-indigo-600"
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}

            {data.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-gray-500"
                >
                  No records found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600" size={32} />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header + Status Filter */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Orders</h2>
          <p className="text-sm text-gray-500">
            Paid orders and abandoned carts
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as StatusFilter)}
          className="border rounded-lg px-4 py-2"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {renderTable(paidOrders, 'Orders')}
      {renderTable(abandonedOrders, 'Abandoned Carts')}
    </div>
  )
}

export default Orders
