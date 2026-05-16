'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import Link from "next/link"
import "@/components/workpage.css"
import { Button, message } from 'antd'
import CommentsIdeaSection from '@/components/IdeaCommentsSection'

export default function IdeaPage({ params }) {
  const db = createClient();
  const router = useRouter();
  const [idea, setIdea] = useState(null);
  const [author, setAuthor] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      const { data: ideaData, error: ideaError } = await db
        .from('Ideas')
        .select('*')
        .eq('IdeasID', params.IdeasID)
        .single();

      if (ideaError) {
        messageApi.error('Error uploading an idea: ' + ideaError.message);
        setLoading(false);
        return;
      }
      if (!ideaData) {
        messageApi.warning('The idea was not found');
        setLoading(false);
        return;
      }
      setIdea(ideaData);

      const { data: authorData } = await db
        .from('Users')
        .select('Username')
        .eq('UsersID', ideaData.UsersID)
        .single();
      setAuthor(authorData);

      const { data: userData } = await db.auth.getUser();
      if (userData && userData.user) {
        setCurrentUser(userData.user);
        
        const { data: userRoleData, error: userRoleError } = await db
          .from('Users')
          .select('RolesID')
          .eq('UsersID', userData.user.id)
          .single();
          
        if (!userRoleError && userRoleData) {
          setUserRole(userRoleData.RolesID);
        }
      }

      setLoading(false);
    }
    fetchData();
  }, [params.IdeasID]);
  const handleUsernameClick = (userId: string) => {
    if (currentUser && userId === currentUser.id) {
      router.push('/profile');
    } else {
      router.push(`/users/${userId}`);
    }
  };
  const handleDelete = async () => {
    if (!idea) return;
    if (!confirm('Are you sure you want to delete this idea?')) return;

    const { error } = await db
      .from('Ideas')
      .delete()
      .eq('IdeasID', idea.IdeasID);

    if (error) {
      messageApi.error("Couldn't delete the idea: " + error.message);
      return;
    }

    messageApi.success('The idea has been deleted!');
    setTimeout(() => {
      router.push('/ideas');
    }, 1200);
  };

  if (loading) return <div>Loading...</div>;
  if (!idea) return <div>Not Found</div>;

  const isAuthor = currentUser && (currentUser.id === idea.UsersID);
  const isAdmin = userRole === 2;
  const canDelete = isAuthor || isAdmin;

  return (
    <div className="workpage-bg">
      {contextHolder}
      <div className="work-container">
        <Link href="/ideas" className="back-btn">← Back</Link>
        <div className="work-content">
          {idea.ContentImg && (
            <img
              src={idea.ContentImg}
              alt="Idea content"
              className="work-image"
            />
          )}
          {idea.ContentText && (
            <div className="work-text">{idea.ContentText}</div>
          )}
        </div>
        <div className="work-meta">
          <span 
            className="work-username clickable-username"
            onClick={() => handleUsernameClick(idea.UsersID)}
            style={{ 
              cursor: 'pointer', 
              color: currentUser && idea.UsersID === currentUser.id ? '#1890ff' : '#ffffffff',
              fontWeight: currentUser && idea.UsersID === currentUser.id ? '600' : 'normal'
            }}
          >
            {author?.Username || "User"}
            {currentUser && idea.UsersID === currentUser.id && " (You)"}
          </span>
          <span className="work-tags">{idea.TagsID}</span>
        </div>
        {canDelete && (
          <Button
            danger
            type="primary"
            onClick={handleDelete}
            style={{ marginTop: 16 }}
          >
            Delete idea
          </Button>
        )}
      </div>
      <CommentsIdeaSection ideaId={idea.IdeasID} />
    </div>
  );
}
