'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import { Button, Input, message } from 'antd'
import "@/components/workpage.css"

export default function CommentsIdeaSection({ ideaId }) {
  const db = createClient();
  const router = useRouter();
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState(null);
  const [userMap, setUserMap] = useState({});
  const [messageApi, contextHolder] = message.useMessage();

  const fetchComments = async () => {
    setLoading(true);
    const { data: commentsData, error } = await db
      .from('CommentsIdea')
      .select('*')
      .eq('IdeasID', ideaId)
      .order('CommID', { ascending: true });

    if (error) {
      messageApi.error('Error when uploading comments');
      setLoading(false);
      return;
    }

    setComments(commentsData || []);

    const userIds = [...new Set((commentsData || []).map(c => c.UsersID))];
    if (userIds.length) {
      const { data: users } = await db
        .from('Users')
        .select('UsersID, Username')
        .in('UsersID', userIds);
      const map = {};
      (users || []).forEach(u => map[u.UsersID] = u.Username);
      setUserMap(map);
    }
    setLoading(false);
  };

  useEffect(() => {
    const getUser = async () => {
      const { data, error } = await db.auth.getUser();
      if (!error && data && data.user) {
        setUser(data.user);
      }
    };
    getUser();
  }, []);

  useEffect(() => {
    fetchComments();
  }, [ideaId]);

    const handleUsernameClick = (userId: string) => {
    if (user && userId === user.id) {
      router.push('/profile');
    } else {
      router.push(`/users/${userId}`);
    }
  };

  const handleAddComment = async () => {
    if (!user) {
      messageApi.warning('Log in to add a comment');
      return;
    }
    if (!commentText.trim()) {
      messageApi.warning('The comment should not be empty.');
      return;
    }
    setSubmitting(true);
    const { error } = await db.from('CommentsIdea').insert([{
      UsersID: user.id,
      IdeasID: ideaId,
      CommText: commentText.trim()
    }]);
    setSubmitting(false);
    if (error) {
      messageApi.error(error.message);
      return;
    }
    setCommentText('');
    messageApi.success('The comment has been added!');
    fetchComments();
  };

  return (
    <div className="comments-section">
      {contextHolder}
      <h3>Comments</h3>
      <div className="comments-list">
        {loading ? (
          <div>Uploading comments...</div>
        ) : comments.length === 0 ? (
          <div style={{ color: '#aaa' }}>There are no comments yet.</div>
        ) : (
          comments.map(comm => (
            <div className="comment-item" key={comm.CommID}>
               <span 
                className="comment-author clickable-username"
                onClick={() => handleUsernameClick(comm.UsersID)}
                style={{ 
                  cursor: 'pointer', 
                  color: user && comm.UsersID === user.id ? '#1890ff' : '#666',
                  fontWeight: user && comm.UsersID === user.id ? '600' : 'normal'
                }}
              >
                {userMap[comm.UsersID] || 'User'}
                {user && comm.UsersID === user.id && " (You)"}:
              </span>
              <span className="comment-text">{comm.CommText}</span>
            </div>
          ))
        )}
      </div>
      <div className="comment-form">
        <Input.TextArea
          placeholder="Write a comment..."
          autoSize={{ minRows: 2, maxRows: 4 }}
          value={commentText}
          onChange={e => setCommentText(e.target.value)}
          maxLength={500}
        />
        <Button
          onClick={handleAddComment}
          loading={submitting}
          style={{ marginTop: 8 }}
        >
          Send
        </Button>
      </div>
    </div>
  );
}


