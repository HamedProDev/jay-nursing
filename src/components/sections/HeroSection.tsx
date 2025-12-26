import { Button } from "@/components/ui/button";
import { BookOpen, Users, Award } from "lucide-react";

const HeroSection = () => {
  return (
    <section className="gradient-hero text-primary-foreground py-20 md:py-24 rounded-b-3xl mb-16">
      <div className="container text-center">
        <h1 className="text-3xl md:text-5xl font-bold mb-6 animate-fade-up opacity-0" style={{ animationDelay: "0.1s", animationFillMode: "forwards" }}>
          Advance Your Nursing Career
        </h1>
        <p className="text-lg md:text-xl max-w-2xl mx-auto mb-10 opacity-90 animate-fade-up" style={{ animationDelay: "0.2s", animationFillMode: "forwards" }}>
          Join thousands of nursing students learning through comprehensive courses, interactive sessions, and a supportive community.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16 animate-fade-up opacity-0" style={{ animationDelay: "0.3s", animationFillMode: "forwards" }}>
          <Button variant="hero" size="xl">
            <BookOpen className="w-5 h-5" />
            Browse Courses
          </Button>
          <Button variant="outline" size="xl" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10">
            Learn More
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-3xl mx-auto animate-fade-up opacity-0" style={{ animationDelay: "0.4s", animationFillMode: "forwards" }}>
          <div className="flex flex-col items-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-3">
              <BookOpen className="w-8 h-8" />
            </div>
            <span className="text-3xl font-bold">50+</span>
            <span className="text-sm opacity-80">Expert Courses</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-3">
              <Users className="w-8 h-8" />
            </div>
            <span className="text-3xl font-bold">10,000+</span>
            <span className="text-sm opacity-80">Active Students</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-3">
              <Award className="w-8 h-8" />
            </div>
            <span className="text-3xl font-bold">95%</span>
            <span className="text-sm opacity-80">Success Rate</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
