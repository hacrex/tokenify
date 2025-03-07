
import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const FinalCTA: React.FC = () => {
  return (
    <section className="py-24 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-6">Join the Future of Digital Assets</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Create your Solana token today and become part of the fastest-growing blockchain ecosystem
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 button-glow"
          >
            <Link to="/create">
              Get Started Now
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
          </Button>
        </div>
        
        <div className="flex flex-wrap justify-center gap-4">
          {[
            "No coding required",
            "Secure transactions",
            "Real-time feedback",
            "Custom branding",
            "24/7 support"
          ].map((feature, index) => (
            <div
              key={index}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 text-sm"
            >
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span>{feature}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
