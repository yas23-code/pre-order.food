import { Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MenuItem } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { useState } from 'react';

interface MenuItemCardProps {
  item: MenuItem;
  canteenId: string;
  canteenName: string;
}

export function MenuItemCard({ item, canteenId, canteenName }: MenuItemCardProps) {
  const { addToCart, getCanteenItems } = useCart();
  const [isAdded, setIsAdded] = useState(false);
  
  const items = getCanteenItems(canteenId);
  const existingItem = items.find(i => i.menuItem.id === item.id);
  const quantityInCart = existingItem?.quantity || 0;

  const handleAddToCart = () => {
    if (!item.is_available) return;
    
    addToCart(item, canteenId, canteenName);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  return (
    <div className={`card-warm overflow-hidden flex flex-col sm:flex-row gap-4 p-4 ${!item.is_available ? 'opacity-60' : ''}`}>
      <div className="sm:w-28 sm:h-28 h-40 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
        {item.image_url ? (
          <img 
            src={item.image_url} 
            alt={item.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-hero flex items-center justify-center">
            <span className="text-3xl">🍽️</span>
          </div>
        )}
      </div>
      
      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-foreground">{item.name}</h3>
            {!item.is_available && (
              <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                Unavailable
              </span>
            )}
          </div>
          {item.description && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
          )}
        </div>
        
        <div className="flex items-center justify-between mt-3">
          <span className="text-lg font-bold text-foreground">₹{item.price}</span>
          
          <div className="flex items-center gap-2">
            {quantityInCart > 0 && (
              <span className="text-sm text-accent font-medium">
                {quantityInCart} in cart
              </span>
            )}
            <Button 
              size="sm" 
              variant={isAdded ? "warm" : "gradient"}
              onClick={handleAddToCart}
              disabled={!item.is_available}
              className="min-w-[80px]"
            >
              {isAdded ? (
                <>
                  <Check className="h-4 w-4" />
                  Added
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
