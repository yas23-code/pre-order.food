import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PickupCodeModal } from '@/components/PickupCodeModal';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, XCircle, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/context/CartContext';

export default function PaymentResult() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading');
  const [pickupCode, setPickupCode] = useState<string | null>(null);
  const [canteenId, setCanteenId] = useState<string | null>(null);

  const orderId = searchParams.get('order_id');

  useEffect(() => {
    const verifyPayment = async () => {
      if (!orderId) {
        setStatus('failed');
        return;
      }

      try {
        // Call the verify payment edge function
        const { data, error } = await supabase.functions.invoke('verify-cashfree-payment', {
          body: { orderId },
        });

        if (error) {
          console.error('Verification error:', error);
          setStatus('failed');
          toast.error('Payment verification failed');
          return;
        }

        if (data.success) {
          // Get the order details to show pickup code
          const { data: orderData, error: orderError } = await supabase
            .from('orders')
            .select('pickup_code, canteen_id')
            .eq('id', orderId)
            .single();

          if (orderError) {
            console.error('Error fetching order:', orderError);
            setStatus('failed');
            return;
          }

          setPickupCode(orderData.pickup_code);
          setCanteenId(orderData.canteen_id);
          setStatus('success');
          
          // Clear the cart for this canteen
          if (orderData.canteen_id) {
            clearCart(orderData.canteen_id);
          }
          
          toast.success('Payment successful!');
        } else {
          setStatus('failed');
          toast.error('Payment was not completed');
        }
      } catch (error) {
        console.error('Error verifying payment:', error);
        setStatus('failed');
        toast.error('Failed to verify payment');
      }
    };

    verifyPayment();
  }, [orderId, clearCart]);

  const handleCloseModal = () => {
    setPickupCode(null);
    if (canteenId) {
      navigate(`/student/canteen/${canteenId}`);
    } else {
      navigate('/student/dashboard');
    }
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground">Verifying payment...</h2>
          <p className="text-muted-foreground mt-2">Please wait while we confirm your payment</p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
          <XCircle className="h-16 w-16 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Payment Failed</h2>
          <p className="text-muted-foreground mb-6">
            Your payment could not be completed. Please try again.
          </p>
          <div className="space-y-3">
            <Button asChild variant="default" className="w-full">
              <Link to="/student/carts">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Cart
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/student/dashboard">Browse Canteens</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
        <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-foreground mb-2">Payment Successful!</h2>
        <p className="text-muted-foreground mb-6">
          Your order has been placed successfully.
        </p>
        {pickupCode && (
          <div className="bg-accent/10 rounded-xl p-4 mb-6">
            <p className="text-sm text-muted-foreground">Your Pickup Code</p>
            <p className="text-3xl font-bold text-accent">{pickupCode}</p>
          </div>
        )}
        <Button asChild variant="default" className="w-full">
          <Link to="/student/orders">View My Orders</Link>
        </Button>
      </div>

      <PickupCodeModal
        isOpen={!!pickupCode && status === 'success'}
        onClose={handleCloseModal}
        pickupCode={pickupCode || ''}
      />
    </div>
  );
}
