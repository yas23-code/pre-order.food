import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { VendorOrderCard } from '@/components/VendorOrderCard';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { ClipboardList, Clock, CheckCircle, Package, Plus, LogOut, UtensilsCrossed } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';

interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: string;
  user_id: string;
  canteen_id: string;
  total: number;
  status: 'pending' | 'ready' | 'completed';
  pickup_code: string;
  payment_status?: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

interface Canteen {
  id: string;
  name: string;
  location: string;
  is_open: boolean;
}

interface CustomerProfile {
  id: string;
  name: string;
}

type TabType = 'pending' | 'ready' | 'completed';

export default function VendorDashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [orders, setOrders] = useState<Order[]>([]);
  const [canteen, setCanteen] = useState<Canteen | null>(null);
  const [customers, setCustomers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [pickupCode, setPickupCode] = useState('');
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      // First get the vendor's canteen
      const { data: canteenData } = await supabase
        .from('canteens')
        .select('id, name, location, is_open')
        .eq('vendor_id', user.id)
        .maybeSingle();
      
      if (!canteenData) {
        setIsLoading(false);
        return;
      }

      setCanteen(canteenData);

      // Fetch orders for this canteen
      const { data: ordersData, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (*)
        `)
        .eq('canteen_id', canteenData.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching orders:', error);
      } else {
        const formattedOrders = (ordersData || []).map(order => ({
          ...order,
          items: order.order_items,
        }));
        setOrders(formattedOrders);

        // Fetch customer names
        const userIds = [...new Set(formattedOrders.map(o => o.user_id))];
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, name')
            .in('id', userIds);
          
          if (profiles) {
            const customerMap: Record<string, string> = {};
            profiles.forEach((p: CustomerProfile) => {
              customerMap[p.id] = p.name;
            });
            setCustomers(customerMap);
          }
        }
      }
      setIsLoading(false);
    };

    fetchData();
  }, [user]);

  // Set up realtime subscription
  useEffect(() => {
    if (!canteen?.id) return;

    const channel = supabase
      .channel('vendor-orders')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `canteen_id=eq.${canteen.id}`,
        },
        async (payload) => {
          // Fetch the complete order with items
          const { data } = await supabase
            .from('orders')
            .select(`*, order_items (*)`)
            .eq('id', payload.new.id)
            .single();
          
          if (data) {
            setOrders(prev => [{ ...data, items: data.order_items }, ...prev]);
            
            // Fetch customer name if not already in cache
            if (!customers[data.user_id]) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('id, name')
                .eq('id', data.user_id)
                .single();
              
              if (profile) {
                setCustomers(prev => ({ ...prev, [profile.id]: profile.name }));
              }
            }
            
            toast.info('New order received!');
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `canteen_id=eq.${canteen.id}`,
        },
        (payload) => {
          setOrders(prev => 
            prev.map(order => 
              order.id === payload.new.id 
                ? { ...order, ...payload.new }
                : order
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [canteen?.id, customers]);

  const handleMarkReady = async (orderId: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'ready' })
      .eq('id', orderId);
    
    if (error) {
      toast.error('Failed to update order');
    } else {
      toast.success('Order marked as ready!');
    }
  };

  const handleMarkCompleted = async (orderId: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'completed' })
      .eq('id', orderId);
    
    if (error) {
      toast.error('Failed to update order');
    } else {
      toast.success('Order completed!');
    }
  };

  const handleToggleOpen = async () => {
    if (!canteen) return;
    
    const newStatus = !canteen.is_open;
    const { error } = await supabase
      .from('canteens')
      .update({ is_open: newStatus })
      .eq('id', canteen.id);
    
    if (error) {
      toast.error('Failed to update canteen status');
    } else {
      setCanteen({ ...canteen, is_open: newStatus });
      toast.success(newStatus ? 'Canteen is now open!' : 'Canteen is now closed');
    }
  };

  const handleCompleteByCode = async () => {
    if (!pickupCode.trim()) {
      toast.error('Please enter a pickup code');
      return;
    }

    const order = orders.find(o => o.pickup_code === pickupCode.trim() && o.status === 'ready');
    if (!order) {
      toast.error('No ready order found with this pickup code');
      return;
    }

    await handleMarkCompleted(order.id);
    setPickupCode('');
  };

  // Only show orders that are paid
  const paidOrders = orders.filter(o => o.payment_status === 'paid');
  const pendingOrders = paidOrders.filter(o => o.status === 'pending');
  const readyOrders = paidOrders.filter(o => o.status === 'ready');
  const completedOrders = paidOrders.filter(o => o.status === 'completed');

  const getFilteredOrders = () => {
    switch (activeTab) {
      case 'pending': return pendingOrders;
      case 'ready': return readyOrders;
      case 'completed': return completedOrders;
      default: return [];
    }
  };

  const tabs = [
    { key: 'pending' as TabType, label: 'Pending', count: pendingOrders.length, icon: Clock },
    { key: 'ready' as TabType, label: 'Ready', count: readyOrders.length, icon: Package },
    { key: 'completed' as TabType, label: 'Completed', count: completedOrders.length, icon: CheckCircle },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-mcd-cream">
        <div className="page-container flex justify-center py-12">
          <LoadingSpinner text="Loading orders..." />
        </div>
      </div>
    );
  }

  if (!canteen) {
    return (
      <div className="min-h-screen bg-mcd-cream">
        <div className="page-container">
          <EmptyState
            icon={ClipboardList}
            title="No canteen registered"
            description="Please register your canteen first to start receiving orders"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mcd-cream">
      {/* Custom Vendor Header */}
      <header className="sticky top-0 z-50 bg-mcd-cream border-b border-mcd-border shadow-card">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="bg-mcd-selected p-2 rounded-lg shrink-0">
                <UtensilsCrossed className="h-5 w-5 md:h-6 md:w-6 text-mcd-red" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base md:text-xl font-bold font-poppins text-mcd-text truncate">{canteen.name}</h1>
                <p className="text-xs md:text-sm text-mcd-text/70 truncate">{canteen.location}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 md:gap-4 shrink-0">
              <div className="flex items-center gap-1 md:gap-2">
                <span className={`text-xs md:text-sm font-medium ${canteen.is_open ? 'text-green-600' : 'text-mcd-red'}`}>
                  {canteen.is_open ? 'Open' : 'Closed'}
                </span>
                <Switch 
                  checked={canteen.is_open} 
                  onCheckedChange={handleToggleOpen}
                />
              </div>
              <Button asChild className="hidden md:flex bg-mcd-yellow hover:bg-mcd-yellow/90 text-mcd-text font-bold border-0">
                <Link to="/vendor/menu">
                  <Plus className="h-4 w-4 mr-2" />
                  Manage Menu
                </Link>
              </Button>
              <Button asChild size="icon" className="md:hidden bg-mcd-yellow hover:bg-mcd-yellow/90 text-mcd-text">
                <Link to="/vendor/menu">
                  <Plus className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="ghost" onClick={logout} className="hidden md:flex text-mcd-text hover:text-mcd-red hover:bg-mcd-selected">
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
              <Button variant="ghost" size="icon" onClick={logout} className="md:hidden text-mcd-text hover:text-mcd-red hover:bg-mcd-selected">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="page-container">
        {/* Complete Order by Pickup Code */}
        <div className="bg-white rounded-xl border border-mcd-border p-4 md:p-6 mb-6 md:mb-8 shadow-card">
          <h2 className="text-lg md:text-xl font-bold font-poppins text-mcd-text mb-1">
            Complete an Order
          </h2>
          <p className="text-xs md:text-sm text-mcd-text/70 mb-3 md:mb-4">
            Enter the Pickup Code student shows
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
            <Input
              placeholder="Enter Pickup Code"
              value={pickupCode}
              onChange={(e) => setPickupCode(e.target.value.toUpperCase())}
              className="flex-1 bg-mcd-selected border-mcd-border focus:border-mcd-yellow"
              onKeyDown={(e) => e.key === 'Enter' && handleCompleteByCode()}
            />
            <Button 
              onClick={handleCompleteByCode}
              className="bg-mcd-yellow hover:bg-mcd-yellow/90 text-mcd-text font-bold px-6 md:px-8 w-full sm:w-auto"
            >
              Complete Order
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-4 md:mb-6 overflow-x-auto scrollbar-hide pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive 
                    ? 'bg-mcd-yellow text-mcd-text' 
                    : 'bg-mcd-selected text-mcd-text/70 hover:bg-mcd-yellow/30'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 md:h-4 md:w-4 ${isActive ? 'text-mcd-text' : 'text-mcd-red'}`} />
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Orders Grid */}
        {getFilteredOrders().length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getFilteredOrders().map((order, index) => (
              <div
                key={order.id}
                className="animate-fade-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <VendorOrderCard
                  order={order}
                  customerName={customers[order.user_id]}
                  onMarkReady={handleMarkReady}
                  onMarkCompleted={handleMarkCompleted}
                />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title={`No ${activeTab} orders`}
            description={activeTab === 'pending' ? 'New orders will appear here' : `${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} orders will appear here`}
          />
        )}
      </main>
    </div>
  );
}
