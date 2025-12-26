import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Clock,
  Award,
  TrendingUp,
  Play,
  ChevronRight,
} from "lucide-react";

interface Profile {
  full_name: string | null;
  email: string;
}

interface EnrolledCourse {
  id: string;
  title: string;
  progress: number;
  enrolled_at: string;
}

interface DashboardStats {
  enrolledCount: number;
  completedCount: number;
  averageScore: number;
}

const StudentDashboard = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    enrolledCount: 0,
    completedCount: 0,
    averageScore: 0,
  });
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
      return;
    }

    if (user) {
      fetchData();
    }
  }, [user, loading, navigate]);

  const fetchData = async () => {
    if (!user) return;
    
    // Fetch profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("full_name, email")
      .eq("user_id", user.id)
      .maybeSingle();
    setProfile(profileData);

    // Fetch enrolled courses with course details
    const { data: enrollments } = await supabase
      .from("course_enrollments")
      .select(`
        id,
        progress,
        enrolled_at,
        course_id,
        courses (
          id,
          title
        )
      `)
      .eq("user_id", user.id);

    if (enrollments) {
      const courses = enrollments.map(e => ({
        id: e.course_id,
        title: (e.courses as any)?.title || "Unknown Course",
        progress: e.progress || 0,
        enrolled_at: e.enrolled_at,
      }));
      setEnrolledCourses(courses);
    }

    // Calculate stats
    const enrolledCount = enrollments?.length || 0;
    const completedCount = enrollments?.filter(e => e.progress === 100).length || 0;

    // Calculate average quiz score
    const { data: attempts } = await supabase
      .from("student_quiz_attempts")
      .select("score, total_points")
      .eq("user_id", user.id)
      .not("completed_at", "is", null);

    let averageScore = 0;
    if (attempts && attempts.length > 0) {
      const totalPercentage = attempts.reduce((sum, a) => {
        const percentage = a.total_points > 0 ? (a.score / a.total_points) * 100 : 0;
        return sum + percentage;
      }, 0);
      averageScore = Math.round(totalPercentage / attempts.length);
    }

    setStats({
      enrolledCount,
      completedCount,
      averageScore,
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return `${Math.floor(diffDays / 30)} months ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-10">
        {/* Welcome Section */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {profile?.full_name || "Student"}!
          </h1>
          <p className="text-muted-foreground">
            Continue your learning journey and track your progress.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Enrolled Courses</p>
                <p className="text-2xl font-bold text-foreground">{stats.enrolledCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center">
                <Award className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-foreground">{stats.completedCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl p-6 shadow-card">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Average Quiz Score</p>
                <p className="text-2xl font-bold text-foreground">{stats.averageScore}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Continue Learning */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-foreground mb-6">Continue Learning</h2>
          {enrolledCourses.length === 0 ? (
            <div className="bg-card rounded-xl p-8 text-center shadow-card">
              <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-4">You haven't enrolled in any courses yet.</p>
              <Button onClick={() => navigate("/courses")}>Browse Courses</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {enrolledCourses.map((course) => (
                <div key={course.id} className="bg-card rounded-xl shadow-card overflow-hidden">
                  <div className="gradient-hero h-32 flex items-center justify-center">
                    <BookOpen className="w-12 h-12 text-primary-foreground" />
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold text-foreground mb-2">{course.title}</h3>
                    
                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="text-primary font-medium">{course.progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full gradient-hero rounded-full"
                          style={{ width: `${course.progress}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Enrolled: {formatDate(course.enrolled_at)}
                      </span>
                      <Button size="sm" className="gap-2" onClick={() => navigate(`/courses/${course.id}`)}>
                        <Play className="w-4 h-4" />
                        Continue
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Browse More Courses */}
        <div className="bg-accent rounded-xl p-8 text-center">
          <h2 className="text-2xl font-bold text-foreground mb-3">
            Ready to learn something new?
          </h2>
          <p className="text-muted-foreground mb-6">
            Explore our catalog of nursing courses and expand your knowledge.
          </p>
          <Button size="lg" className="gap-2" onClick={() => navigate("/courses")}>
            Browse Courses
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default StudentDashboard;
