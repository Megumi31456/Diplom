'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import Link from "next/link"
import "@/components/workpage.css"
import CommentsSection from '@/components/CommentsSection'
import { Button, message } from 'antd'

export default function WorkPage({ params }) {
  const db = createClient();
  const router = useRouter();
  const [work, setWork] = useState(null);
  const [author, setAuthor] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      const { data: workData, error: workError } = await db
        .from('Works')
        .select('*')
        .eq('WorksID', params.WorksID)
        .single();

      if (workError) {
        messageApi.error('Work upload error: ' + workError.message);
        setLoading(false);
        return;
      }
      if (!workData) {
        messageApi.warning('Work not found');
        setLoading(false);
        return;
      }
      setWork(workData);

      const { data: authorData } = await db
        .from('Users')
        .select('Username, UsersID')
        .eq('UsersID', workData.UsersID)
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
  }, [params.WorksID]);

  const handleUsernameClick = (userId: string) => {
    if (currentUser && userId === currentUser.id) {
      router.push('/profile');
    } else {
      router.push(`/users/${userId}`);
    }
  };

  const handleDelete = async () => {
    if (!work) return;
    if (!confirm('Are you sure you want to delete this work?')) return;

    const { error } = await db
      .from('Works')
      .delete()
      .eq('WorksID', work.WorksID);

    if (error) {
      messageApi.error("Couldn't delete the work: " + error.message);
      return;
    }

    messageApi.success('The work has been deleted!');
    setTimeout(() => {
      router.push('/works');
    }, 1200);
  };

  if (loading) return <div>Loading...</div>;
  if (!work) return <div>Not Found</div>;

  const isAuthor = currentUser && (currentUser.id === work.UsersID);
  const isAdmin = userRole === 2;
  const canDelete = isAuthor || isAdmin;

  return (
    <div className="workpage-bg">
      {contextHolder}
      <div className="work-container">
        <Link href="/works" className="back-btn">← Back</Link>
        <div className="work-content">
          {work.ContentImg && (
            <img
              src={work.ContentImg}
              alt="Work content"
              className="work-image"
            />
          )}
          {work.ContentText && (
            <div className="work-text">{work.ContentText}</div>
          )}
        </div>
        <div className="work-meta">
          <span 
            className="work-username clickable-username"
            onClick={() => handleUsernameClick(work.UsersID)}
            style={{ 
              cursor: 'pointer', 
              color: currentUser && work.UsersID === currentUser.id ? '#1890ff' : '#ffffffff',
              fontWeight: currentUser && work.UsersID === currentUser.id ? '600' : 'normal'
            }}
          >
            {author?.Username || "User"}
            {currentUser && work.UsersID === currentUser.id && " (You)"}
          </span>
          <span className="work-tags">{work.TagsID}</span>
        </div>
        {canDelete && (
          <Button
            danger
            type="primary"
            onClick={handleDelete}
            style={{ marginTop: 16 }}
          >
            Delete work
          </Button>
        )}
      </div>
      <CommentsSection workId={work.WorksID} />
    </div>
  );
}