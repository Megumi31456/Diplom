'use client';

import { createClient } from '@/config/supabase-browser-config';
import { useEffect, useRef } from 'react';

export default function VisitProvider({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const hasTrackedVisit = useRef(false);

  useEffect(() => {
    const trackInitialVisit = async () => {
      if (hasTrackedVisit.current || sessionStorage.getItem('visitTracked')) {
        return;
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (user) {
          const { error } = await supabase
            .from('Visits')
            .insert([
              { 
                UsersID: user.id
              }
            ]);

          if (!error) {
            hasTrackedVisit.current = true;
            sessionStorage.setItem('visitTracked', 'true');
          }
        }
      } catch (error) {
        console.error('Error tracking initial visit:', error);
      }
    };

    trackInitialVisit();
  }, [supabase]);

  return <>{children}</>;
}