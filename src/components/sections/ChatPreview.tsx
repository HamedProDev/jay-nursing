import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle, Users } from "lucide-react";

interface Message {
  id: number;
  sender: string;
  content: string;
  isSent: boolean;
  timestamp: string;
}

const sampleMessages: Message[] = [
  {
    id: 1,
    sender: "Sarah M.",
    content: "Does anyone have good resources for pharmacology study guides?",
    isSent: false,
    timestamp: "2:30 PM",
  },
  {
    id: 2,
    sender: "You",
    content: "I found the course materials really helpful! Also, try Quizlet for flashcards.",
    isSent: true,
    timestamp: "2:32 PM",
  },
  {
    id: 3,
    sender: "James K.",
    content: "Don't forget the practice quiz at the end of Module 3. It really helps!",
    isSent: false,
    timestamp: "2:35 PM",
  },
];

const ChatPreview = () => {
  const [messageInput, setMessageInput] = useState("");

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
                  <span>128 online</span>
                </div>
              </div>
              
              {/* Chat Messages */}
              <div className="h-80 p-5 overflow-y-auto bg-muted space-y-4">
                {sampleMessages.map((message) => (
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
                ))}
              </div>
              
              {/* Chat Input */}
              <div className="flex gap-3 p-4 border-t border-border">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2 rounded-full border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <Button variant="chat" size="icon">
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
              {/* User Info */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full gradient-hero flex items-center justify-center text-primary-foreground text-2xl font-bold">
                  JS
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-primary-dark">Jane Smith</h3>
                  <p className="text-muted-foreground text-sm">Nursing Student</p>
                </div>
              </div>
              
              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">3</p>
                  <p className="text-sm text-muted-foreground">Courses</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">12</p>
                  <p className="text-sm text-muted-foreground">Modules</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-primary">85%</p>
                  <p className="text-sm text-muted-foreground">Avg Score</p>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="mt-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Overall Progress</span>
                  <span className="text-primary font-medium">67%</span>
                </div>
                <div className="h-3 bg-muted rounded-full overflow-hidden">
                  <div className="h-full gradient-hero rounded-full" style={{ width: "67%" }}></div>
                </div>
              </div>
              
              <Button className="w-full mt-6">Continue Learning</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ChatPreview;
