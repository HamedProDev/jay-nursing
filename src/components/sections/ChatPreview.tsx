import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Message {
  id: string;
  sender: string;
  content: string;
  isSent: boolean;
  timestamp: string;
}

interface UserStats {
  coursesCount: number;
  lessonsCount: number;
  averageScore: number;
  overallProgress: number;
}

const ChatPreview = () => {
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [userStats, setUserStats] = useState<UserStats>({
    coursesCount: 0,
    lessonsCount: 0,
    averageScore: 0,
    overallProgress: 0,
  });
  const [profile, setProfile] = useState<{ full_name: string | null } | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchMessages();
    fetchOnlineCount();
    if (user) {
      fetchUserStats();
      fetchProfile();
    }
  }, [user]);

  const fetchMessages = async () => {
    // Get a general room or first public room
    const { data: rooms } = await supabase
      .from("chat_rooms")
      .select("id")
      .eq("is_public", true)
      .limit(1);

    if (rooms && rooms.length > 0) {
      const { data: messagesData } = await supabase
        .from("messages")
        .select(`
          id,
          content,
          created_at,
          user_id,
          profiles!inner (full_name)
        `)
        .eq("room_id", rooms[0].id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (messagesData) {
        const formattedMessages = messagesData.reverse().map(m => ({
          id: m.id,
          sender: (m.profiles as any)?.full_name || "Anonymous",
          content: m.content,
          isSent: m.user_id === user?.id,
          timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
        setMessages(formattedMessages);
      }
    }
  };

  const fetchOnlineCount = async () => {
    const { count } = await supabase
      .from("user_presence")
      .select("*", { count: "exact", head: true })
      .eq("is_online", true);
    setOnlineCount(count || 0);
  };

  const fetchProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .maybeSingle();
    setProfile(data);
  };

  const fetchUserStats = async () => {
    if (!user) return;

    // Fetch enrolled courses
    const { data: enrollments } = await supabase
      .from("course_enrollments")
      .select("progress, course_id")
      .eq("user_id", user.id);

    const coursesCount = enrollments?.length || 0;

    // Calculate overall progress
    let overallProgress = 0;
    if (enrollments && enrollments.length > 0) {
      const totalProgress = enrollments.reduce((sum, e) => sum + (e.progress || 0), 0);
      overallProgress = Math.round(totalProgress / enrollments.length);
    }

    // Count lessons from enrolled courses
    let lessonsCount = 0;
    if (enrollments && enrollments.length > 0) {
      const courseIds = enrollments.map(e => e.course_id);
      const { count } = await supabase
        .from("course_lessons")
        .select("*", { count: "exact", head: true })
        .in("course_id", courseIds);
      lessonsCount = count || 0;
    }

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

    setUserStats({
      coursesCount,
      lessonsCount,
      averageScore,
      overallProgress,
    });
  };

  const getInitials = (name: string | null) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <section id="community" className="mb-16">
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Chat Container */}
          <div className="lg:col-span-2">
            <h2 className="text-2xl md:text-3xl font-bold text-primary-dark mb-8 pb-3 border-b-2 border-secondary">
              Community Chat
            </h2>
            
            <div className="bg-card rounded-lg shadow-card overflow-hidden">
              {/* Chat Header */}
              <div className="gradient-hero text-primary-foreground px-5 py-4 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" />
                  <span className="font-semibold">General Discussion</span>
                </div>
                <div className="flex items-center gap-2 text-sm opacity-90">
                  <Users className="w-4 h-4" />
                  <span>{onlineCount} online</span>
                </div>
              </div>
              
              {/* Chat Messages */}
              <div className="h-80 p-5 overflow-y-auto bg-muted space-y-4">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <p>No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div
                      key={message.id}
                      className={`max-w-[80%] ${message.isSent ? "ml-auto" : ""}`}
                    >
                      {!message.isSent && (
                        <p className="text-xs text-muted-foreground mb-1">{message.sender}</p>
                      )}
                      <div
                        className={`p-3 rounded-2xl shadow-sm ${
                          message.isSent
                            ? "bg-primary-light text-primary-foreground rounded-br-none"
                            : "bg-card rounded-bl-none"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                      </div>
                      <p className={`text-xs text-muted-foreground mt-1 ${message.isSent ? "text-right" : ""}`}>
                        {message.timestamp}
                      </p>
                    </div>
                  ))
                )}
              </div>
              
              {/* Chat Input */}
              <div className="flex gap-3 p-4 border-t border-border">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder={user ? "Type a message..." : "Login to chat..."}
                  disabled={!user}
                  className="flex-1 px-4 py-2 rounded-full border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                />
                <Button variant="chat" size="icon" disabled={!user}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
          
          {/* User Account Preview */}
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-primary-dark mb-8 pb-3 border-b-2 border-secondary">
              Your Progress
            </h2>
            
            <div className="bg-card rounded-lg shadow-card p-6">
              {user ? (
                <>
                  {/* User Info */}
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-full gradient-hero flex items-center justify-center text-primary-foreground text-2xl font-bold">
                      {getInitials(profile?.full_name)}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-dark">{profile?.full_name || "Student"}</h3>
                      <p className="text-muted-foreground text-sm">Nursing Student</p>
                    </div>
                  </div>
                  
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary">{userStats.coursesCount}</p>
                      <p className="text-sm text-muted-foreground">Courses</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary">{userStats.lessonsCount}</p>
                      <p className="text-sm text-muted-foreground">Lessons</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-primary">{userStats.averageScore}%</p>
                      <p className="text-sm text-muted-foreground">Avg Score</p>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="mt-6">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Overall Progress</span>
                      <span className="text-primary font-medium">{userStats.overallProgress}%</span>
                    </div>
                    <div className="h-3 bg-muted rounded-full overflow-hidden">
                      <div className="h-full gradient-hero rounded-full" style={{ width: `${userStats.overallProgress}%` }}></div>
                    </div>
                  </div>
                  
                  <Button className="w-full mt-6" onClick={() => navigate("/dashboard")}>Continue Learning</Button>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">Login to track your progress</p>
                  <Button onClick={() => navigate("/auth")}>Login</Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ChatPreview;
