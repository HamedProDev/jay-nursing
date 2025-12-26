import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Hash, Plus, MessageSquare, Users, MessageCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import UserList from "./UserList";

interface ChatRoom {
  id: string;
  name: string;
  description: string | null;
}

interface Conversation {
  id: string;
  participant_one: string;
  participant_two: string;
  updated_at: string;
  other_user?: {
    user_id: string;
    full_name: string | null;
    email: string;
  };
  unread_count?: number;
}

interface ChatSidebarProps {
  selectedRoom: string | null;
  selectedConversation: string | null;
  onRoomSelect: (roomId: string, roomName: string) => void;
  onConversationSelect: (conversationId: string, userName: string, userEmail: string) => void;
}

const ChatSidebar = ({ 
  selectedRoom, 
  selectedConversation,
  onRoomSelect, 
  onConversationSelect 
}: ChatSidebarProps) => {
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [newRoomName, setNewRoomName] = useState("");
  const [newRoomDescription, setNewRoomDescription] = useState("");
  const [isRoomDialogOpen, setIsRoomDialogOpen] = useState(false);
  const [isUserListOpen, setIsUserListOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("rooms");
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchRooms();
    fetchConversations();
  }, [user]);

  const fetchRooms = async () => {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select('id, name, description')
      .eq('is_public', true)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching rooms:', error);
    } else {
      setRooms(data || []);
      if (data && data.length > 0 && !selectedRoom && !selectedConversation) {
        onRoomSelect(data[0].id, data[0].name);
      }
    }
    setLoading(false);
  };

  const fetchConversations = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .or(`participant_one.eq.${user.id},participant_two.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching conversations:', error);
      return;
    }

    // Fetch other user profiles and unread counts
    const conversationsWithUsers = await Promise.all(
      (data || []).map(async (conv) => {
        const otherUserId = conv.participant_one === user.id 
          ? conv.participant_two 
          : conv.participant_one;

        const { data: profile } = await supabase
          .from('profiles')
          .select('user_id, full_name, email')
          .eq('user_id', otherUserId)
          .maybeSingle();

        const { count } = await supabase
          .from('private_messages')
          .select('*', { count: 'exact', head: true })
          .eq('conversation_id', conv.id)
          .eq('is_read', false)
          .neq('sender_id', user.id);

        return {
          ...conv,
          other_user: profile || undefined,
          unread_count: count || 0
        };
      })
    );

    setConversations(conversationsWithUsers);
  };

  const createRoom = async () => {
    if (!newRoomName.trim()) return;

    const { data, error } = await supabase
      .from('chat_rooms')
      .insert({
        name: newRoomName.trim(),
        description: newRoomDescription.trim() || null,
        is_public: true
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Failed to create room",
        variant: "destructive"
      });
      return;
    }

    setRooms(prev => [...prev, data]);
    setNewRoomName("");
    setNewRoomDescription("");
    setIsRoomDialogOpen(false);
    toast({
      title: "Room Created",
      description: `#${data.name} has been created`
    });
  };

  const handleNewConversation = (conversationId: string, userName: string, userEmail: string) => {
    fetchConversations();
    onConversationSelect(conversationId, userName, userEmail);
    setActiveTab("messages");
  };

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          <span className="font-semibold text-foreground">Chat</span>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-2 mx-2 mt-2">
          <TabsTrigger value="rooms" className="text-xs">
            <Hash className="w-3 h-3 mr-1" />
            Rooms
          </TabsTrigger>
          <TabsTrigger value="messages" className="text-xs relative">
            <MessageCircle className="w-3 h-3 mr-1" />
            DMs
            {conversations.some(c => (c.unread_count || 0) > 0) && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full"></span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Rooms Tab */}
        <TabsContent value="rooms" className="flex-1 flex flex-col m-0">
          <div className="p-2 flex justify-end">
            {isAdmin && (
              <Dialog open={isRoomDialogOpen} onOpenChange={setIsRoomDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Plus className="w-4 h-4 mr-1" />
                    New
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create New Room</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-2 block">
                        Room Name
                      </label>
                      <Input
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        placeholder="e.g., study-group"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-2 block">
                        Description (optional)
                      </label>
                      <Input
                        value={newRoomDescription}
                        onChange={(e) => setNewRoomDescription(e.target.value)}
                        placeholder="What's this room about?"
                      />
                    </div>
                    <Button onClick={createRoom} className="w-full">
                      Create Room
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : rooms.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  No rooms available
                </div>
              ) : (
                rooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => onRoomSelect(room.id, room.name)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-colors ${
                      selectedRoom === room.id && !selectedConversation
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-accent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Hash className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{room.name}</span>
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Direct Messages Tab */}
        <TabsContent value="messages" className="flex-1 flex flex-col m-0">
          <div className="p-2 flex justify-end">
            <Button variant="ghost" size="sm" onClick={() => setIsUserListOpen(true)}>
              <Plus className="w-4 h-4 mr-1" />
              New
            </Button>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-2 space-y-1">
              {conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                  <Button 
                    variant="link" 
                    size="sm" 
                    onClick={() => setIsUserListOpen(true)}
                    className="mt-2"
                  >
                    Start a conversation
                  </Button>
                </div>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => onConversationSelect(
                      conv.id, 
                      conv.other_user?.full_name || '', 
                      conv.other_user?.email || ''
                    )}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selectedConversation === conv.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-accent text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                      selectedConversation === conv.id
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {(conv.other_user?.full_name || conv.other_user?.email || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="truncate block text-sm font-medium">
                        {conv.other_user?.full_name || conv.other_user?.email || 'Unknown'}
                      </span>
                    </div>
                    {(conv.unread_count || 0) > 0 && (
                      <span className="w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
                        {conv.unread_count}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* User List Dialog */}
      <UserList
        isOpen={isUserListOpen}
        onClose={() => setIsUserListOpen(false)}
        onStartConversation={handleNewConversation}
      />
    </div>
  );
};

export default ChatSidebar;
