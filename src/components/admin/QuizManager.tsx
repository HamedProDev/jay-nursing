import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Plus, 
  Trash2, 
  Edit, 
  FileText, 
  CheckCircle,
  GripVertical
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Course {
  id: string;
  title: string;
}

interface Quiz {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  passing_score: number;
  time_limit_minutes: number | null;
  is_published: boolean;
}

interface Question {
  id: string;
  quiz_id: string;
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

const QuizManager = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isQuizDialogOpen, setIsQuizDialogOpen] = useState(false);
  const [isQuestionsDialogOpen, setIsQuestionsDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [options, setOptions] = useState<Map<string, Option[]>>(new Map());
  
  // Form states
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [passingScore, setPassingScore] = useState(70);
  const [timeLimit, setTimeLimit] = useState<number | undefined>();
  const [isPublished, setIsPublished] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchQuizzes();
    }
  }, [selectedCourse]);

  const fetchCourses = async () => {
    const { data } = await supabase
      .from('courses')
      .select('id, title')
      .order('title');
    setCourses(data || []);
    setLoading(false);
  };

  const fetchQuizzes = async () => {
    const { data } = await supabase
      .from('quizzes')
      .select('*')
      .eq('course_id', selectedCourse)
      .order('created_at');
    setQuizzes(data || []);
  };

  const fetchQuestions = async (quizId: string) => {
    const { data: questionsData } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('quiz_id', quizId)
      .order('order_index');
    
    setQuestions(questionsData || []);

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
    } else {
      setOptions(new Map());
    }
  };

  const handleCreateQuiz = async () => {
    if (!selectedCourse || !quizTitle.trim()) return;

    const { data, error } = await supabase
      .from('quizzes')
      .insert({
        course_id: selectedCourse,
        title: quizTitle,
        description: quizDescription || null,
        passing_score: passingScore,
        time_limit_minutes: timeLimit || null,
        is_published: isPublished
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Error", description: "Failed to create quiz", variant: "destructive" });
      return;
    }

    setQuizzes(prev => [...prev, data]);
    resetQuizForm();
    setIsQuizDialogOpen(false);
    toast({ title: "Quiz Created", description: "Now add questions to your quiz" });
  };

  const handleUpdateQuiz = async () => {
    if (!editingQuiz) return;

    const { error } = await supabase
      .from('quizzes')
      .update({
        title: quizTitle,
        description: quizDescription || null,
        passing_score: passingScore,
        time_limit_minutes: timeLimit || null,
        is_published: isPublished
      })
      .eq('id', editingQuiz.id);

    if (error) {
      toast({ title: "Error", description: "Failed to update quiz", variant: "destructive" });
      return;
    }

    fetchQuizzes();
    resetQuizForm();
    setIsQuizDialogOpen(false);
    toast({ title: "Quiz Updated" });
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!confirm("Delete this quiz and all its questions?")) return;

    const { error } = await supabase.from('quizzes').delete().eq('id', quizId);
    if (error) {
      toast({ title: "Error", description: "Failed to delete quiz", variant: "destructive" });
      return;
    }

    setQuizzes(prev => prev.filter(q => q.id !== quizId));
    toast({ title: "Quiz Deleted" });
  };

  const openQuizDialog = (quiz?: Quiz) => {
    if (quiz) {
      setEditingQuiz(quiz);
      setQuizTitle(quiz.title);
      setQuizDescription(quiz.description || "");
      setPassingScore(quiz.passing_score);
      setTimeLimit(quiz.time_limit_minutes || undefined);
      setIsPublished(quiz.is_published);
    } else {
      resetQuizForm();
    }
    setIsQuizDialogOpen(true);
  };

  const resetQuizForm = () => {
    setEditingQuiz(null);
    setQuizTitle("");
    setQuizDescription("");
    setPassingScore(70);
    setTimeLimit(undefined);
    setIsPublished(false);
  };

  const openQuestionsDialog = async (quiz: Quiz) => {
    setEditingQuiz(quiz);
    await fetchQuestions(quiz.id);
    setIsQuestionsDialogOpen(true);
  };

  const handleAddQuestion = async () => {
    if (!editingQuiz) return;

    const { data, error } = await supabase
      .from('quiz_questions')
      .insert({
        quiz_id: editingQuiz.id,
        question: "New Question",
        points: 1,
        order_index: questions.length
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Error", description: "Failed to add question", variant: "destructive" });
      return;
    }

    // Add default options
    const defaultOptions = [
      { question_id: data.id, option_text: "Option A", is_correct: true, order_index: 0 },
      { question_id: data.id, option_text: "Option B", is_correct: false, order_index: 1 },
      { question_id: data.id, option_text: "Option C", is_correct: false, order_index: 2 },
      { question_id: data.id, option_text: "Option D", is_correct: false, order_index: 3 }
    ];

    const { data: optionsData } = await supabase
      .from('quiz_options')
      .insert(defaultOptions)
      .select();

    setQuestions(prev => [...prev, data]);
    setOptions(prev => new Map(prev.set(data.id, optionsData || [])));
  };

  const handleUpdateQuestion = async (questionId: string, questionText: string, points: number) => {
    await supabase
      .from('quiz_questions')
      .update({ question: questionText, points })
      .eq('id', questionId);

    setQuestions(prev => prev.map(q => 
      q.id === questionId ? { ...q, question: questionText, points } : q
    ));
  };

  const handleDeleteQuestion = async (questionId: string) => {
    await supabase.from('quiz_questions').delete().eq('id', questionId);
    setQuestions(prev => prev.filter(q => q.id !== questionId));
    setOptions(prev => {
      const newMap = new Map(prev);
      newMap.delete(questionId);
      return newMap;
    });
  };

  const handleUpdateOption = async (optionId: string, optionText: string, isCorrect: boolean) => {
    await supabase
      .from('quiz_options')
      .update({ option_text: optionText, is_correct: isCorrect })
      .eq('id', optionId);

    // Update local state
    setOptions(prev => {
      const newMap = new Map(prev);
      for (const [qId, opts] of newMap) {
        const optIndex = opts.findIndex(o => o.id === optionId);
        if (optIndex !== -1) {
          // If setting this option as correct, unset others
          const updatedOpts = opts.map(o => ({
            ...o,
            is_correct: o.id === optionId ? isCorrect : (isCorrect ? false : o.is_correct),
            option_text: o.id === optionId ? optionText : o.option_text
          }));
          newMap.set(qId, updatedOpts);
          break;
        }
      }
      return newMap;
    });
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>;
  }

  return (
    <div className="space-y-6">
      {/* Course Selection */}
      <div className="flex items-center gap-4">
        <div className="flex-1 max-w-xs">
          <Label>Select Course</Label>
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map(course => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedCourse && (
          <Button onClick={() => openQuizDialog()} className="mt-6">
            <Plus className="w-4 h-4 mr-2" />
            Add Quiz
          </Button>
        )}
      </div>

      {/* Quizzes List */}
      {selectedCourse && (
        <div className="space-y-4">
          {quizzes.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">No quizzes yet</h3>
                <p className="text-muted-foreground mb-4">Create your first quiz for this course</p>
                <Button onClick={() => openQuizDialog()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Quiz
                </Button>
              </CardContent>
            </Card>
          ) : (
            quizzes.map(quiz => (
              <Card key={quiz.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-foreground">{quiz.title}</h3>
                        {quiz.is_published ? (
                          <span className="px-2 py-0.5 text-xs bg-success/10 text-success rounded-full">Published</span>
                        ) : (
                          <span className="px-2 py-0.5 text-xs bg-muted text-muted-foreground rounded-full">Draft</span>
                        )}
                      </div>
                      {quiz.description && (
                        <p className="text-sm text-muted-foreground">{quiz.description}</p>
                      )}
                      <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                        <span>Pass: {quiz.passing_score}%</span>
                        {quiz.time_limit_minutes && <span>Time: {quiz.time_limit_minutes} min</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => openQuestionsDialog(quiz)}>
                        <FileText className="w-4 h-4 mr-1" />
                        Questions
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openQuizDialog(quiz)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteQuiz(quiz.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Quiz Dialog */}
      <Dialog open={isQuizDialogOpen} onOpenChange={setIsQuizDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingQuiz ? 'Edit Quiz' : 'Create Quiz'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input value={quizTitle} onChange={e => setQuizTitle(e.target.value)} placeholder="Quiz title" />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Textarea value={quizDescription} onChange={e => setQuizDescription(e.target.value)} placeholder="Brief description" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Passing Score (%)</Label>
                <Input type="number" value={passingScore} onChange={e => setPassingScore(Number(e.target.value))} min={0} max={100} />
              </div>
              <div>
                <Label>Time Limit (minutes)</Label>
                <Input type="number" value={timeLimit || ''} onChange={e => setTimeLimit(e.target.value ? Number(e.target.value) : undefined)} placeholder="No limit" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={isPublished} onCheckedChange={setIsPublished} />
              <Label>Published (visible to students)</Label>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsQuizDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingQuiz ? handleUpdateQuiz : handleCreateQuiz}>
                {editingQuiz ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Questions Dialog */}
      <Dialog open={isQuestionsDialogOpen} onOpenChange={setIsQuestionsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Questions - {editingQuiz?.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {questions.map((question, qIndex) => (
              <Card key={question.id}>
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <GripVertical className="w-5 h-5 text-muted-foreground mt-2" />
                    <div className="flex-1 space-y-3">
                      <div className="flex gap-2">
                        <Input 
                          value={question.question}
                          onChange={e => handleUpdateQuestion(question.id, e.target.value, question.points)}
                          placeholder="Question text"
                          className="flex-1"
                        />
                        <Input
                          type="number"
                          value={question.points}
                          onChange={e => handleUpdateQuestion(question.id, question.question, Number(e.target.value))}
                          className="w-20"
                          min={1}
                        />
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteQuestion(question.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                      
                      {/* Options */}
                      <div className="space-y-2 pl-4">
                        {(options.get(question.id) || []).map(opt => (
                          <div key={opt.id} className="flex items-center gap-2">
                            <button
                              onClick={() => handleUpdateOption(opt.id, opt.option_text, true)}
                              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                                opt.is_correct 
                                  ? 'border-success bg-success text-white' 
                                  : 'border-muted-foreground/30 hover:border-primary/50'
                              }`}
                            >
                              {opt.is_correct && <CheckCircle className="w-4 h-4" />}
                            </button>
                            <Input
                              value={opt.option_text}
                              onChange={e => handleUpdateOption(opt.id, e.target.value, opt.is_correct)}
                              className="flex-1"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            <Button onClick={handleAddQuestion} variant="outline" className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Add Question
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default QuizManager;
