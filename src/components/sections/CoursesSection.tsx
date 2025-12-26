import { Button } from "@/components/ui/button";
import { Clock, BarChart, Stethoscope, Heart, Brain, Pill } from "lucide-react";

interface Course {
  id: number;
  title: string;
  description: string;
  duration: string;
  level: string;
  icon: React.ReactNode;
}

const courses: Course[] = [
  {
    id: 1,
    title: "Anatomy & Physiology",
    description: "Master the fundamentals of human body structure and function essential for nursing practice.",
    duration: "12 weeks",
    level: "Beginner",
    icon: <Brain className="w-12 h-12" />,
  },
  {
    id: 2,
    title: "Pharmacology for Nurses",
    description: "Learn medication administration, drug interactions, and patient safety protocols.",
    duration: "10 weeks",
    level: "Intermediate",
    icon: <Pill className="w-12 h-12" />,
  },
  {
    id: 3,
    title: "Clinical Nursing Skills",
    description: "Develop essential hands-on skills for patient care and clinical procedures.",
    duration: "8 weeks",
    level: "Beginner",
    icon: <Stethoscope className="w-12 h-12" />,
  },
  {
    id: 4,
    title: "Cardiac Care Nursing",
    description: "Specialize in cardiovascular patient care, ECG interpretation, and emergency response.",
    duration: "6 weeks",
    level: "Advanced",
    icon: <Heart className="w-12 h-12" />,
  },
];

const CourseCard = ({ course }: { course: Course }) => {
  return (
    <div className="bg-card rounded-lg overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 group">
      {/* Course Image/Icon */}
      <div className="h-44 gradient-card flex items-center justify-center text-primary-foreground">
        <div className="transform group-hover:scale-110 transition-transform duration-300">
          {course.icon}
        </div>
      </div>
      
      {/* Course Content */}
      <div className="p-5">
        <h3 className="text-xl font-semibold text-primary-dark mb-2">{course.title}</h3>
        <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{course.description}</p>
        
        {/* Meta Info */}
        <div className="flex justify-between text-muted-foreground text-sm mb-5">
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {course.duration}
          </span>
          <span className="flex items-center gap-1">
            <BarChart className="w-4 h-4" />
            {course.level}
          </span>
        </div>
        
        <Button variant="enroll">Enroll Now</Button>
      </div>
    </div>
  );
};

const CoursesSection = () => {
  return (
    <section id="courses" className="mb-16">
      <div className="container">
        <h2 className="text-2xl md:text-3xl font-bold text-primary-dark mb-8 pb-3 border-b-2 border-secondary">
          Featured Courses
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {courses.map((course, index) => (
            <div
              key={course.id}
              className="animate-fade-up opacity-0"
              style={{ animationDelay: `${0.1 * (index + 1)}s`, animationFillMode: "forwards" }}
            >
              <CourseCard course={course} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CoursesSection;
