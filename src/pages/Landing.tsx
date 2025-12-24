import { Link } from 'react-router-dom';
import { Header } from '@/components/Header';
import { FeatureCard } from '@/components/FeatureCard';
import { Button } from '@/components/ui/button';
import { UtensilsCrossed, Clock, CheckCircle, ArrowRight, Sparkles } from 'lucide-react';

export default function Landing() {
  return (
    <div className="relative min-h-screen">
      <video
        autoPlay
        muted
        loop
        playsInline
        className="fixed inset-0 w-full h-full object-cover z-0 pointer-events-none filter brightness-110 saturate-125"
      >
        <source src="/background_video .mp4" type="video/mp4" />
      </video>
      <div className="fixed inset-0 z-0 bg-white/10" />
      <div className="relative z-10">
        <Header />
       
       {/* Hero Section */}
       <section className="bg-transparent">
        <div className="container mx-auto px-4 py-10 md:py-16">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 bg-card/80 backdrop-blur-sm px-3 py-1.5 rounded-full mb-4 animate-fade-up shadow-warm">
              <Sparkles className="h-4 w-4 text-accent" />
              <span className="text-sm font-medium text-foreground">Campus food, simplified</span>
            </div>
            
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold font-display mb-4 animate-fade-up" style={{ animationDelay: '100ms' }}>
              <span className="text-foreground">Skip the Queue,</span>
              <br />
              <span className="text-gradient">Grab Your Food</span>
            </h1>
            
            {/* Hero Video */}
            <div className="w-full max-w-lg mx-auto mb-4 px-4 animate-scale-in" style={{ animationDelay: '150ms' }}>
              <video
                autoPlay
                muted
                loop
                playsInline
                className="w-full aspect-video rounded-2xl border-4 border-primary/20 shadow-2xl ring-1 ring-primary/10 object-cover"
              >
                <source src="/videos/hero-video.mp4" type="video/mp4" />
              </video>
            </div>
            
            <p className="text-base md:text-lg text-muted-foreground mb-5 max-w-xl mx-auto animate-fade-up" style={{ animationDelay: '200ms' }}>
              Order from your favorite campus canteens, pay ahead, and pick up when ready.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-3 justify-center animate-fade-up" style={{ animationDelay: '300ms' }}>
              <Button asChild variant="gradient" size="lg">
                <Link to="/auth">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/auth">
                  Sign In
                </Link>
              </Button>
            </div>
          </div>
        </div>
       </section>

       {/* Features Section */}
       <section className="py-10 bg-transparent">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold font-display text-foreground mb-2">
              How It Works
            </h2>
            <p className="text-muted-foreground text-base max-w-xl mx-auto">
              Three simple steps to your next meal
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <FeatureCard
              icon={UtensilsCrossed}
              title="Browse & Order"
              description="Explore menus from all campus canteens and add favorites to cart."
              delay={0}
            />
            <FeatureCard
              icon={Clock}
              title="Skip the Wait"
              description="Pay securely online and get a unique pickup code."
              delay={100}
            />
            <FeatureCard
              icon={CheckCircle}
              title="Pick Up & Enjoy"
              description="Show your code, grab your food. No queue, no hassle."
              delay={200}
            />
          </div>
        </div>
      </section>

       {/* CTA Section */}
       <section className="py-10 bg-gradient-hero">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold font-display text-foreground mb-3">
            Ready to skip the line?
          </h2>
          <p className="text-muted-foreground text-base mb-5 max-w-xl mx-auto">
            Join thousands of students enjoying faster campus dining.
          </p>
          <Button asChild variant="warm" size="lg">
            <Link to="/auth">
              Start Ordering Now
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      </div>
    </div>
  );
}
