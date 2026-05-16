import { createClient } from '@/config/supabase-browser-config';
import { useCallback, useRef } from 'react';

export function useVisitTracker() {
  const supabase = createClient();
  const trackedEvents = useRef<Set<string>>(new Set());

  const trackVisit = useCallback(async (additionalData?: any) => {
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

        if (error) throw error;
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error tracking visit:', error);
      return false;
    }
  }, [supabase]);

  const trackEvent = useCallback(async (eventType: string, eventData?: any) => {
    const eventKey = `${eventType}_${JSON.stringify(eventData)}`;
    
    if (trackedEvents.current.has(eventKey)) {
      return false;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { error } = await supabase
          .from('Visits')
          .insert([
            { 
              UsersID: user.id,
              metadata: {
                event_type: eventType,
                event_data: eventData,
                timestamp: new Date().toISOString()
              }
            }
          ]);

        if (!error) {
          trackedEvents.current.add(eventKey);
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('Error tracking event:', error);
      return false;
    }
  }, [supabase]);

  const trackSessionVisit = useCallback(async () => {
    if (sessionStorage.getItem('sessionVisitTracked')) {
      return false;
    }

    const result = await trackVisit({ type: 'session_start' });
    if (result) {
      sessionStorage.setItem('sessionVisitTracked', 'true');
    }
    return result;
  }, [trackVisit]);

  return { trackVisit, trackEvent, trackSessionVisit };
}