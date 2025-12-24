import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Store } from 'lucide-react';
import { toast } from 'sonner';

export default function VendorRegister() {
  const [canteenName, setCanteenName] = useState('');
  const [location, setLocation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [checkingCanteen, setCheckingCanteen] = useState(true);
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  // Check if vendor already has a canteen on mount
  useEffect(() => {
    const checkExistingCanteen = async () => {
      if (!user) {
        setCheckingCanteen(false);
        return;
      }

      const { data: existing } = await supabase
        .from('canteens')
        .select('id')
        .eq('vendor_id', user.id)
        .maybeSingle();

      if (existing) {
        navigate('/vendor/dashboard', { replace: true });
      } else {
        setCheckingCanteen(false);
      }
    };

    if (user && profile) {
      checkExistingCanteen();
    }
  }, [user, profile, navigate]);

  // Redirect if not a vendor (only check after profile is loaded)
  if (profile && profile.role !== 'vendor') {
    return <Navigate to="/student/dashboard" replace />;
  }

  // Show loading while checking for existing canteen
  if (checkingCanteen || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canteenName || !location) {
      toast.error('Please fill in all fields');
      return;
    }

    if (!user) {
      toast.error('Please log in first');
      return;
    }

    setIsLoading(true);
    
    try {
      // Create the canteen
      const { error } = await supabase
        .from('canteens')
        .insert({
          vendor_id: user.id,
          name: canteenName,
          location,
        });
      
      if (error) throw error;
      
      toast.success('Canteen registered successfully!');
      navigate('/vendor/dashboard');
    } catch (error) {
      console.error('Error registering canteen:', error);
      toast.error('Failed to register canteen');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-12 max-w-md">
        <div className="card-warm p-8">
          <div className="text-center mb-8">
            <div className="h-16 w-16 bg-gradient-hero rounded-full flex items-center justify-center mx-auto mb-4">
              <Store className="h-8 w-8 text-accent" />
            </div>
            <h1 className="text-2xl font-bold font-display text-foreground mb-2">
              Register Your Canteen
            </h1>
            <p className="text-muted-foreground">
              Set up your canteen profile to start receiving orders
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="canteen-name">Canteen Name</Label>
              <Input
                id="canteen-name"
                value={canteenName}
                onChange={(e) => setCanteenName(e.target.value)}
                placeholder="e.g., Campus Central Kitchen"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Main Building, Ground Floor"
                required
              />
            </div>

            <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up...
                </>
              ) : (
                'Complete Registration'
              )}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
