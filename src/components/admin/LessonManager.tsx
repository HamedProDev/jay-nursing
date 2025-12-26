import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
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
  BookOpen, 
  GripVertical,
  Video,
  FileText
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Course {
  id: string;
  title: string;
}

interface Lesson {
  id: string;
  course_id: string;
  title: string;
  content: string | null;
  video_url: string | null;
  order_index: number;
}

const LessonManager = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  
  // Form states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  
  const { toast } = useToast();

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchLessons();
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

  const fetchLessons = async () => {
    const { data } = await supabase
      .from('course_lessons')
      .select('*')
      .eq('course_id', selectedCourse)
      .order('order_index');
    setLessons(data || []);
  };

  const handleCreateLesson = async () => {
    if (!selectedCourse || !title.trim()) return;

    const { data, error } = await supabase
      .from('course_lessons')
      .insert({
        course_id: selectedCourse,
        title,
        content: content || null,
        video_url: videoUrl || null,
        order_index: lessons.length
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Error", description: "Failed to create lesson", variant: "destructive" });
      return;
    }

    setLessons(prev => [...prev, data]);
    resetForm();
    setIsDialogOpen(false);
    toast({ title: "Lesson Created" });
  };

  const handleUpdateLesson = async () => {
    if (!editingLesson) return;

    const { error } = await supabase
      .from('course_lessons')
      .update({
        title,
        content: content || null,
        video_url: videoUrl || null
      })
      .eq('id', editingLesson.id);

    if (error) {
      toast({ title: "Error", description: "Failed to update lesson", variant: "destructive" });
      return;
    }

    fetchLessons();
    resetForm();
    setIsDialogOpen(false);
    toast({ title: "Lesson Updated" });
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm("Delete this lesson?")) return;

    const { error } = await supabase.from('course_lessons').delete().eq('id', lessonId);
    if (error) {
      toast({ title: "Error", description: "Failed to delete lesson", variant: "destructive" });
      return;
    }

    setLessons(prev => prev.filter(l => l.id !== lessonId));
    toast({ title: "Lesson Deleted" });
  };

  const openDialog = (lesson?: Lesson) => {
    if (lesson) {
      setEditingLesson(lesson);
      setTitle(lesson.title);
      setContent(lesson.content || "");
      setVideoUrl(lesson.video_url || "");
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setEditingLesson(null);
    setTitle("");
    setContent("");
    setVideoUrl("");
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
          <Button onClick={() => openDialog()} className="mt-6">
            <Plus className="w-4 h-4 mr-2" />
            Add Lesson
          </Button>
        )}
      </div>

      {/* Lessons List */}
      {selectedCourse && (
        <div className="space-y-3">
          {lessons.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">No lessons yet</h3>
                <p className="text-muted-foreground mb-4">Create your first lesson for this course</p>
                <Button onClick={() => openDialog()}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Lesson
                </Button>
              </CardContent>
            </Card>
          ) : (
            lessons.map((lesson, index) => (
              <Card key={lesson.id}>
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <GripVertical className="w-5 h-5 text-muted-foreground" />
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-semibold">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{lesson.title}</h3>
                      <div className="flex gap-3 mt-1">
                        {lesson.video_url && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Video className="w-3 h-3" /> Video
                          </span>
                        )}
                        {lesson.content && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <FileText className="w-3 h-3" /> Content
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => openDialog(lesson)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteLesson(lesson.id)}>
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

      {/* Lesson Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingLesson ? 'Edit Lesson' : 'Create Lesson'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Lesson title" />
            </div>
            <div>
              <Label>Video URL (optional)</Label>
              <Input 
                value={videoUrl} 
                onChange={e => setVideoUrl(e.target.value)} 
                placeholder="YouTube or Vimeo embed URL" 
              />
              <p className="text-xs text-muted-foreground mt-1">
                Use embed URLs like: https://www.youtube.com/embed/VIDEO_ID
              </p>
            </div>
            <div>
              <Label>Content</Label>
              <Textarea 
                value={content} 
                onChange={e => setContent(e.target.value)} 
                placeholder="Lesson content..."
                rows={8}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button onClick={editingLesson ? handleUpdateLesson : handleCreateLesson}>
                {editingLesson ? 'Update' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LessonManager;
