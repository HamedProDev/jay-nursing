import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { 
  Clock, 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle,
  XCircle,
  Trophy,
  RotateCcw
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Quiz {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  passing_score: number;
  time_limit_minutes: number | null;
}

interface Question {
  id: string;
  question: string;
  points: number;
  order_index: number;
}

interface Option {
  id: string;
  question_id: string;
  option_text: string;
  is_correct: boolean;
  order_index: number;
}

const QuizPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [options, setOptions] = useState<Map<string, Option[]>>(new Map());
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<{
    score: number;
    totalPoints: number;
    passed: boolean;
    questionResults: Map<string, boolean>;
  } | null>(null);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (id) {
      fetchQuizData();
    }
  }, [id, user]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || showResults) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev === null || prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, showResults]);

  const fetchQuizData = async () => {
    setLoading(true);
    try {
      // Fetch quiz
      const { data: quizData, error: quizError } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', id)
        .single();

      if (quizError) throw quizError;
      setQuiz(quizData);

      if (quizData.time_limit_minutes) {
        setTimeLeft(quizData.time_limit_minutes * 60);
      }

      // Fetch questions
      const { data: questionsData, error: questionsError } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', id)
        .order('order_index');

      if (questionsError) throw questionsError;
      setQuestions(questionsData || []);

      // Fetch all options for these questions
      if (questionsData && questionsData.length > 0) {
        const questionIds = questionsData.map(q => q.id);
        const { data: optionsData } = await supabase
          .from('quiz_options')
          .select('*')
          .in('question_id', questionIds)
          .order('order_index');

        const optionsMap = new Map<string, Option[]>();
        optionsData?.forEach(opt => {
          const existing = optionsMap.get(opt.question_id) || [];
          optionsMap.set(opt.question_id, [...existing, opt]);
        });
        setOptions(optionsMap);
      }
    } catch (error) {
      console.error('Error fetching quiz:', error);
      toast({
        title: "Error",
        description: "Failed to load quiz",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerSelect = (questionId: string, optionId: string) => {
    setAnswers(new Map(answers.set(questionId, optionId)));
  };

  const handleSubmit = async () => {
    if (!quiz || !user || submitting) return;
    setSubmitting(true);

    try {
      // Calculate results
      let score = 0;
      let totalPoints = 0;
      const questionResults = new Map<string, boolean>();

      questions.forEach(question => {
        totalPoints += question.points;
        const selectedOptionId = answers.get(question.id);
        const questionOptions = options.get(question.id) || [];
        const correctOption = questionOptions.find(opt => opt.is_correct);
        
        const isCorrect = selectedOptionId === correctOption?.id;
        questionResults.set(question.id, isCorrect);
        if (isCorrect) {
          score += question.points;
        }
      });

      const percentage = totalPoints > 0 ? (score / totalPoints) * 100 : 0;
      const passed = percentage >= quiz.passing_score;

      // Save attempt
      const { data: attemptData, error: attemptError } = await supabase
        .from('student_quiz_attempts')
        .insert({
          quiz_id: quiz.id,
          user_id: user.id,
          score,
          total_points: totalPoints,
          passed,
          completed_at: new Date().toISOString()
        })
        .select()
        .single();

      if (attemptError) throw attemptError;

      // Save individual answers
      const answersToInsert = questions.map(question => {
        const selectedOptionId = answers.get(question.id);
        const questionOptions = options.get(question.id) || [];
        const correctOption = questionOptions.find(opt => opt.is_correct);
        
        return {
          attempt_id: attemptData.id,
          question_id: question.id,
          selected_option_id: selectedOptionId || null,
          is_correct: selectedOptionId === correctOption?.id
        };
      });

      await supabase
        .from('student_answers')
        .insert(answersToInsert);

      setResults({ score, totalPoints, passed, questionResults });
      setShowResults(true);

    } catch (error) {
      console.error('Error submitting quiz:', error);
      toast({
        title: "Error",
        description: "Failed to submit quiz",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleRetry = () => {
    setShowResults(false);
    setResults(null);
    setAnswers(new Map());
    setCurrentQuestionIndex(0);
    if (quiz?.time_limit_minutes) {
      setTimeLeft(quiz.time_limit_minutes * 60);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!quiz || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container py-20 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Quiz not found</h1>
          <Button onClick={() => navigate(-1)}>Go Back</Button>
        </div>
      </div>
    );
  }

  if (showResults && results) {
    const percentage = Math.round((results.score / results.totalPoints) * 100);
    
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-8 max-w-2xl">
          <Card>
            <CardContent className="p-8 text-center">
              <div className={`w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center ${
                results.passed ? 'bg-success/10' : 'bg-destructive/10'
              }`}>
                {results.passed ? (
                  <Trophy className="w-10 h-10 text-success" />
                ) : (
                  <XCircle className="w-10 h-10 text-destructive" />
                )}
              </div>
              
              <h1 className="text-2xl font-bold text-foreground mb-2">
                {results.passed ? 'Congratulations!' : 'Keep Practicing!'}
              </h1>
              <p className="text-muted-foreground mb-6">
                {results.passed 
                  ? 'You passed the quiz!' 
                  : `You need ${quiz.passing_score}% to pass`}
              </p>

              <div className="bg-muted rounded-lg p-6 mb-6">
                <p className="text-4xl font-bold text-foreground mb-2">{percentage}%</p>
                <p className="text-muted-foreground">
                  {results.score} / {results.totalPoints} points
                </p>
              </div>

              <div className="space-y-4 mb-8">
                <h3 className="font-semibold text-foreground text-left">Question Review:</h3>
                {questions.map((question, index) => {
                  const isCorrect = results.questionResults.get(question.id);
                  return (
                    <div 
                      key={question.id}
                      className={`p-4 rounded-lg border text-left ${
                        isCorrect ? 'border-success bg-success/5' : 'border-destructive bg-destructive/5'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {isCorrect ? (
                          <CheckCircle className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className="font-medium text-foreground">
                            {index + 1}. {question.question}
                          </p>
                          {!isCorrect && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Correct answer: {options.get(question.id)?.find(o => o.is_correct)?.option_text}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-4">
                <Button variant="outline" onClick={() => navigate(-1)} className="flex-1">
                  Back to Course
                </Button>
                <Button onClick={handleRetry} className="flex-1">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Retry Quiz
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const currentOptions = options.get(currentQuestion.id) || [];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8 max-w-2xl">
        {/* Quiz Header */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Exit Quiz
          </Button>
          {timeLeft !== null && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${
              timeLeft < 60 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
            }`}>
              <Clock className="w-4 h-4" />
              <span className="font-mono font-medium">{formatTime(timeLeft)}</span>
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
            <span>{currentQuestion.points} point{currentQuestion.points > 1 ? 's' : ''}</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Question Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-xl">{currentQuestion.question}</CardTitle>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={answers.get(currentQuestion.id) || ''}
              onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
            >
              {currentOptions.map((option) => (
                <div 
                  key={option.id}
                  className="flex items-center space-x-3 p-4 rounded-lg border border-border hover:border-primary/50 transition-colors cursor-pointer"
                  onClick={() => handleAnswerSelect(currentQuestion.id, option.id)}
                >
                  <RadioGroupItem value={option.id} id={option.id} />
                  <Label htmlFor={option.id} className="flex-1 cursor-pointer">
                    {option.option_text}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
            disabled={currentQuestionIndex === 0}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Previous
          </Button>

          {currentQuestionIndex === questions.length - 1 ? (
            <Button 
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
            >
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>

        {/* Question Navigator */}
        <div className="mt-8 p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground mb-3">Jump to question:</p>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, index) => {
              const isAnswered = answers.has(q.id);
              const isCurrent = index === currentQuestionIndex;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestionIndex(index)}
                  className={`w-10 h-10 rounded-lg text-sm font-medium transition-colors ${
                    isCurrent 
                      ? 'bg-primary text-primary-foreground' 
                      : isAnswered 
                        ? 'bg-success/20 text-success border border-success/30' 
                        : 'bg-background border border-border hover:border-primary/50'
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default QuizPage;
