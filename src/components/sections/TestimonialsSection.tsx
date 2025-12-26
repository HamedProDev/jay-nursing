import { Star, Quote } from "lucide-react";

interface Testimonial {
  id: number;
  name: string;
  role: string;
  content: string;
  rating: number;
  avatar: string;
}

const testimonials: Testimonial[] = [
  {
    id: 1,
    name: "Emily Johnson",
    role: "RN, BSN Graduate",
    content: "Jay Nursing helped me pass my NCLEX on the first try! The courses are well-structured and the community support is amazing.",
    rating: 5,
    avatar: "EJ",
  },
  {
    id: 2,
    name: "Michael Chen",
    role: "Nursing Student",
    content: "The pharmacology course is exceptional. The instructors break down complex topics into easy-to-understand lessons.",
    rating: 5,
    avatar: "MC",
  },
  {
    id: 3,
    name: "Sarah Williams",
    role: "LPN, Enrolled Nurse",
    content: "I love the flexibility of learning at my own pace. The chat feature helps me connect with other students who share my goals.",
    rating: 5,
    avatar: "SW",
  },
];

const TestimonialsSection = () => {
  return (
    <section className="bg-accent py-16 mb-16">
      <div className="container">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-primary-dark mb-4">
            What Our Students Say
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Join thousands of satisfied nursing students who have advanced their careers with us.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={testimonial.id}
              className="bg-card rounded-lg p-6 shadow-card relative animate-fade-up opacity-0"
              style={{ animationDelay: `${0.15 * (index + 1)}s`, animationFillMode: "forwards" }}
            >
              <Quote className="w-10 h-10 text-secondary absolute top-4 right-4" />
              
              {/* Rating */}
              <div className="flex gap-1 mb-4">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-primary text-primary" />
                ))}
              </div>
              
              <p className="text-foreground mb-6 italic">"{testimonial.content}"</p>
              
              {/* Author */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full gradient-hero flex items-center justify-center text-primary-foreground font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-semibold text-primary-dark">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
