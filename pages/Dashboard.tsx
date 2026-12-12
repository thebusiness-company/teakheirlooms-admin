import React, { useEffect, useState, useRef } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'
import {
  DollarSign,
  ShoppingBag,
  Users,
  Activity,
  Clock,
  Package,
  AlertCircle,
} from 'lucide-react'
import { api } from '../services/api'
import { Order, Product } from '../types'

const StatCard = ({ title, value, change, icon: Icon, color, loading }: any) => (
  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900 mt-1">
          {loading ? (
            <div className="h-8 w-24 bg-gray-200 animate-pulse rounded" />
          ) : (
            value
          )}
        </h3>
      </div>
      <div className={`p-3 rounded-full ${color} bg-opacity-10`}>
        <Icon className={color.replace('bg-', 'text-')} size={24} />
      </div>
    </div>
    <div className="mt-4 flex items-center text-sm">
      <span
        className={
          change >= 0
            ? 'text-green-500 font-medium'
            : 'text-red-500 font-medium'
        }
      >
        {change > 0 ? '+' : ''}
        {change}%
      </span>
      <span className="text-gray-400 ml-2">from last month</span>
    </div>
  </div>
)

interface ActivityItem {
  id: string
  type: 'order' | 'product'
  date: Date
  title: string
  subtitle: string
  amount?: string
  status?: string
  icon?: any
  color?: string
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    products: 0,
    orders: 0,
    customers: 0,
    abandonedOrders: 0,
    revenue: 0,
    averageOrderValue: 0,
  })

  const [chartData, setChartData] = useState<any[]>([])
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const isFirstLoad = useRef(true)

  const fetchStats = async () => {
    try {
      const [productsData, ordersData] = await Promise.all([
        api.products.list().catch(() => [] as Product[]),
        api.orders.list().catch(() => [] as Order[]),
      ])

      const paidOrders = ordersData.filter(
        (o) => o.payment_status === 'completed'
      )


      const averageOrderValue = paidOrders.length
        ? paidOrders.reduce((sum,order) => sum + Number(order.total_amount),0) / paidOrders.length: 0;

      const totalRevenue = paidOrders.reduce(
        (sum, order) => sum + Number(order.total_amount),
        0
      )

      const uniqueCustomers = new Set<string>()
      const monthlyStats: Record<
        string,
        { date: Date; sales: number; orders: number }
      > = {}

      const activities: ActivityItem[] = []

      // -------------------------
      // PAID ORDERS → CHARTS ONLY
      // -------------------------
      paidOrders.forEach((order) => {
        const date = new Date(order.created_at)
        const key = `${date.getFullYear()}-${String(
          date.getMonth() + 1
        ).padStart(2, '0')}`

        if (!monthlyStats[key]) {
          monthlyStats[key] = { date, sales: 0, orders: 0 }
        }

        monthlyStats[key].orders += 1
        monthlyStats[key].sales += Number(order.total_amount)

        if (order.address?.email) {
          uniqueCustomers.add(order.address.email)
        }
      })

      // -------------------------
      // ALL ORDERS → ACTIVITY
      // -------------------------
      ordersData.forEach((order) => {
        activities.push({
          id: `order-${order.id}`,
          type: 'order',
          date: new Date(order.created_at),
          title: `Order #${order.order_id || order.id}`,
          subtitle: order.address
            ? `${order.address.first_name} ${order.address.last_name}`
            : 'Guest User',
          amount: `₹${Number(order.total_amount).toLocaleString()}`,
          status: order.payment_status,
          icon: ShoppingBag,
          color: 'text-blue-600 bg-blue-100',
        })
      })

      // -------------------------
      // PRODUCTS → ACTIVITY
      // -------------------------
      productsData.forEach((product) => {
        activities.push({
          id: `product-${product.id}`,
          type: 'product',
          date: new Date(product.created_at),
          title: 'New Product Added',
          subtitle: product.name,
          amount: `₹${product.price.toLocaleString()}`,
          status: product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock',
          icon: Package,
          color: 'text-emerald-600 bg-emerald-100',
        })
      })

      const formattedChartData = Object.values(monthlyStats)
        .sort((a, b) => a.date.getTime() - b.date.getTime())
        .map((item) => ({
          name: item.date.toLocaleString('default', { month: 'short' }),
          sales: item.sales,
          orders: item.orders,
        }))

      if (formattedChartData.length === 0) {
        const today = new Date()
        formattedChartData.push({
          name: today.toLocaleString('default', { month: 'short' }),
          sales: 0,
          orders: 0,
        })
      }

      setChartData(formattedChartData)
      setRecentActivities(
        activities
          .sort((a, b) => b.date.getTime() - a.date.getTime())
          .slice(0, 8)
      )

      setStats({
        products: productsData.length,
        orders: paidOrders.length,
        abandonedOrders: ordersData.length - paidOrders.length,
        customers: uniqueCustomers.size,
        revenue: totalRevenue,
        averageOrderValue: averageOrderValue,
      })
    } catch (err) {
      console.error('Dashboard fetch failed', err)
    } finally {
      if (isFirstLoad.current) {
        setLoading(false)
        isFirstLoad.current = false
      }
    }
  }

  useEffect(() => {
    fetchStats()
    const interval = setInterval(fetchStats, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Revenue" 
          value={`₹${stats.revenue.toLocaleString()}`} 
          change={12.5} 
          icon={DollarSign} 
          color="bg-indigo-500"
          loading={loading}
        />
        <StatCard 
          title="Average Order Value" 
          value={`₹${stats.averageOrderValue.toLocaleString()}`} 
          change={12.5} 
          icon={DollarSign} 
          color="bg-indigo-500"
          loading={loading}
        />
        <StatCard 
          title="Orders" 
          value={stats.orders.toLocaleString()} 
          change={-2.4} 
          icon={ShoppingBag} 
          color="bg-blue-500"
          loading={loading}
        />
        <StatCard 
          title="Abandoned Orders" 
          value={stats.abandonedOrders.toLocaleString()} 
          change={-2.4} 
          icon={ShoppingBag} 
          color="bg-blue-500"
          loading={loading}
        />
        <StatCard 
          title="Active Customers" 
          value={stats.customers.toLocaleString()} 
          change={8.2} 
          icon={Users} 
          color="bg-orange-500"
          loading={loading} 
        />
        <StatCard 
          title="Products" 
          value={stats.products.toLocaleString()} 
          change={0} 
          icon={Activity} 
          color="bg-emerald-500"
          loading={loading} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts Section (Takes 2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Revenue Overview</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Revenue']}
                    />
                    <Line 
                        type="monotone" 
                        dataKey="sales" 
                        stroke="#6366f1" 
                        strokeWidth={3} 
                        dot={{ fill: '#6366f1', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4">Orders Trend</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip 
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        cursor={{fill: '#f8fafc'}}
                    />
                    <Bar dataKey="orders" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
        </div>

        {/* Recent Activity (Takes 1 column on large screens) */}
        <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 h-full flex flex-col">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Clock size={20} className="text-gray-500" />
                        Recent Activity
                    </h3>
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-50 text-green-700 text-xs font-medium">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        Live
                    </div>
                </div>
                <div className="p-6 flex-1 overflow-y-auto max-h-[800px]">
                    {recentActivities.length > 0 ? (
                        <div className="space-y-8 relative">
                             {/* Vertical line */}
                            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-100"></div>
                            
                            {recentActivities.map((item, index) => (
                                <div key={item.id} className="relative pl-10">
                                    {/* Dot */}
                                    <div className={`absolute left-2 top-1 h-4 w-4 rounded-full border-2 border-white shadow-sm z-10 ${
                                        item.type === 'order' ? 'bg-blue-500' : 'bg-emerald-500'
                                    }`}></div>
                                    
                                    <div className="flex flex-col gap-1">
                                        <div className="flex justify-between items-start">
                                            <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                                            <span className="text-xs text-gray-400 whitespace-nowrap">
                                                {item.date.toLocaleDateString()}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-600">{item.subtitle}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-sm font-medium text-gray-900">{item.amount}</span>
                                            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                                item.status === 'completed' || item.status === 'In Stock' 
                                                    ? 'bg-green-50 text-green-700 border-green-200'
                                                    : 'bg-gray-50 text-gray-600 border-gray-200'
                                            }`}>
                                                {item.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-48 text-gray-400">
                            <AlertCircle size={32} className="mb-2 opacity-50" />
                            <p>No recent activity</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;