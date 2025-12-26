import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import ChatSidebar from "@/components/chat/ChatSidebar";
import ChatRoom from "@/components/chat/ChatRoom";
import DirectMessage from "@/components/chat/DirectMessage";
import { MessageSquare } from "lucide-react";

const Chat = () => {
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [selectedRoomName, setSelectedRoomName] = useState<string>("");
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [selectedUserName, setSelectedUserName] = useState<string>("");
  const [selectedUserEmail, setSelectedUserEmail] = useState<string>("");
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    navigate("/auth");
    return null;
  }

  const handleRoomSelect = (roomId: string, roomName: string) => {
    setSelectedRoom(roomId);
    setSelectedRoomName(roomName);
    setSelectedConversation(null);
  };

  const handleConversationSelect = (conversationId: string, userName: string, userEmail: string) => {
    setSelectedConversation(conversationId);
    setSelectedUserName(userName);
    setSelectedUserEmail(userEmail);
    setSelectedRoom(null);
  };

  const handleBackFromDM = () => {
    setSelectedConversation(null);
    // Select first room if available
    if (selectedRoom) {
      // Already has a room selected, just clear conversation
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <div className="flex-1 flex overflow-hidden">
        <ChatSidebar 
          selectedRoom={selectedRoom}
          selectedConversation={selectedConversation}
          onRoomSelect={handleRoomSelect}
          onConversationSelect={handleConversationSelect}
        />
        
        <div className="flex-1">
          {selectedConversation ? (
            <DirectMessage 
              conversationId={selectedConversation}
              recipientName={selectedUserName}
              recipientEmail={selectedUserEmail}
              onBack={handleBackFromDM}
            />
          ) : selectedRoom ? (
            <ChatRoom roomId={selectedRoom} roomName={selectedRoomName} />
          ) : (
            <div className="h-full flex items-center justify-center bg-muted/30">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Welcome to Chat
                </h2>
                <p className="text-muted-foreground">
                  Select a room or start a direct message
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
