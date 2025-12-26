import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, Award } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const HeroSection = () => {
  const [stats, setStats] = useState({
    coursesCount: 0,
    studentsCount: 0,
    successRate: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    // Fetch published courses count
    const { count: coursesCount } = await supabase
      .from("courses")
      .select("*", { count: "exact", head: true })
      .eq("is_published", true);

    // Fetch total enrolled students (unique users)
    const { data: enrollments } = await supabase
      .from("course_enrollments")
      .select("user_id");
    
    const uniqueStudents = new Set(enrollments?.map(e => e.user_id) || []);

    // Calculate success rate from quiz attempts
    const { data: attempts } = await supabase
      .from("student_quiz_attempts")
      .select("passed")
      .not("completed_at", "is", null);

    let successRate = 0;
    if (attempts && attempts.length > 0) {
      const passedCount = attempts.filter(a => a.passed).length;
      successRate = Math.round((passedCount / attempts.length) * 100);
    }

    setStats({
      coursesCount: coursesCount || 0,
      studentsCount: uniqueStudents.size,
      successRate,
    });
  };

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
            <span className="text-3xl font-bold">{stats.coursesCount}</span>
            <span className="text-sm opacity-80">Published Courses</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-3">
              <Users className="w-8 h-8" />
            </div>
            <span className="text-3xl font-bold">{stats.studentsCount}</span>
            <span className="text-sm opacity-80">Enrolled Students</span>
          </div>
          <div className="flex flex-col items-center">
            <div className="bg-primary-foreground/20 rounded-full p-4 mb-3">
              <Award className="w-8 h-8" />
            </div>
            <span className="text-3xl font-bold">{stats.successRate}%</span>
            <span className="text-sm opacity-80">Quiz Pass Rate</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
