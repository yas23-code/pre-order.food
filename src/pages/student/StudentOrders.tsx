import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, ClipboardList, MapPin, Clock } from 'lucide-react';
import { Order } from '@/lib/types';
import { format } from 'date-fns';

const statusConfig = {
  pending: {
    label: 'pending',
    className: 'bg-red-500 text-white hover:bg-red-600',
  },
  ready: {
    label: 'ready',
    className: 'bg-green-500 text-white hover:bg-green-600',
  },
  completed: {
    label: 'completed',
    className: 'bg-gray-500 text-white hover:bg-gray-600',
  },
};

export default function StudentOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [canteenFilter, setCanteenFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');

  useEffect(() => {
    if (!user) return;

    const fetchOrders = async () => {
      const { data: ordersData, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*),
          canteens (*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching orders:', error);
      } else {
        const formattedOrders: Order[] = (ordersData || []).map(order => ({
          id: order.id,
          user_id: order.user_id,
          canteen_id: order.canteen_id,
          total: order.total,
          status: order.status,
          pickup_code: order.pickup_code,
          payment_status: (order as { payment_status?: string }).payment_status,
          created_at: order.created_at,
          updated_at: order.updated_at,
          items: order.order_items,
          canteen: order.canteens,
        }));
        setOrders(formattedOrders);
      }
      setIsLoading(false);
    };

    fetchOrders();

    // Set up realtime subscription for order updates
    const channel = supabase
      .channel('student-orders')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          setOrders(prev => 
            prev.map(order => 
              order.id === payload.new.id 
                ? { ...order, status: payload.new.status as Order['status'] }
                : order
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Get unique canteens for filter dropdown
  const canteens = useMemo(() => {
    const uniqueCanteens = new Map();
    orders.forEach(order => {
      if (order.canteen) {
        uniqueCanteens.set(order.canteen.id, order.canteen.name);
      }
    });
    return Array.from(uniqueCanteens, ([id, name]) => ({ id, name }));
  }, [orders]);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // Status filter
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }
      
      // Canteen filter
      if (canteenFilter !== 'all' && order.canteen_id !== canteenFilter) {
        return false;
      }
      
      // Date filter
      if (dateFilter) {
        const orderDate = format(new Date(order.created_at), 'yyyy-MM-dd');
        if (orderDate !== dateFilter) {
          return false;
        }
      }
      
      return true;
    });
  }, [orders, statusFilter, canteenFilter, dateFilter]);

  const resetFilters = () => {
    setStatusFilter('all');
    setCanteenFilter('all');
    setDateFilter('');
  };

  const formatOrderDate = (dateString: string) => {
    return format(new Date(dateString), "MMMM do, yyyy h:mm a");
  };

  return (
    <div className="min-h-screen bg-mcd-cream">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-mcd-cream border-b border-mcd-border shadow-card">
        <div className="container mx-auto px-4 h-[72px] md:h-24 flex items-center">
          <Link 
            to="/student/dashboard"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-mcd-red transition-colors font-medium"
          >
            <ArrowLeft className="h-4 w-4 text-mcd-red" />
            <span className="hidden sm:inline">Back to Dashboard</span>
          </Link>
          <h1 className="flex-1 text-center text-lg md:text-xl font-bold">Order History</h1>
          <div className="w-10 md:w-32" />
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-4 md:py-6 max-w-4xl">

        {/* Filters Card */}
        <div className="bg-white rounded-2xl shadow-card border border-mcd-border p-6 mb-6">
          <h2 className="text-xl font-bold text-foreground mb-1">Filters</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Filter orders by status, canteen, or date
          </p>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Status
              </label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full bg-mcd-selected border-mcd-border">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Canteen Filter */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Canteen
              </label>
              <Select value={canteenFilter} onValueChange={setCanteenFilter}>
                <SelectTrigger className="w-full bg-mcd-selected border-mcd-border">
                  <SelectValue placeholder="All Canteens" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Canteens</SelectItem>
                  {canteens.map(canteen => (
                    <SelectItem key={canteen.id} value={canteen.id}>
                      {canteen.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Date Filter */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Date
              </label>
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full bg-mcd-selected border-mcd-border"
              />
            </div>
          </div>
          
          <div className="flex justify-end">
            <Button 
              variant="outline" 
              onClick={resetFilters}
              className="border-mcd-red text-mcd-red hover:bg-mcd-red hover:text-white"
            >
              Reset Filters
            </Button>
          </div>
        </div>

        {/* Orders List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner text="Loading orders..." />
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map((order, index) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl shadow-card border border-mcd-border p-6 animate-fade-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Header with canteen name and status */}
                <div className="flex flex-wrap items-center gap-3 mb-3">
                  <h3 className="text-xl font-bold text-foreground">
                    {order.canteen?.name || 'Unknown Canteen'}
                  </h3>
                  <Badge className={statusConfig[order.status].className}>
                    {statusConfig[order.status].label}
                  </Badge>
                </div>
                
                {/* Location */}
                {order.canteen?.location && (
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <MapPin className="h-4 w-4" />
                    <span className="text-sm">{order.canteen.location}</span>
                  </div>
                )}
                
                {/* Date */}
                <div className="flex items-center gap-2 text-muted-foreground mb-4">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">{formatOrderDate(order.created_at)}</span>
                </div>
                
                {/* Items and Total */}
                <div className="flex flex-col sm:flex-row sm:justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground mb-1">Items:</p>
                    <div className="space-y-0.5">
                      {order.items?.map(item => (
                        <p key={item.id} className="text-sm text-muted-foreground">
                          {item.quantity}x {item.name}
                        </p>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <p className="text-2xl md:text-3xl font-bold text-mcd-red">
                      ₹{Number(order.total).toFixed(2)}
                    </p>
                  </div>
                </div>
                
                {/* Pickup Code - Only show for paid orders */}
                {order.payment_status === 'paid' ? (
                  <div className="mt-4 pt-4 border-t border-mcd-border">
                    <div className="bg-mcd-selected rounded-xl p-4 text-center">
                      <p className="text-sm text-muted-foreground mb-1">Pickup Code</p>
                      <p className="text-2xl md:text-3xl font-bold text-mcd-yellow tracking-wider">
                        {order.pickup_code}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 pt-4 border-t border-mcd-border">
                    <div className="bg-red-50 rounded-xl p-4 text-center">
                      <p className="text-sm text-mcd-red font-medium">
                        Payment pending - Complete payment to see pickup code
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No orders found"
            description={
              statusFilter !== 'all' || canteenFilter !== 'all' || dateFilter
                ? "Try adjusting your filters"
                : "Your orders will appear here"
            }
            action={
              (statusFilter !== 'all' || canteenFilter !== 'all' || dateFilter) && (
                <Button variant="outline" onClick={resetFilters} className="border-mcd-red text-mcd-red hover:bg-mcd-red hover:text-white">
                  Reset Filters
                </Button>
              )
            }
          />
        )}
      </main>
    </div>
  );
}
