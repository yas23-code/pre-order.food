import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CartItemRow } from '@/components/CartItemRow';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ShoppingCart, ArrowLeft, Loader2, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

declare global {
  interface Window {
    Cashfree: (config: { mode: string }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget: string;
      }) => Promise<{ error?: { message: string }; paymentDetails?: unknown }>;
    };
  }
}

export default function Cart() {
  const { canteenId } = useParams<{ canteenId: string }>();
  const { getCanteenItems, getTotal, getCanteenName, getActiveCanteenIds } = useCart();
  const { user, profile } = useAuth();
  const [isOrdering, setIsOrdering] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const navigate = useNavigate();
  
  // Load Cashfree SDK
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.async = true;
    script.onload = () => {
      setSdkLoaded(true);
      console.log('Cashfree SDK loaded');
    };
    script.onerror = () => {
      console.error('Failed to load Cashfree SDK');
      toast.error('Failed to load payment gateway');
    };
    document.body.appendChild(script);

    return () => {
      const existingScript = document.querySelector('script[src="https://sdk.cashfree.com/js/v3/cashfree.js"]');
      if (existingScript) {
        document.body.removeChild(existingScript);
      }
    };
  }, []);

  // Redirect to carts page if no canteenId
  useEffect(() => {
    if (!canteenId) {
      const activeIds = getActiveCanteenIds();
      if (activeIds.length > 0) {
        navigate(`/student/cart/${activeIds[0]}`, { replace: true });
      } else {
        navigate('/student/carts', { replace: true });
      }
    }
  }, [canteenId, getActiveCanteenIds, navigate]);
  
  const items = canteenId ? getCanteenItems(canteenId) : [];
  const total = canteenId ? getTotal(canteenId) : 0;
  const canteenName = canteenId ? getCanteenName(canteenId) : null;

  const generatePickupCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const handlePlaceOrder = async () => {
    if (!user || !canteenId || !profile) {
      toast.error('Please log in to place an order');
      return;
    }

    if (!phoneNumber || phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    if (!sdkLoaded) {
      toast.error('Payment gateway is loading. Please try again.');
      return;
    }

    setIsOrdering(true);
    
    try {
      const code = generatePickupCode();
      
      // Create order first
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          canteen_id: canteenId,
          total,
          status: 'pending',
          pickup_code: code,
          payment_status: 'pending',
        })
        .select()
        .single();
      
      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        menu_item_id: item.menuItem.id,
        name: item.menuItem.name,
        price: item.menuItem.price,
        quantity: item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);
      
      if (itemsError) throw itemsError;

      // Get the return URL
      const returnUrl = `${window.location.origin}/student/payment-result?order_id=${order.id}`;

      // Create Cashfree payment order
      const { data: paymentData, error: paymentError } = await supabase.functions.invoke('create-cashfree-order', {
        body: {
          orderId: order.id,
          amount: total,
          customerName: profile.name,
          customerEmail: profile.email,
          customerPhone: phoneNumber,
          returnUrl,
        },
      });

      if (paymentError || !paymentData.paymentSessionId) {
        console.error('Payment order creation failed:', paymentError || paymentData);
        toast.error('Failed to initialize payment. Please try again.');
        setIsOrdering(false);
        return;
      }

      console.log('Payment session created:', paymentData);

      // Initialize Cashfree and redirect to checkout
      if (window.Cashfree) {
        const cashfree = window.Cashfree({ mode: 'production' }); // Use 'sandbox' for testing
        const result = await cashfree.checkout({
          paymentSessionId: paymentData.paymentSessionId,
          redirectTarget: '_self',
        });
        
        if (result.error) {
          console.error('Cashfree checkout error:', result.error);
          toast.error(result.error.message || 'Payment failed. Please try again.');
          setIsOrdering(false);
        }
      } else {
        toast.error('Payment gateway not loaded. Please refresh and try again.');
        setIsOrdering(false);
      }

    } catch (error) {
      console.error('Error placing order:', error);
      toast.error('Failed to place order. Please try again.');
      setIsOrdering(false);
    }
  };

  if (!canteenId || items.length === 0) {
    return (
      <div className="min-h-screen bg-mcd-cream">
        <div className="border-b border-mcd-border bg-white sticky top-0 z-10 shadow-card">
          <div className="container mx-auto px-4 h-[72px] md:h-24 flex items-center gap-3 md:gap-4">
            <Link 
              to="/student/carts"
              className="flex items-center gap-1 md:gap-2 text-muted-foreground hover:text-mcd-red transition-colors text-sm md:text-base"
            >
              <ArrowLeft className="h-4 w-4 text-mcd-red" />
              <span className="hidden sm:inline">Back</span>
            </Link>
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 md:h-5 md:w-5 text-mcd-red" />
              <h1 className="text-lg md:text-xl font-bold">Your Cart</h1>
            </div>
          </div>
        </div>
        <main className="container mx-auto px-3 md:px-4 py-4 md:py-6">
          <EmptyState
            icon={ShoppingCart}
            title="Your cart is empty"
            description="Add some delicious items from a canteen to get started"
            action={
              <Button asChild variant="gradient">
                <Link to="/student/dashboard">Browse Canteens</Link>
              </Button>
            }
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mcd-cream">
      {/* Simple Header */}
      <div className="border-b border-mcd-border bg-white sticky top-0 z-10 shadow-card">
        <div className="container mx-auto px-4 h-[72px] md:h-24 flex items-center gap-3 md:gap-4">
          <Link 
            to="/student/carts"
            className="flex items-center gap-1 md:gap-2 text-muted-foreground hover:text-mcd-red transition-colors text-sm md:text-base"
          >
            <ArrowLeft className="h-4 w-4 text-mcd-red" />
            <span className="hidden sm:inline">Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 md:h-5 md:w-5 text-mcd-red" />
            <h1 className="text-lg md:text-xl font-bold">Your Cart</h1>
          </div>
        </div>
      </div>
      
      <main className="container mx-auto px-3 md:px-4 py-4 md:py-6 max-w-3xl">
        {/* Single Card with everything */}
        <div className="bg-white rounded-xl md:rounded-2xl shadow-card p-4 md:p-6 border border-mcd-border">
          <h2 className="text-lg md:text-xl font-bold text-foreground mb-1">{canteenName}</h2>
          <p className="text-sm text-muted-foreground mb-3 md:mb-4">Your order from this canteen</p>
          
          {/* Cart Items */}
          <div className="mb-3 md:mb-4">
            {items.map(item => (
              <CartItemRow key={item.menuItem.id} item={item} canteenId={canteenId} />
            ))}
          </div>

          {/* Total */}
          <div className="flex items-center justify-between py-3 border-t border-mcd-border">
            <span className="font-bold text-foreground text-sm md:text-base">Total</span>
            <span className="font-bold text-mcd-red text-lg md:text-xl">₹{total}</span>
          </div>
          
          {/* Phone Number Input */}
          <div className="mt-4 mb-4">
            <Label htmlFor="phone" className="text-sm font-medium text-foreground">
              Phone Number (for payment)
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="Enter your 10-digit phone number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="mt-1 border-mcd-border"
              maxLength={10}
            />
          </div>
          
          {/* Pay Now Button */}
          <Button 
            className="w-full mt-3 md:mt-4 bg-mcd-yellow hover:bg-yellow-400 text-foreground font-semibold h-11 md:h-12 rounded-xl text-sm md:text-base"
            onClick={handlePlaceOrder}
            disabled={isOrdering || !sdkLoaded || phoneNumber.length < 10}
          >
            {isOrdering ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 md:h-5 md:w-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-4 w-4 md:h-5 md:w-5" />
                Pay ₹{total}
              </>
            )}
          </Button>
          
          {!sdkLoaded && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              Loading payment gateway...
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
