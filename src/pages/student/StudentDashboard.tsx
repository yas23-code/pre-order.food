import { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/context/AuthContext';
import { Store, Bell, BellOff, Clock, MapPin, Star, ChevronRight, LogOut, Search } from 'lucide-react';

interface Canteen {
  id: string;
  vendor_id: string;
  name: string;
  location: string;
  image_url: string | null;
  is_open: boolean;
  created_at: string;
  updated_at: string;
}

export default function StudentDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [canteens, setCanteens] = useState<Canteen[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCanteens = async () => {
      const { data, error } = await supabase
        .from('canteens')
        .select('*')
        .order('name');
      
      if (error) {
        console.error('Error fetching canteens:', error);
      } else {
        setCanteens(data || []);
      }
      setIsLoading(false);
    };

    fetchCanteens();
  }, []);

  const filteredCanteens = useMemo(() => {
    if (!searchQuery) return canteens;
    const query = searchQuery.toLowerCase();
    return canteens.filter(
      canteen =>
        canteen.name.toLowerCase().includes(query) ||
        canteen.location.toLowerCase().includes(query)
    );
  }, [searchQuery, canteens]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearch = () => {
    // Search is already handled by the filteredCanteens memo
  };

  return (
    <div className="min-h-screen bg-mcd-cream">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-mcd-border shadow-card">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-[72px] md:h-24">
            <Logo />

            <div className="flex items-center gap-1.5 md:gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                className="text-mcd-red h-11 w-11 md:h-10 md:w-10 min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0"
              >
                {notificationsEnabled ? (
                  <Bell className="h-6 w-6 md:h-5 md:w-5" strokeWidth={2.25} />
                ) : (
                  <BellOff className="h-6 w-6 md:h-5 md:w-5" strokeWidth={2.25} />
                )}
              </Button>

              <Button
                variant="outline"
                onClick={() => navigate('/student/orders')}
                className="flex items-center gap-1.5 md:gap-2 h-11 md:h-10 px-3 md:px-4 text-sm border-mcd-border hover:bg-muted min-h-[44px] md:min-h-0"
              >
                <Clock className="h-6 w-6 md:h-5 md:w-5 text-mcd-red" strokeWidth={2.25} />
                <span className="hidden sm:inline">Orders</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleLogout}
                className="flex items-center gap-1.5 md:gap-2 h-11 md:h-10 px-3 md:px-4 text-sm border-mcd-border hover:bg-mcd-selected min-h-[44px] md:min-h-0"
              >
                <LogOut className="h-6 w-6 md:h-5 md:w-5 text-mcd-red" strokeWidth={2.25} />
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* Search Bar */}
        <div className="flex gap-2 md:gap-3 mb-4 md:mb-6">
          <div className="flex-1 relative">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search canteen..."
              className="w-full bg-white border-mcd-border rounded-full pl-4 pr-4 py-5 md:py-6 text-sm md:text-base"
            />
          </div>
          <Button 
            onClick={handleSearch}
            className="bg-mcd-yellow hover:bg-yellow-400 text-foreground font-semibold px-4 md:px-6 rounded-full text-sm md:text-base"
          >
            Search
          </Button>
        </div>

        {/* Canteen List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner text="Loading canteens..." />
          </div>
        ) : filteredCanteens.length > 0 ? (
          <div className="space-y-3 md:space-y-4">
            {filteredCanteens.map((canteen, index) => (
              <Link
                key={canteen.id}
                to={`/student/canteen/${canteen.id}`}
                className="block bg-white border border-mcd-border rounded-xl md:rounded-2xl overflow-hidden hover:shadow-card-hover transition-all duration-300 shadow-card animate-fade-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex items-stretch">
                  {/* Image */}
                  <div className="relative w-36 h-32 sm:w-44 sm:h-36 md:w-52 md:h-40 flex-shrink-0">
                    {canteen.image_url ? (
                      <img 
                        src={canteen.image_url} 
                        alt={canteen.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-mcd-yellow to-yellow-400 flex items-center justify-center">
                        <span className="text-3xl md:text-4xl">🍽️</span>
                      </div>
                    )}
                    {/* Popular Badge */}
                    <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-mcd-red text-white text-xs font-semibold px-2 md:px-3 py-0.5 md:py-1 rounded-md">
                      Popular
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 p-4 md:p-4 flex flex-col justify-center min-w-0">
                    <h3 className="text-base md:text-lg font-bold text-foreground mb-1 md:mb-1 truncate">
                      {canteen.name}
                    </h3>
                    <div className="flex items-center gap-1.5 md:gap-1.5 text-muted-foreground text-sm md:text-sm mb-2 md:mb-2">
                      <MapPin className="h-4 w-4 md:h-4 md:w-4 flex-shrink-0" />
                      <span className="truncate">{canteen.location}</span>
                    </div>
                    <div className="flex items-center gap-3 md:gap-4 text-sm md:text-sm flex-wrap">
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 md:h-4 md:w-4 text-mcd-yellow fill-mcd-yellow" />
                        <span className="font-medium">4.7</span>
                      </div>
                      <div className="flex items-center gap-1.5 md:gap-1.5">
                        <span className={`w-2 h-2 md:w-2 md:h-2 rounded-full ${canteen.is_open ? 'bg-green-500' : 'bg-mcd-red'}`}></span>
                        <span className={`font-medium ${canteen.is_open ? 'text-green-600' : 'text-mcd-red'}`}>
                          {canteen.is_open ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <div className="hidden sm:flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-4 w-4 md:h-4 md:w-4" />
                        <span>10-15 min</span>
                      </div>
                    </div>
                  </div>

                  {/* Arrow */}
                  <div className="flex items-center pr-2 md:pr-4">
                    <ChevronRight className="h-5 w-5 md:h-6 md:w-6 text-muted-foreground" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Store}
            title={searchQuery ? "No canteens found" : "No canteens yet"}
            description={searchQuery ? "Try adjusting your search query" : "Canteens will appear here once vendors register"}
          />
        )}
      </main>
    </div>
  );
}
