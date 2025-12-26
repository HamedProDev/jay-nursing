import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

const CTASection = () => {
  return (
    <section className="mb-16">
      <div className="container">
        <div className="gradient-hero rounded-2xl p-10 md:p-16 text-center text-primary-foreground relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary-foreground/10 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-primary-foreground/10 rounded-full blur-3xl"></div>
          </div>
          
          <div className="relative z-10">
            <div className="flex justify-center mb-6">
              <div className="bg-primary-foreground/20 rounded-full p-4 animate-float">
                <Sparkles className="w-10 h-10" />
              </div>
            </div>
            
            <h2 className="text-2xl md:text-4xl font-bold mb-4">
              Ready to Start Your Nursing Journey?
            </h2>
            <p className="text-lg opacity-90 max-w-2xl mx-auto mb-8">
              Join Jay Nursing today and get access to expert courses, a supportive community, and everything you need to succeed in your nursing career.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button variant="hero" size="xl">
                Get Started Free
                <ArrowRight className="w-5 h-5" />
              </Button>
              <Button variant="outline" size="xl" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
                View All Courses
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
