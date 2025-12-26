import { Video, FileText, MessageSquare, Award, Clock, Shield } from "lucide-react";

interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const features: Feature[] = [
  {
    icon: <Video className="w-8 h-8" />,
    title: "Video Lessons",
    description: "High-quality video content from experienced nursing instructors.",
  },
  {
    icon: <FileText className="w-8 h-8" />,
    title: "Study Materials",
    description: "Comprehensive notes, guides, and downloadable resources.",
  },
  {
    icon: <MessageSquare className="w-8 h-8" />,
    title: "Live Chat",
    description: "Connect with peers and instructors in real-time.",
  },
  {
    icon: <Award className="w-8 h-8" />,
    title: "Certificates",
    description: "Earn recognized certificates upon course completion.",
  },
  {
    icon: <Clock className="w-8 h-8" />,
    title: "Flexible Learning",
    description: "Study at your own pace, anytime and anywhere.",
  },
  {
    icon: <Shield className="w-8 h-8" />,
    title: "Expert Support",
    description: "Get help from qualified nursing professionals.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="about" className="mb-16">
      <div className="container">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-dark mb-4">
            Why Choose Jay Nursing?
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            We provide a comprehensive learning experience designed specifically for nursing students.
          </p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="bg-card rounded-lg p-6 shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 group animate-fade-up opacity-0"
              style={{ animationDelay: `${0.1 * (index + 1)}s`, animationFillMode: "forwards" }}
            >
              <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center text-primary mb-4 group-hover:bg-secondary transition-colors duration-300">
                {feature.icon}
              </div>
              <h3 className="text-lg font-semibold text-primary-dark mb-2">{feature.title}</h3>
              <p className="text-muted-foreground text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
