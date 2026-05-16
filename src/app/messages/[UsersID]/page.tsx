'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import Link from "next/link"
import { Button, Input, message } from 'antd'
import "@/components/messages.css"

const { TextArea } = Input;

export default function MessagePage({ params }) {
  const db = createClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const fetchMessages = async (currentUserId: string, otherUserId: string) => {
    try {
      const { data, error } = await db
        .from('DirectMessages')
        .select(`
          MessageID,
          MessageText,
          SenderID,
          ReceiverID,
          IsRead,
          CreatedAt,
          Sender:Users!DirectMessages_SenderID_fkey(Username),
          Receiver:Users!DirectMessages_ReceiverID_fkey(Username)
        `)
        .or(`and(SenderID.eq.${currentUserId},ReceiverID.eq.${otherUserId}),and(SenderID.eq.${otherUserId},ReceiverID.eq.${currentUserId})`)
        .order('CreatedAt', { ascending: true });

      if (error) throw error;

      const formattedMessages = (data || []).map(msg => ({
        id: msg.MessageID,
        text: msg.MessageText,
        sender: msg.SenderID === currentUserId ? 'current' : 'other',
        timestamp: new Date(msg.CreatedAt).toLocaleString(),
        isRead: msg.IsRead,
        senderUsername: msg.Sender?.Username,
        receiverUsername: msg.Receiver?.Username
      }));

      setMessages(formattedMessages);
    } catch (error) {
      console.error('Error fetching messages:', error);
      messageApi.error('Failed to load messages');
    }
  };

  const subscribeToMessages = (currentUserId: string, otherUserId: string) => {
    const subscription = db
      .channel('direct-messages')
      .on('postgres_changes', 
        {
          event: 'INSERT',
          schema: 'public',
          table: 'DirectMessages',
          filter: `or(SenderID.eq.${currentUserId},ReceiverID.eq.${currentUserId})`
        },
        (payload) => {
          const newMsg = payload.new;
          if ((newMsg.SenderID === currentUserId && newMsg.ReceiverID === otherUserId) ||
              (newMsg.SenderID === otherUserId && newMsg.ReceiverID === currentUserId)) {
            
            db.from('Users')
              .select('Username')
              .eq('UsersID', newMsg.SenderID)
              .single()
              .then(({ data: userData }) => {
                const formattedMessage = {
                  id: newMsg.MessageID,
                  text: newMsg.MessageText,
                  sender: newMsg.SenderID === currentUserId ? 'current' : 'other',
                  timestamp: new Date(newMsg.CreatedAt).toLocaleString(),
                  isRead: newMsg.IsRead,
                  senderUsername: userData?.Username
                };
                
                setMessages(prev => [...prev, formattedMessage]);
              });
          }
        }
      )
      .subscribe();

    return subscription;
  };

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      try {
        const { data: currentUserData } = await db.auth.getUser();
        if (currentUserData?.user) {
          setCurrentUser(currentUserData.user);
        } else {
          messageApi.warning('Please log in to view messages');
          router.push('/login');
          return;
        }

        const { data: userData, error: userError } = await db
          .from('Users')
          .select('UsersID, Username')
          .eq('UsersID', params.UsersID)
          .single();

        if (userError || !userData) {
          messageApi.error('User not found');
          router.push('/works');
          return;
        }

        setUser(userData);

        await fetchMessages(currentUserData.user.id, params.UsersID);

        const subscription = subscribeToMessages(currentUserData.user.id, params.UsersID);

        return () => {
          subscription.unsubscribe();
        };

      } catch (err) {
        console.error('Error:', err);
        messageApi.error('Error loading data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params.UsersID]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) {
      messageApi.warning('Message cannot be empty');
      return;
    }

    if (!currentUser || !user) {
      messageApi.warning('Please log in to send messages');
      return;
    }

    setSending(true);
    try {
      const { error } = await db
        .from('DirectMessages')
        .insert([{
          SenderID: currentUser.id,
          ReceiverID: user.UsersID,
          MessageText: newMessage.trim(),
        }]);

      if (error) throw error;

      setNewMessage('');
      
    } catch (error) {
      console.error('Error sending message:', error);
      messageApi.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!user) return <div>User Not Found</div>;

  return (
    <div className="messages-page">
      {contextHolder}
      <div className="messages-container">
        <div className="messages-header">
          <Link href="/works" className="back-btn">← Back to Works</Link>
          <h1 className="chat-with-title">
            Chat with {user.Username}
          </h1>
        </div>

        <div className="messages-list">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`message-item ${message.sender === 'current' ? 'message-current' : 'message-other'}`}
            >
              <div className="message-bubble">
                <div className="message-text">{message.text}</div>
                <div className="message-time">{message.timestamp}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="message-input-container">
          <TextArea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            autoSize={{ minRows: 1, maxRows: 4 }}
            className="message-input"
            disabled={sending}
          />
          <Button
            onClick={handleSendMessage}
            className="send-button"
            loading={sending}
            disabled={sending}
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}