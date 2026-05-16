'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/config/supabase-browser-config'
import Masonry from 'react-masonry-css'
import { useRouter } from 'next/navigation'
import { message } from 'antd'
import "../components/work.css"

export default function SavedItemsList() {
  const router = useRouter();
  const db = createClient();
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageApi, contextHolder] = message.useMessage();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data, error } = await db.auth.getUser();
      if (!error && data && data.user) {
        setUser(data.user);
      }
    };
    getUser();
  }, []);
  const handleRemoveFromCollection = async (item) => {
    if (!user) return;
    const isIdea = !!item.IdeasID;
    const field = isIdea ? 'IdeasID' : 'WorksID';
    const itemId = isIdea ? item.IdeasID : item.WorksID;
    const { error } = await db
      .from('Collections')
      .delete()
      .eq(field, itemId)
      .eq('UsersID', user.id);
  
    if (error) {
      messageApi.error("Error when deleting from collection");
    } else {
      messageApi.success("The item has been removed from your collection");
      setSavedItems(savedItems.filter(savedItem => {
        if (isIdea) {
          return savedItem.IdeasID !== itemId;
        } else {
          return savedItem.WorksID !== itemId;
        }
      }));
    }
  };
  
  useEffect(() => {
    const fetchSavedItems = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const { data: collections, error } = await db
          .from('Collections')
          .select('WorksID, IdeasID')
          .eq('UsersID', user.id);
  
        if (error) throw error;
  
        const worksIDs = collections.filter(x => x.WorksID).map(x => x.WorksID);
        const ideasIDs = collections.filter(x => x.IdeasID).map(x => x.IdeasID);
  
        let items: any[] = [];
  
        if (worksIDs.length > 0) {
          const { data: works, error: worksError } = await db
            .from('Works')
            .select('*')
            .in('WorksID', worksIDs);
          if (worksError) throw worksError;
          items.push(...(works || []).map(work => ({ ...work, itemType: 'work' })));
        }
  
        if (ideasIDs.length > 0) {
          const { data: ideas, error: ideasError } = await db
            .from('Ideas')
            .select('*')
            .in('IdeasID', ideasIDs);
          if (ideasError) throw ideasError;
          items.push(...(ideas || []).map(idea => ({ ...idea, itemType: 'idea' })));
        }
  
        setSavedItems(items);
      } catch (err) {
        messageApi.error(err instanceof Error ? err.message : "Collection loading error");
      } finally {
        setLoading(false);
      }
    };
  
    if (user) fetchSavedItems();
  }, [user, messageApi, db]);
  

  if (loading) return <div>Loading...</div>;

  return (
    <>
      {contextHolder}
      <Masonry 
        key={savedItems.map(w=>w.WorksID).join(',')}
        breakpointCols={6}
        className="works-masonry"
        columnClassName="works-masonry-column" 
      >
        {savedItems.map((item) => {
          const isIdea = item.itemType === 'idea';
          const itemId = isIdea ? item.IdeasID : item.WorksID;
          return (
            <div 
              key={item.itemType + '-' + itemId}
              className="work-card"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => router.push(isIdea ? `/ideas/${item.IdeasID}` : `/works/${item.WorksID}`)}
            >
            <div className="work-item">
              {item.ContentImg && (
                <img 
                  src={item.ContentImg} 
                  alt={isIdea ? "Idea content" : "Work content"} 
                  className="work-image"
                />
              )}
              {item.ContentText && (
                <div className="work-text">
                  {item.ContentText}
                </div>
              )}
              {item.TagsID && (
                <div className="work-tags">
                  {item.TagsID}
                </div>
              )}
              <button
                className="remove-from-collection-btn"
                onClick={e => {
                  e.stopPropagation();
                  handleRemoveFromCollection(item);
                }}
              >
                Delete from collection
              </button>
            </div>
          </div>
        );
      })}

      </Masonry>
    </>
  );
}


