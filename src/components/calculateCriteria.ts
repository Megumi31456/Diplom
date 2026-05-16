import { createClient } from '@/config/supabase-browser-config';

export interface UserStats {
  UsersID: string;
  VisitsFrequency: number;
  Visits: number;
  Days: number;
  Visitsdays: number;
  Subs: number;
}

export async function calculateUserCriteria(userId: string): Promise<number> {
  const supabase = createClient();

  try {
    const { data: user, error: userError } = await supabase
      .from('Users')
      .select('UsersID, Username, RegDate')
      .eq('UsersID', userId)
      .single();

    if (userError) throw userError;

    const { data: visits, error: visitsError } = await supabase
      .from('Visits')
      .select('UsersID, created_at')
      .eq('UsersID', userId)
      .order('created_at');

    if (visitsError) throw visitsError;

    const { data: subscriptions, error: subsError } = await supabase
      .from('Subscribing')
      .select(`
        UsersID,
        Subscriptions (SubCost)
      `)
      .eq('UsersID', userId);

    if (subsError) throw subsError;

    const { data: allUsers, error: allUsersError } = await supabase
      .from('Users')
      .select('UsersID, RegDate');

    if (allUsersError) throw allUsersError;

    const { data: allVisits, error: allVisitsError } = await supabase
      .from('Visits')
      .select('UsersID, created_at');

    if (allVisitsError) throw allVisitsError;

    const { data: allSubscriptions, error: allSubsError } = await supabase
      .from('Subscribing')
      .select(`
        UsersID,
        Subscriptions (SubCost)
      `);

    if (allSubsError) throw allSubsError;

    const userVisits = visits || [];
    const userSubscriptions = subscriptions || [];

    const visitFrequency = calculateVisitFrequency(userVisits);
    const visitsCount = userVisits.length;
    const daysSinceRegistration = calculateDaysSince(user.RegDate);
    const daysSinceLastVisit = calculateDaysSinceLastVisit(userVisits);
    const totalSubsCost = userSubscriptions.reduce((sum, sub) => 
      sum + (sub.Subscriptions?.SubCost || 0), 0
    );

    const allUsersStats: UserStats[] = [];

    allUsers?.forEach(user => {
      const userAllVisits = allVisits?.filter(v => v.UsersID === user.UsersID) || [];
      const userAllSubscriptions = allSubscriptions?.filter(s => s.UsersID === user.UsersID) || [];

      allUsersStats.push({
        UsersID: user.UsersID,
        VisitsFrequency: calculateVisitFrequency(userAllVisits),
        Visits: userAllVisits.length,
        Days: calculateDaysSince(user.RegDate),
        Visitsdays: calculateDaysSinceLastVisit(userAllVisits),
        Subs: userAllSubscriptions.reduce((sum, sub) => sum + (sub.Subscriptions?.SubCost || 0), 0)
      });
    });

    const maxFrequency = Math.max(...allUsersStats.map(f => f.VisitsFrequency === 0 ? 1 : f.VisitsFrequency));
    const maxVisits = Math.max(...allUsersStats.map(v => v.Visits));
    const maxDays = Math.max(...allUsersStats.map(r => r.Days));
    const maxLastVisit = Math.max(...allUsersStats.map(l => l.Visitsdays === -1 ? 1 : l.Visitsdays));
    const maxSubs = Math.max(...allUsersStats.map(s => s.Subs));

    const normalizedFrequency = (visitFrequency || 0) / maxFrequency;
    const normalizedVisits = visitsCount / maxVisits;
    const normalizedDays = daysSinceRegistration / maxDays;
    const normalizedLastVisit = (daysSinceLastVisit === -1 ? maxLastVisit : daysSinceLastVisit) / maxLastVisit;
    const normalizedSubs = totalSubsCost / maxSubs;

    const criteria = 
      normalizedFrequency * 0.15 +
      normalizedVisits * 0.30 +
      normalizedDays * 0.25 +
      (1 - normalizedLastVisit) * 0.15 +
      normalizedSubs * 0.15;

    return Math.max(0, Math.min(1, criteria));

  } catch (error) {
    console.error('Error calculating user criteria:', error);
    return 0;
  }
}

function calculateVisitFrequency(visits: any[]): number {
  if (visits.length < 2) return 0;

  const intervals: number[] = [];
  for (let i = 1; i < visits.length; i++) {
    const prevDate = new Date(visits[i-1].created_at);
    const currentDate = new Date(visits[i].created_at);
    const diffDays = (currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
    intervals.push(diffDays);
  }

  const average = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  return Math.round(average * 100) / 100;
}

function calculateDaysSince(dateString: string): number {
  const regDate = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - regDate.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

function calculateDaysSinceLastVisit(visits: any[]): number {
  if (visits.length === 0) return -1;

  const lastVisit = visits[visits.length - 1];
  const lastVisitDate = new Date(lastVisit.created_at);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - lastVisitDate.getTime());
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}