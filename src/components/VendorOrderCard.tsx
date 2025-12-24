import { Order } from '@/lib/types';
import { Button } from '@/components/ui/button';

interface VendorOrderCardProps {
  order: Order;
  customerName?: string;
  onMarkReady?: (orderId: string) => void;
  onMarkCompleted?: (orderId: string) => void;
}

export function VendorOrderCard({ order, customerName, onMarkReady, onMarkCompleted }: VendorOrderCardProps) {
  return (
    <div className="bg-card border border-border/50 rounded-xl p-5 shadow-warm">
      {/* Customer Name & Total */}
      <div className="mb-4">
        <h3 className="text-xl font-bold font-display text-foreground">
          {customerName || 'Customer'}
        </h3>
        <p className="text-muted-foreground">₹{order.total}</p>
      </div>
      
      {/* Order Items */}
      <div className="space-y-1 mb-4">
        {order.items?.map(item => (
          <p key={item.id} className="text-foreground">
            <span className="text-accent font-medium">{item.quantity}×</span>{' '}
            {item.name}
          </p>
        ))}
      </div>
      
      {/* Action Button */}
      {order.status === 'pending' && onMarkReady && (
        <Button 
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-3 rounded-lg"
          onClick={() => onMarkReady(order.id)}
        >
          Mark Ready
        </Button>
      )}
      
      {order.status === 'ready' && (
        <div className="bg-accent/10 rounded-lg p-3 text-center">
          <p className="text-sm text-muted-foreground">Waiting for pickup</p>
          <p className="text-xs text-muted-foreground mt-1">
            Ask student for pickup code to complete
          </p>
        </div>
      )}
    </div>
  );
}
