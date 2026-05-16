'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/config/supabase-browser-config'
import Link from "next/link"
import { message, Button } from 'antd'
import Masonry from 'react-masonry-css'
import "@/components/userpage.css"
import "@/components/work.css"

export default function UserPage({ params }) {
  const db = createClient();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [works, setWorks] = useState<any[]>([]);
  const [ideas, setIdeas] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [messageApi, contextHolder] = message.useMessage();

  useEffect(() => {
    async function fetchData() {
      setLoading(true);

      try {
        const { data: currentUserData } = await db.auth.getUser();
        if (currentUserData?.user) {
          setCurrentUser(currentUserData.user);
        }

        const { data: userData, error: userError } = await db
          .from('Users')
          .select('UsersID, Username')
          .eq('UsersID', params.UsersID)
          .single();

        if (userError) {
          messageApi.error('User upload error: ' + userError.message);
          setLoading(false);
          return;
        }
        if (!userData) {
          messageApi.warning('User not found');
          setLoading(false);
          return;
        }
        setUser(userData);

        const { data: worksData, error: worksError } = await db
          .from('Works')
          .select('*')
          .eq('UsersID', params.UsersID)
          .order('Date', { ascending: false });

        if (worksError) {
          messageApi.error('Works upload error: ' + worksError.message);
        } else {
          setWorks(worksData || []);
        }

        const { data: ideasData, error: ideasError } = await db
          .from('Ideas')
          .select('*')
          .eq('UsersID', params.UsersID)
          .order('Date', { ascending: false });

        if (ideasError) {
          messageApi.error('Ideas upload error: ' + ideasError.message);
        } else {
          setIdeas(ideasData || []);
        }

      } catch (err) {
        messageApi.error('Error loading data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [params.UsersID]);

  const handleWorkClick = (workId: string) => {
    router.push(`/works/${workId}`);
  };

  const handleIdeaClick = (ideaId: string) => {
    router.push(`/ideas/${ideaId}`);
  };

  const handleMessageClick = () => {
    if (!currentUser) {
      messageApi.warning('Please log in to send messages');
      return;
    }
    
    if (currentUser.id === user.UsersID) {
      messageApi.info("You can't message yourself");
      return;
    }
    
    router.push(`/messages/${user.UsersID}`);
  };

  if (loading) return <div>Loading...</div>;
  if (!user) return <div>User Not Found</div>;

  const isOwnProfile = currentUser && currentUser.id === user.UsersID;

  return (
    <div className="userpage-bg">
      {contextHolder}
      <div className="user-container">
        <Link href="/works" className="back-btn">← Back to Works</Link>
        
        <div className="user-header">
          <h1 className="user-username">{user.Username}</h1>
          {!isOwnProfile && currentUser && (
            <Button 
              type="primary" 
              onClick={handleMessageClick}
              className="message-btn"
              icon={<span>💬</span>}
            >
              Send Message
            </Button>
          )}
          {!currentUser && (
            <Button 
              type="primary" 
              disabled
              className="message-btn"
              icon={<span>💬</span>}
            >
              Log in to Message
            </Button>
          )}
        </div>

        {/* Секция работ */}
        <section className="user-section">
          <h2 className="section-title">Works ({works.length})</h2>
          {works.length > 0 ? (
            <Masonry 
              breakpointCols={3}
              className="works-masonry"
              columnClassName="works-masonry-column" 
            >
              {works.map((work) => (
                <div 
                  key={work.WorksID} 
                  className="work-card"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleWorkClick(work.WorksID)}
                >
                  <div className="work-item">
                    {work.ContentImg && (
                      <img 
                        src={work.ContentImg} 
                        alt="Work content" 
                        className="work-image"
                      />
                    )}
                    {work.ContentText && (
                      <div className="work-text">
                        {work.ContentText}
                      </div>
                    )}
                    {work.TagsID && (
                      <div className="work-tags">
                        {work.TagsID}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </Masonry>
          ) : (
            <div className="no-content">No works yet</div>
          )}
        </section>

        {/* Секция идей */}
        <section className="user-section">
          <h2 className="section-title">Ideas ({ideas.length})</h2>
          {ideas.length > 0 ? (
            <Masonry 
              breakpointCols={3}
              className="works-masonry"
              columnClassName="works-masonry-column" 
            >
              {ideas.map((idea) => (
                <div 
                  key={idea.IdeasID} 
                  className="work-card"
                  tabIndex={0}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleIdeaClick(idea.IdeasID)}
                >
                  <div className="work-item">
                    {idea.ContentImg && (
                      <img 
                        src={idea.ContentImg} 
                        alt="Idea content" 
                        className="work-image"
                      />
                    )}
                    {idea.ContentText && (
                      <div className="work-text">
                        {idea.ContentText}
                      </div>
                    )}
                    {idea.TagsID && (
                      <div className="work-tags">
                        {idea.TagsID}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </Masonry>
          ) : (
            <div className="no-content">No ideas yet</div>
          )}
        </section>
      </div>
    </div>
  );
}