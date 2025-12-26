import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Users, Circle, Paperclip, Image, FileText, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Message {
  id: string;
  content: string;
  created_at: string;
  user_id: string;
  attachment_url?: string | null;
  attachment_type?: string | null;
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
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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
        attachment_url,
        attachment_type,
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
        attachment_url: msg.attachment_url,
        attachment_type: msg.attachment_type,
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

  const uploadFile = async (file: File): Promise<{ url: string; type: string } | null> => {
    if (!user) return null;
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
      .from('chat-attachments')
      .upload(fileName, file);
    
    if (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload file",
        variant: "destructive"
      });
      return null;
    }
    
    const { data: { publicUrl } } = supabase.storage
      .from('chat-attachments')
      .getPublicUrl(data.path);
    
    const isImage = file.type.startsWith('image/');
    return { url: publicUrl, type: isImage ? 'image' : 'document' };
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Maximum file size is 10MB",
          variant: "destructive"
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !user) return;

    setUploading(true);
    
    let attachmentData: { url: string; type: string } | null = null;
    
    if (selectedFile) {
      attachmentData = await uploadFile(selectedFile);
      if (!attachmentData && !newMessage.trim()) {
        setUploading(false);
        return;
      }
    }

    const { error } = await supabase
      .from('messages')
      .insert({
        room_id: roomId,
        user_id: user.id,
        content: newMessage.trim() || (attachmentData ? 'Sent an attachment' : ''),
        attachment_url: attachmentData?.url || null,
        attachment_type: attachmentData?.type || null
      });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
      setUploading(false);
      return;
    }

    setNewMessage("");
    setSelectedFile(null);
    setUploading(false);
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderAttachment = (message: Message) => {
    if (!message.attachment_url) return null;
    
    if (message.attachment_type === 'image') {
      return (
        <img 
          src={message.attachment_url} 
          alt="Attachment" 
          className="max-w-[200px] rounded-lg mt-2 cursor-pointer hover:opacity-90"
          onClick={() => window.open(message.attachment_url!, '_blank')}
        />
      );
    }
    
    return (
      <a 
        href={message.attachment_url} 
        target="_blank" 
        rel="noopener noreferrer"
        className="flex items-center gap-2 mt-2 text-sm underline hover:no-underline"
      >
        <FileText className="w-4 h-4" />
        View Document
      </a>
    );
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
                        {message.content !== 'Sent an attachment' && message.content}
                        {renderAttachment(message)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        {/* Selected File Preview */}
        {selectedFile && (
          <div className="px-4 py-2 bg-muted/50 border-t border-border flex items-center gap-2">
            {selectedFile.type.startsWith('image/') ? (
              <Image className="w-4 h-4 text-muted-foreground" />
            ) : (
              <FileText className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="text-sm text-foreground truncate flex-1">{selectedFile.name}</span>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6" 
              onClick={() => setSelectedFile(null)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Input */}
        <form onSubmit={sendMessage} className="p-4 border-t border-border bg-card">
          <div className="flex gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.txt"
            />
            <Button 
              type="button" 
              variant="ghost" 
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              <Paperclip className="w-4 h-4" />
            </Button>
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1"
              disabled={uploading}
            />
            <Button type="submit" disabled={(!newMessage.trim() && !selectedFile) || uploading}>
              {uploading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>
              ) : (
                <Send className="w-4 h-4" />
              )}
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