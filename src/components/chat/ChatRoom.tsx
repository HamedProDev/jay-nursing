import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Users, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  profiles?: {
    full_name: string | null;
    email: string;
  };
}

interface OnlineUser {
  user_id: string;
  full_name: string | null;
  email: string;
}

interface ChatRoomProps {
  roomId: string;
  roomName: string;
}

const ChatRoom = ({ roomId, roomName }: ChatRoomProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!roomId || !user) return;

    fetchMessages();
    updatePresence();
    
    // Subscribe to new messages
    const messagesChannel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`
        },
        async (payload) => {
          // Fetch the profile for the new message
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, email')
            .eq('user_id', payload.new.user_id)
            .maybeSingle();
          
          const newMsg = {
            ...payload.new,
            profiles: profile
          } as Message;
          
          setMessages(prev => [...prev, newMsg]);
        }
      )
      .subscribe();

    // Subscribe to presence updates
    const presenceChannel = supabase.channel(`presence-${roomId}`)
      .on('presence', { event: 'sync' }, () => {
        const state = presenceChannel.presenceState();
        const users: OnlineUser[] = [];
        
        Object.values(state).forEach((presences: any[]) => {
          presences.forEach(presence => {
            if (!users.find(u => u.user_id === presence.user_id)) {
              users.push({
                user_id: presence.user_id,
                full_name: presence.full_name,
                email: presence.email
              });
            }
          });
        });
        
        setOnlineUsers(users);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED' && user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, email')
            .eq('user_id', user.id)
            .maybeSingle();
          
          await presenceChannel.track({
            user_id: user.id,
            full_name: profile?.full_name,
            email: profile?.email,
            online_at: new Date().toISOString()
          });
        }
      });

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [roomId, user]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchMessages = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('messages')
      .select(`
        id,
        content,
        created_at,
        user_id,
        profiles!messages_user_id_fkey (
          full_name,
          email
        )
      `)
      .eq('room_id', roomId)
      .order('created_at', { ascending: true })
      .limit(100);

    if (error) {
      console.error('Error fetching messages:', error);
      // Fallback: fetch without join
      const { data: messagesOnly } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(100);
      
      setMessages(messagesOnly || []);
    } else {
      // Transform the data to match our interface
      const transformedMessages = data?.map(msg => ({
        id: msg.id,
        content: msg.content,
        created_at: msg.created_at,
        user_id: msg.user_id,
        profiles: Array.isArray(msg.profiles) ? msg.profiles[0] : msg.profiles
      })) || [];
      setMessages(transformedMessages);
    }
    setLoading(false);
  };

  const updatePresence = async () => {
    if (!user) return;
    
    // Upsert presence
    await supabase
      .from('user_presence')
      .upsert({
        user_id: user.id,
        room_id: roomId,
        is_online: true,
        last_seen: new Date().toISOString()
      }, { onConflict: 'user_id' });
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    const { error } = await supabase
      .from('messages')
      .insert({
        room_id: roomId,
        user_id: user.id,
        content: newMessage.trim()
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
      return;
    }

    setNewMessage("");
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="flex h-full">
      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border bg-card">
          <h2 className="font-semibold text-foreground"># {roomName}</h2>
          <p className="text-sm text-muted-foreground">{onlineUsers.length} online</p>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p>No messages yet. Start the conversation!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => {
                const isOwn = message.user_id === user?.id;
                return (
                  <div 
                    key={message.id} 
                    className={`flex gap-3 ${isOwn ? 'flex-row-reverse' : ''}`}
                  >
                    <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center text-sm font-medium ${
                      isOwn ? 'gradient-hero text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      {(message.profiles?.full_name || message.profiles?.email || '?').charAt(0).toUpperCase()}
                    </div>
                    <div className={`max-w-[70%] ${isOwn ? 'text-right' : ''}`}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-sm font-medium text-foreground ${isOwn ? 'order-2' : ''}`}>
                          {message.profiles?.full_name || message.profiles?.email || 'Unknown'}
                        </span>
                        <span className={`text-xs text-muted-foreground ${isOwn ? 'order-1' : ''}`}>
                          {formatTime(message.created_at)}
                        </span>
                      </div>
                      <div className={`rounded-lg px-4 py-2 ${
                        isOwn 
                          ? 'bg-primary text-primary-foreground' 
                          : 'bg-muted text-foreground'
                      }`}>
                        {message.content}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Input */}
        <form onSubmit={sendMessage} className="p-4 border-t border-border bg-card">
          <div className="flex gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1"
            />
            <Button type="submit" disabled={!newMessage.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>

      {/* Online Users Sidebar */}
      <div className="w-64 border-l border-border bg-card hidden lg:block">
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-foreground">Online Users</span>
          </div>
        </div>
        <ScrollArea className="h-[calc(100%-60px)]">
          <div className="p-4 space-y-3">
            {onlineUsers.map((onlineUser) => (
              <div key={onlineUser.user_id} className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                    {(onlineUser.full_name || onlineUser.email || '?').charAt(0).toUpperCase()}
                  </div>
                  <Circle className="w-3 h-3 text-success fill-success absolute -bottom-0.5 -right-0.5" />
                </div>
                <span className="text-sm text-foreground truncate">
                  {onlineUser.full_name || onlineUser.email}
                </span>
              </div>
            ))}
            {onlineUsers.length === 0 && (
              <p className="text-sm text-muted-foreground">No users online</p>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  );
};

export default ChatRoom;
