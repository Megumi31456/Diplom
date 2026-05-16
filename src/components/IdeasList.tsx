'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/config/supabase-browser-config'
import "../components/work.css"
import Masonry from 'react-masonry-css'
import { useRouter } from 'next/navigation'
import { message } from 'antd'

export default function IdeasList({ searchTag = '' }) {
  const router = useRouter();
  const db = createClient();
  const [ideas, setIdeas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [messageApi, contextHolder] = message.useMessage();
  const [user, setUser] = useState<any>(null);
  const [filteredIdeas, setFilteredIdeas] = useState<any[]>([]);
  const [ideasWithAuthors, setIdeasWithAuthors] = useState<any[]>([]);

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
      const filtered = ideasWithAuthors.filter(idea => {
        if (!idea.TagsID) return false;
        const tags = String(idea.TagsID)
          .split(/[,\s]+/)
          .map(tag => tag.trim().toLowerCase());

        return tags.includes(searchTag.trim().toLowerCase());
      });
      setFilteredIdeas(filtered);
    } else {
      setFilteredIdeas(ideasWithAuthors);
    }
  }, [searchTag, ideasWithAuthors]);

  useEffect(() => {
    const fetchIdeasWithAuthors = async () => {
      try {
        const { data, error } = await db
          .from('Ideas')
          .select(`
            *,
            Users:UsersID (
              UsersID,
              Username
            )
          `)
          .order('Date', { ascending: false })

        if (error) throw error

        const ideasWithAuthorData = (data || []).map(idea => ({
          ...idea,
          author: idea.Users
        }))
        setIdeasWithAuthors(ideasWithAuthorData)
        setIdeas(data || [])
      } catch (err) {
        messageApi.error(err instanceof Error ? err.message : "Couldn't load ideas");
      } finally {
        setLoading(false)
      }
    }

    fetchIdeasWithAuthors()

    const subscription = db
      .channel('ideas-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'Ideas'
      }, () => {
        fetchIdeasWithAuthors()
      })
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [messageApi])

  const handleSave = async (ideaId) => {
    if (!user) {
      messageApi.warning("Please register to save ideas.");
      return;
    }

    const { error } = await db
      .from('Collections')
      .insert([{ IdeasID: ideaId, UsersID: user.id }]);

    if (error) {
      messageApi.error(error.message);
    } else {
      messageApi.success("Added to your collection!");
    }
  };

  const handleUsernameClick = (e: React.MouseEvent, ideaUserId: string) => {
    e.stopPropagation();
    if (user && ideaUserId === user.id) {
      router.push('/profile');
    } else {
      router.push(`/users/${ideaUserId}`);
    }
  };

  if (loading) return <div>Loading...</div>

  const displayIdeas = filteredIdeas;
  const noResults = searchTag && filteredIdeas.length === 0;

  return (
    <>
      {contextHolder}
      {noResults && (
        <div className="no-results">
          No ideas found with the tag: {searchTag}
        </div>
      )}
      <Masonry
        breakpointCols={6}
        className="works-masonry"
        columnClassName="works-masonry-column"
      >
        {displayIdeas.map((idea) => (
          <div
            key={idea.IdeasID}
            className="work-card"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            onClick={() => router.push(`/ideas/${idea.IdeasID}`)}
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
              <div className="work-meta">
                <span 
                  className="work-username clickable-username"
                  onClick={(e) => handleUsernameClick(e, idea.UsersID)}
                  style={{ 
                    cursor: 'pointer', 
                    color: user && idea.UsersID === user.id ? '#1890ff' : '#666',
                    fontWeight: user && idea.UsersID === user.id ? '600' : 'normal'
                  }}
                >
                  {idea.author?.Username || "User"}
                  {user && idea.UsersID === user.id && " (You)"}
                </span>
              </div>
              <button
                className="save-to-collection-btn"
                onClick={e => {
                  e.stopPropagation();
                  handleSave(idea.IdeasID);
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
