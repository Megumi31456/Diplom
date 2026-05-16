'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/config/supabase-browser-config' 
import "../components/work.css"
import Masonry from 'react-masonry-css'
import { useRouter } from 'next/navigation'
import { message } from 'antd'

export default function WorksList({ searchTag = '' }) {
  const router = useRouter();
  const db = createClient();
  const [works, setWorks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [messageApi, contextHolder] = message.useMessage();
  const [user, setUser] = useState<any>(null);
  const [filteredWorks, setFilteredWorks] = useState<any[]>([]);
  const [worksWithAuthors, setWorksWithAuthors] = useState<any[]>([]);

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
    if (searchTag && searchTag.trim() !== '') {
      const filtered = worksWithAuthors.filter(work => {
        if (!work.TagsID) return false;
        const tags = String(work.TagsID)
          .split(/[,\s]+/)
          .map(tag => tag.trim().toLowerCase());

        return tags.includes(searchTag.trim().toLowerCase());
      });
      setFilteredWorks(filtered);
    } else {
      setFilteredWorks(worksWithAuthors);
    }
  }, [searchTag, worksWithAuthors]);

  useEffect(() => {
    const fetchWorksWithAuthors = async () => {
      try {
        const { data, error } = await db
          .from('Works')
          .select(`
            *,
            Users:UsersID (
              UsersID,
              Username
            )
          `)
          .order('Date', { ascending: false })
        
        if (error) throw error
        
        const worksWithAuthorData = (data || []).map(work => ({
          ...work,
          author: work.Users
        }))
        
        setWorksWithAuthors(worksWithAuthorData)
        setWorks(data || [])
      } catch (err) {
        messageApi.error(err instanceof Error ? err.message : "Couldn't upload works");
      } finally {
        setLoading(false)
      }
    }

    fetchWorksWithAuthors()

    const subscription = db
      .channel('works-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'Works'
      }, () => {
        fetchWorksWithAuthors()
      })
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [messageApi])

  const handleSave = async (workId) => {
    if (!user) {
      messageApi.warning("Please register to save works.");
      return;
    }

    const { error } = await db
      .from('Collections')
      .insert([{ WorksID: workId, UsersID: user.id }]);

    if (error) {
      messageApi.error(error.message);
    } else {
      messageApi.success("Added to your collection!");
    }
  };

  const handleUsernameClick = (e: React.MouseEvent, workUserId: string) => {
    e.stopPropagation();
    if (user && workUserId === user.id) {
      router.push('/profile');
    } else {
      router.push(`/users/${workUserId}`);
    }
  };

  if (loading) return <div>Loading...</div>

  const displayWorks = filteredWorks;
  const noResults = searchTag && filteredWorks.length === 0;

  return (
    <>
      {contextHolder}
      {noResults && (
        <div className="no-results">
          No work found with the tag: {searchTag}
        </div>
      )}
      <Masonry 
        breakpointCols={6}
        className="works-masonry"
        columnClassName="works-masonry-column" 
      >
        {displayWorks.map((work) => (
          <div 
            key={work.WorksID} 
            className="work-card"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onClick={() => router.push(`/works/${work.WorksID}`)}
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
              <div className="work-meta">
                <span 
                  className="work-username clickable-username"
                  onClick={(e) => handleUsernameClick(e, work.UsersID)}
                  style={{ 
                    cursor: 'pointer', 
                    color: user && work.UsersID === user.id ? '#1890ff' : '#666',
                    fontWeight: user && work.UsersID === user.id ? '600' : 'normal'
                  }}
                >
                  {work.author?.Username || "User"}
                  {user && work.UsersID === user.id && " (You)"}
                </span>
              </div>
              <button 
                className="save-to-collection-btn" 
                onClick={e => {
                  e.stopPropagation();
                  handleSave(work.WorksID);
                }}
              >
                Save
              </button>
            </div>
          </div>
        ))}
      </Masonry>
    </>
  )  
}