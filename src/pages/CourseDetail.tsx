import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  BookOpen, 
  Clock, 
  User, 
  Play, 
  CheckCircle, 
  FileText,
  ArrowLeft,
  GraduationCap
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Course {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  instructor_name: string | null;
  duration: string | null;
  level: string | null;
}

interface Lesson {
  id: string;
  title: string;
  content: string | null;
  video_url: string | null;
  order_index: number;
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  passing_score: number;
  time_limit_minutes: number | null;
  is_published: boolean;
}

interface QuizAttempt {
  id: string;
  quiz_id: string;
  score: number;
  total_points: number;
  passed: boolean;
  completed_at: string | null;
}

const CourseDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  useEffect(() => {
    if (id) {
      fetchCourseData();
    }
  }, [id, user]);

  const fetchCourseData = async () => {
    setLoading(true);
    try {
      // Fetch course
      const { data: courseData, error: courseError } = await supabase
        .from('courses')
        .select('*')
        .eq('id', id)
        .single();

      if (courseError) throw courseError;
      setCourse(courseData);

      // Fetch lessons
      const { data: lessonsData } = await supabase
        .from('course_lessons')
        .select('*')
        .eq('course_id', id)
        .order('order_index');

      setLessons(lessonsData || []);
      if (lessonsData && lessonsData.length > 0) {
        setActiveLesson(lessonsData[0]);
      }

      // Fetch quizzes
      const { data: quizzesData } = await supabase
        .from('quizzes')
        .select('*')
        .eq('course_id', id)
        .eq('is_published', true);

      setQuizzes(quizzesData || []);

      // Check enrollment and fetch attempts if logged in
      if (user) {
        const { data: enrollmentData } = await supabase
          .from('course_enrollments')
          .select('id')
          .eq('course_id', id)
          .eq('user_id', user.id)
          .maybeSingle();

        setIsEnrolled(!!enrollmentData);

        // Fetch quiz attempts
        if (quizzesData && quizzesData.length > 0) {
          const quizIds = quizzesData.map(q => q.id);
          const { data: attemptsData } = await supabase
            .from('student_quiz_attempts')
            .select('*')
            .eq('user_id', user.id)
            .in('quiz_id', quizIds);

          setQuizAttempts(attemptsData || []);
        }
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      toast({
        title: "Error",
        description: "Failed to load course",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnroll = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const { error } = await supabase
      .from('course_enrollments')
      .insert({
        course_id: id,
        user_id: user.id
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to enroll",
        variant: "destructive"
      });
      return;
    }

    setIsEnrolled(true);
    toast({
      title: "Enrolled!",
      description: "You can now access all course content"
    });
  };

  const getQuizAttempt = (quizId: string) => {
    return quizAttempts.find(a => a.quiz_id === quizId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Course not found</h1>
          <Button onClick={() => navigate('/courses')}>Back to Courses</Button>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8">
        {/* Back button */}
        <Button 
          variant="ghost" 
          onClick={() => navigate('/courses')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Courses
        </Button>

        {/* Course Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2">
            <h1 className="text-3xl font-bold text-foreground mb-4">{course.title}</h1>
            <p className="text-muted-foreground mb-6">{course.description}</p>
            
            <div className="flex flex-wrap gap-4 mb-6">
              {course.instructor_name && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <User className="w-4 h-4" />
                  <span>{course.instructor_name}</span>
                </div>
              )}
              {course.duration && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{course.duration}</span>
                </div>
              )}
              {course.level && (
                <Badge variant="secondary">{course.level}</Badge>
              )}
            </div>
          </div>

          <Card>
            <CardContent className="p-6">
              {course.image_url && (
                <img 
                  src={course.image_url} 
                  alt={course.title}
                  className="w-full h-40 object-cover rounded-lg mb-4"
                />
              )}
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-3xl font-bold text-primary">Free</p>
                  <p className="text-muted-foreground text-sm">Full access to all content</p>
                </div>
                {!isEnrolled ? (
                  <Button className="w-full" size="lg" onClick={handleEnroll}>
                    <GraduationCap className="w-5 h-5 mr-2" />
                    Start Learning
                  </Button>
                ) : (
                  <Button className="w-full" size="lg" variant="outline" disabled>
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Enrolled
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Course Content */}
        <Tabs defaultValue="lessons" className="space-y-6">
          <TabsList>
            <TabsTrigger value="lessons">
              <BookOpen className="w-4 h-4 mr-2" />
              Lessons ({lessons.length})
            </TabsTrigger>
            <TabsTrigger value="quizzes">
              <FileText className="w-4 h-4 mr-2" />
              Quizzes ({quizzes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lessons" className="space-y-6">
            {lessons.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No lessons yet</h3>
                  <p className="text-muted-foreground">Lessons will be added soon</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Lesson List */}
                <div className="space-y-2">
                  {lessons.map((lesson, index) => (
                    <button
                      key={lesson.id}
                      onClick={() => setActiveLesson(lesson)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${
                        activeLesson?.id === lesson.id 
                          ? 'border-primary bg-primary/5' 
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                          activeLesson?.id === lesson.id 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {index + 1}
                        </div>
                        <span className="font-medium text-foreground">{lesson.title}</span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Active Lesson Content */}
                <div className="lg:col-span-2">
                  {activeLesson && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Play className="w-5 h-5 text-primary" />
                          {activeLesson.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {activeLesson.video_url && (
                          <div className="aspect-video mb-6 bg-muted rounded-lg flex items-center justify-center">
                            <iframe
                              src={activeLesson.video_url}
                              className="w-full h-full rounded-lg"
                              allowFullScreen
                            />
                          </div>
                        )}
                        {activeLesson.content && (
                          <div className="prose prose-sm max-w-none text-foreground">
                            <p className="whitespace-pre-wrap">{activeLesson.content}</p>
                          </div>
                        )}
                        {!activeLesson.content && !activeLesson.video_url && (
                          <p className="text-muted-foreground text-center py-8">
                            No content available for this lesson yet.
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="quizzes" className="space-y-4">
            {quizzes.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">No quizzes yet</h3>
                  <p className="text-muted-foreground">Quizzes will be added soon</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map((quiz) => {
                  const attempt = getQuizAttempt(quiz.id);
                  return (
                    <Card key={quiz.id} className="hover:shadow-lg transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h3 className="font-semibold text-foreground mb-1">{quiz.title}</h3>
                            {quiz.description && (
                              <p className="text-sm text-muted-foreground">{quiz.description}</p>
                            )}
                          </div>
                          {attempt?.passed && (
                            <Badge className="bg-success text-success-foreground">Passed</Badge>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                          <span>Pass: {quiz.passing_score}%</span>
                          {quiz.time_limit_minutes && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {quiz.time_limit_minutes} min
                            </span>
                          )}
                        </div>

                        {attempt && (
                          <div className="mb-4 p-3 bg-muted rounded-lg">
                            <p className="text-sm">
                              Last Score: <span className="font-semibold">{attempt.score}/{attempt.total_points}</span>
                              {' '}({Math.round((attempt.score / attempt.total_points) * 100)}%)
                            </p>
                          </div>
                        )}

                        <Button 
                          className="w-full"
                          onClick={() => navigate(`/quiz/${quiz.id}`)}
                          disabled={!isEnrolled}
                        >
                          {attempt ? 'Retake Quiz' : 'Start Quiz'}
                        </Button>
                        {!isEnrolled && (
                          <p className="text-xs text-muted-foreground text-center mt-2">
                            Enroll to take this quiz
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default CourseDetail;
