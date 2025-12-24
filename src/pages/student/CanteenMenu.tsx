import { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { useCart } from '@/context/CartContext';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, UtensilsCrossed, ShoppingCart, Star, Plus, Check, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface Canteen {
  id: string;
  name: string;
  location: string;
  image_url: string | null;
  is_open: boolean;
}

interface MenuItem {
  id: string;
  canteen_id: string;
  category: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

interface Category {
  id: string;
  name: string;
  image_url: string | null;
}

export default function CanteenMenu() {
  const { canteenId } = useParams<{ canteenId: string }>();
  const navigate = useNavigate();
  const { getItemCount, addToCart, getCanteenItems } = useCart();
  const itemCount = canteenId ? getItemCount(canteenId) : 0;
  const cartItems = canteenId ? getCanteenItems(canteenId) : [];

  const [searchQuery, setSearchQuery] = useState('');
  const [canteen, setCanteen] = useState<Canteen | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [addedItems, setAddedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchData = async () => {
      if (!canteenId) return;

      // Fetch canteen
      const { data: canteenData } = await supabase
        .from('canteens')
        .select('*')
        .eq('id', canteenId)
        .maybeSingle();
      
      setCanteen(canteenData);

      // Fetch menu items
      const { data: itemsData } = await supabase
        .from('menu_items')
        .select('*')
        .eq('canteen_id', canteenId)
        .order('category')
        .order('name');
      
      setMenuItems(itemsData || []);

      // Fetch categories
      const { data: categoriesData } = await supabase
        .from('categories')
        .select('*')
        .eq('canteen_id', canteenId);
      
      setCategories(categoriesData || []);
      setIsLoading(false);
    };

    fetchData();
  }, [canteenId]);

  // Get unique categories from menu items if no categories defined
  const displayCategories = useMemo(() => {
    // Always include "All" category first
    const allCategory: Category = { id: 'all', name: 'All', image_url: canteen?.image_url || null };
    
    let categoryList: Category[] = [];
    
    if (categories.length > 0) {
      categoryList = categories;
    } else {
      // Get unique categories from menu items
      const uniqueCategories = [...new Set(menuItems.map(item => item.category))];
      categoryList = uniqueCategories.map(name => ({ id: name, name, image_url: null }));
    }
    
    return [allCategory, ...categoryList];
  }, [categories, menuItems, canteen]);

  // Filter categories based on search
  const filteredCategories = useMemo(() => {
    if (!searchQuery) return displayCategories;
    const query = searchQuery.toLowerCase();
    return displayCategories.filter(cat => 
      cat.name.toLowerCase().includes(query)
    );
  }, [displayCategories, searchQuery]);

  // Filter menu items based on selected category and search
  const filteredItems = useMemo(() => {
    let items = menuItems;
    
    // Filter by category if not "all"
    if (selectedCategory !== 'all') {
      items = items.filter(item => item.category === selectedCategory);
    }
    
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      items = items.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.description?.toLowerCase().includes(query))
      );
    }
    
    return items;
  }, [menuItems, selectedCategory, searchQuery]);

  const handleCategoryClick = (category: Category) => {
    if (category.id === 'all') {
      // Show all items on same page
      setSelectedCategory('all');
    } else {
      // Navigate to category page
      navigate(`/student/canteen/${canteenId}/category/${encodeURIComponent(category.name)}`);
    }
  };

  const handleAddToCart = (item: MenuItem) => {
    if (!item.is_available) {
      toast.error('This item is currently unavailable');
      return;
    }

    addToCart(item, canteenId!, canteen?.name || '');
    setAddedItems(prev => new Set(prev).add(item.id));

    // Reset the added state after animation
    setTimeout(() => {
      setAddedItems(prev => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }, 1500);
  };

  const getItemQuantityInCart = (itemId: string) => {
    const cartItem = cartItems.find(item => item.menuItem.id === itemId);
    return cartItem?.quantity || 0;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-amber-50">
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center">
            <button onClick={() => navigate('/student/dashboard')} className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <div className="flex-1 text-center">
              <div className="h-6 w-32 bg-amber-200 rounded animate-pulse mx-auto" />
            </div>
            <div className="w-20" />
          </div>
        </div>
        <main className="max-w-7xl mx-auto px-4 py-12 flex justify-center">
          <LoadingSpinner text="Loading menu..." />
        </main>
      </div>
    );
  }

  // Check if canteen is closed
  if (!canteen.is_open) {
    return (
      <div className="min-h-screen bg-amber-50">
        <header className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50">
          <div className="max-w-7xl mx-auto px-3 md:px-4 py-3 md:py-4 flex items-center">
            <button 
              onClick={() => navigate('/student/dashboard')} 
              className="flex items-center gap-1 md:gap-2 text-foreground hover:text-primary transition-colors text-sm md:text-base"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </button>
            
            <div className="flex-1 text-center px-2">
              <h1 className="text-base md:text-xl font-bold font-display truncate">{canteen.name}</h1>
              <p className="text-xs md:text-sm text-muted-foreground truncate">{canteen.location}</p>
            </div>
            
            <div className="w-9 md:w-10" />
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col items-center justify-center text-center py-16">
            <div className="w-24 h-24 rounded-full bg-red-100 flex items-center justify-center mb-6">
              <Clock className="h-12 w-12 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Canteen is Closed</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              Sorry, {canteen.name} is currently not accepting orders. Please check back later or explore other canteens.
            </p>
            <Button asChild variant="gradient">
              <Link to="/student/dashboard">Browse Other Canteens</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }
  if (!canteen) {
    return (
      <div className="min-h-screen bg-amber-50">
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center">
            <button onClick={() => navigate('/student/dashboard')} className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          </div>
        </div>
        <main className="max-w-7xl mx-auto px-4 py-8">
          <EmptyState
            icon={UtensilsCrossed}
            title="Canteen not found"
            description="The canteen you're looking for doesn't exist"
            action={
              <Button asChild variant="gradient">
                <Link to="/student/dashboard">Back to Dashboard</Link>
              </Button>
            }
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mcd-cream w-full max-w-full overflow-x-hidden">
      {/* Header - McDonald's Theme */}
      <header className="sticky top-0 z-50 border-b border-mcd-border bg-white shadow-card w-full">
        <div className="px-4 h-[72px] md:h-24 flex items-center justify-between">
          <button 
            onClick={() => navigate('/student/dashboard')} 
            className="flex items-center gap-1.5 text-foreground hover:text-mcd-red transition-colors text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4 text-mcd-red" />
            <span>Back</span>
          </button>
          
          {/* Canteen name - centered */}
          <div className="flex-1 text-center px-2">
            <h1 className="text-lg md:text-xl font-bold font-display leading-tight">{canteen.name}</h1>
            <p className="text-xs text-muted-foreground leading-tight">{canteen.location}</p>
          </div>
          
          <Link to="/student/cart" className="relative flex-shrink-0">
            <Button variant="outline" size="icon" className="h-10 w-10 bg-mcd-selected border-mcd-border hover:bg-mcd-yellow">
              <ShoppingCart className="h-5 w-5 text-mcd-red" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 bg-mcd-red text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </header>
      
      <main className="px-4 py-4 w-full">
        {/* Title */}
        <h2 className="text-xl font-bold text-foreground mb-4">What are you craving?</h2>

        {/* Search Bar */}
        <div className="flex gap-2 mb-6">
          <div className="flex-1">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items..."
              className="w-full bg-white border-mcd-border rounded-full pl-4 pr-4 h-11 text-sm"
            />
          </div>
          <Button 
            className="bg-mcd-yellow hover:bg-yellow-400 text-foreground font-semibold px-5 rounded-full text-sm h-11"
          >
            Search
          </Button>
        </div>

        {/* Categories - Grid with 3 columns */}
        {filteredCategories.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            {filteredCategories.map((category, index) => (
              <button
                key={category.id}
                onClick={() => handleCategoryClick(category)}
                className="flex flex-col items-center gap-2 group"
              >
                <div className={`w-20 h-20 rounded-full overflow-hidden border-3 transition-colors shadow-card ${
                  (selectedCategory === 'all' && category.id === 'all') || selectedCategory === category.id
                    ? 'border-mcd-yellow bg-mcd-selected' 
                    : 'border-mcd-border group-hover:border-mcd-yellow'
                }`}>
                  {category.image_url ? (
                    <img 
                      src={category.image_url} 
                      alt={category.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-mcd-yellow to-yellow-400 flex items-center justify-center">
                      <span className="text-2xl">🍽️</span>
                    </div>
                  )}
                </div>
                <span className={`text-xs font-medium text-center transition-colors line-clamp-2 ${
                  (selectedCategory === 'all' && category.id === 'all') || selectedCategory === category.id
                    ? 'text-mcd-red font-semibold'
                    : 'text-foreground group-hover:text-mcd-red'
                }`}>
                  {category.name}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* All Items Section - shown when "All" is selected */}
        {selectedCategory === 'all' && (
          <>
            {filteredItems.length > 0 ? (
              <div className="space-y-3">
                {filteredItems.map((item, index) => {
                  const isAdded = addedItems.has(item.id);
                  const quantityInCart = getItemQuantityInCart(item.id);

                  return (
                    <div
                      key={item.id}
                      className={`bg-white border border-mcd-border rounded-2xl overflow-hidden shadow-card ${!item.is_available ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-center p-3 gap-3">
                        {/* Image */}
                        <div className="relative w-24 h-24 flex-shrink-0 rounded-xl overflow-hidden">
                          {item.image_url ? (
                            <img 
                              src={item.image_url} 
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-mcd-yellow to-yellow-400 flex items-center justify-center">
                              <span className="text-3xl">🍽️</span>
                            </div>
                          )}
                          {/* Popular Badge */}
                          <span className="absolute top-1.5 left-1.5 bg-mcd-red text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                            Popular
                          </span>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-bold text-foreground leading-tight">
                            {item.name}
                          </h3>
                          
                          <p className="text-lg font-bold text-mcd-red mt-1">
                            ₹{item.price.toFixed(2)}
                          </p>
                        </div>

                        {/* Right Side - Rating & Add Button */}
                        <div className="flex flex-col items-end justify-between h-full gap-4">
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-mcd-yellow" fill="#FFC300" />
                            <span className="text-sm font-medium text-foreground">4.5</span>
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleAddToCart(item)}
                            disabled={!item.is_available || isAdded}
                            className={`flex items-center gap-1 text-sm h-9 px-3 rounded-full font-semibold ${
                              isAdded 
                                ? 'bg-green-100 border-green-500 text-green-600' 
                                : 'bg-mcd-yellow hover:bg-yellow-400 border-mcd-yellow text-foreground'
                            }`}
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
                                {quantityInCart > 0 && ` (${quantityInCart})`}
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={UtensilsCrossed}
                title={searchQuery ? "No items found" : "No menu items yet"}
                description={searchQuery ? "Try adjusting your search" : "Check back later for new items"}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
