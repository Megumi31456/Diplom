'use client';

import { useState, useEffect } from 'react';
import { Table, Card, Typography, Spin, Alert } from 'antd';
import { createClient } from '@/config/supabase-browser-config';
import { calculateUserCriteria, UserStats } from '@/components/calculateCriteria';

const { Title, Text } = Typography;

interface UserStatsWithInfo {
  key: string;
  UsersID: string;
  Username: string;
}

interface FrequencyStats extends UserStatsWithInfo {
  VisitsFrequency: number;
}

interface VisitsStats extends UserStatsWithInfo {
  Visits: number;
}

interface RegistrationStats extends UserStatsWithInfo {
  Days: number;
}

interface LastVisitStats extends UserStatsWithInfo {
  Visitsdays: number;
}

interface SubscriptionStats extends UserStatsWithInfo {
  Subs: number;
}

interface AdditiveCriteriaStats extends UserStatsWithInfo {
  Criteria: number;
  Rate: number;
}

export default function StatisticsPage() {
  const [frequencyData, setFrequencyData] = useState<FrequencyStats[]>([]);
  const [visitsData, setVisitsData] = useState<VisitsStats[]>([]);
  const [registrationData, setRegistrationData] = useState<RegistrationStats[]>([]);
  const [lastVisitData, setLastVisitData] = useState<LastVisitStats[]>([]);
  const [subscriptionData, setSubscriptionData] = useState<SubscriptionStats[]>([]);
  const [additiveCriteriaData, setAdditiveCriteriaData] = useState<AdditiveCriteriaStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const supabase = createClient();

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Authorization required');
        return;
      }

      const { data: users, error: usersError } = await supabase
        .from('Users')
        .select('UsersID, Username, RegDate');

      if (usersError) throw usersError;

      const frequencyStats: FrequencyStats[] = [];
      const visitsStats: VisitsStats[] = [];
      const registrationStats: RegistrationStats[] = [];
      const lastVisitStats: LastVisitStats[] = [];
      const subscriptionStats: SubscriptionStats[] = [];
      const criteriaPromises: Promise<{ userId: string; criteria: number }>[] = [];

      for (const user of users || []) {
        criteriaPromises.push(
          calculateUserCriteria(user.UsersID).then(criteria => ({
            userId: user.UsersID,
            criteria
          }))
        );

        const baseData = {
          key: user.UsersID,
          UsersID: user.UsersID,
          Username: user.Username
        };

        const userStats = await getUserDetailedStats(user.UsersID);
        
        frequencyStats.push({ ...baseData, VisitsFrequency: userStats.VisitsFrequency });
        visitsStats.push({ ...baseData, Visits: userStats.Visits });
        registrationStats.push({ ...baseData, Days: userStats.Days });
        lastVisitStats.push({ ...baseData, Visitsdays: userStats.Visitsdays });
        subscriptionStats.push({ ...baseData, Subs: userStats.Subs });
      }

      const criteriaResults = await Promise.all(criteriaPromises);

      const additiveCriteriaStats: AdditiveCriteriaStats[] = criteriaResults
        .map(result => {
          const user = users?.find(u => u.UsersID === result.userId);
          return user ? {
            key: user.UsersID,
            UsersID: user.UsersID,
            Username: user.Username,
            Criteria: result.criteria,
            Rate: 0 
          } : null;
        })
        .filter(Boolean) as AdditiveCriteriaStats[];

      const sortedCriteria = additiveCriteriaStats.sort((a, b) => b.Criteria - a.Criteria);
      const finalCriteriaData = sortedCriteria.map((item, index) => ({
        ...item,
        Rate: index + 1
      }));

      setFrequencyData(frequencyStats);
      setVisitsData(visitsStats);
      setRegistrationData(registrationStats);
      setLastVisitData(lastVisitStats);
      setSubscriptionData(subscriptionStats);
      setAdditiveCriteriaData(finalCriteriaData);

    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getUserDetailedStats = async (userId: string): Promise<UserStats> => {
    const supabase = createClient();

    const { data: user } = await supabase
      .from('Users')
      .select('RegDate')
      .eq('UsersID', userId)
      .single();

    const { data: visits } = await supabase
      .from('Visits')
      .select('created_at')
      .eq('UsersID', userId)
      .order('created_at');

    const { data: subscriptions } = await supabase
      .from('Subscribing')
      .select(`
        Subscriptions (SubCost)
      `)
      .eq('UsersID', userId);

    const userVisits = visits || [];
    const userSubscriptions = subscriptions || [];

    const visitFrequency = calculateVisitFrequency(userVisits);
    const visitsCount = userVisits.length;
    const daysSinceRegistration = calculateDaysSince(user?.RegDate || new Date().toISOString());
    const daysSinceLastVisit = calculateDaysSinceLastVisit(userVisits);
    const totalSubsCost = userSubscriptions.reduce((sum, sub) => 
      sum + (sub.Subscriptions?.SubCost || 0), 0
    );

    return {
      UsersID: userId,
      VisitsFrequency: visitFrequency,
      Visits: visitsCount,
      Days: daysSinceRegistration,
      Visitsdays: daysSinceLastVisit,
      Subs: totalSubsCost
    };
  };

  const calculateVisitFrequency = (visits: any[]): number => {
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
  };

  const calculateDaysSince = (dateString: string): number => {
    const regDate = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - regDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const calculateDaysSinceLastVisit = (visits: any[]): number => {
    if (visits.length === 0) return -1;

    const lastVisit = visits[visits.length - 1];
    const lastVisitDate = new Date(lastVisit.created_at);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - lastVisitDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const frequencyColumns = [
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Average Frequency (days)',
      dataIndex: 'VisitsFrequency',
      key: 'VisitsFrequency',
      render: (value: number) => value === 0 ? 'Insufficient data' : `${value} days`,
      sorter: (a: FrequencyStats, b: FrequencyStats) => a.VisitsFrequency - b.VisitsFrequency,
    },
  ];

  const visitsColumns = [
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Visits Count',
      dataIndex: 'Visits',
      key: 'Visits',
      sorter: (a: VisitsStats, b: VisitsStats) => a.Visits - b.Visits,
    },
  ];

  const registrationColumns = [
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Days Since Registration',
      dataIndex: 'Days',
      key: 'Days',
      sorter: (a: RegistrationStats, b: RegistrationStats) => a.Days - b.Days,
    },
  ];

  const lastVisitColumns = [
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Days Since Last Visit',
      dataIndex: 'Visitsdays',
      key: 'Visitsdays',
      render: (value: number) => value === -1 ? 'Never visited' : `${value} days`,
      sorter: (a: LastVisitStats, b: LastVisitStats) => a.Visitsdays - b.Visitsdays,
    },
  ];

  const subscriptionColumns = [
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Total Subscriptions Cost',
      dataIndex: 'Subs',
      key: 'Subs',
      render: (value: number) => `${value} RUB`,
      sorter: (a: SubscriptionStats, b: SubscriptionStats) => a.Subs - b.Subs,
    },
  ];

  const additiveCriteriaColumns = [
    {
      title: 'Rank',
      dataIndex: 'Rate',
      key: 'Rate',
      width: 80,
      render: (rate: number) => (
        <span style={{ 
          fontWeight: 'bold', 
          color: rate === 1 ? '#ffd666' : rate <= 3 ? '#ffc069' : '#ffffff' 
        }}>
          #{rate}
        </span>
      ),
      sorter: (a: AdditiveCriteriaStats, b: AdditiveCriteriaStats) => a.Rate - b.Rate,
    },
    {
      title: 'User ID',
      dataIndex: 'UsersID',
      key: 'UsersID',
      width: 100,
    },
    {
      title: 'Username',
      dataIndex: 'Username',
      key: 'Username',
    },
    {
      title: 'Additive Criteria',
      dataIndex: 'Criteria',
      key: 'Criteria',
      render: (value: number) => (
        <span style={{ 
          fontWeight: 'bold',
          color: value >= 0.8 ? '#b7eb8f' : value >= 0.6 ? '#ffd666' : value >= 0.4 ? '#ffa940' : '#ff7875'
        }}>
          {value.toFixed(4)}
        </span>
      ),
      sorter: (a: AdditiveCriteriaStats, b: AdditiveCriteriaStats) => a.Criteria - b.Criteria,
    },
  ];

  if (loading) {
    return (
      <div className="workpage-bg">
        <div className="work-container">
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <Spin size="large" />
            <Text style={{ color: '#ffffff', display: 'block', marginTop: '20px' }}>
              Loading statistics...
            </Text>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="workpage-bg">
        <div className="work-container">
          <Alert message="Error" description={error} type="error" showIcon />
        </div>
      </div>
    );
  }

  return (
    <div className="workpage-bg">
      <div className="work-container" style={{ maxWidth: '1200px' }}>
        <Title level={1} style={{ color: '#ffffff', textAlign: 'center', marginBottom: 32 }}>
          User Statistics
        </Title>

        <div style={{ display: 'grid', gap: '24px' }}>
          <Card 
            title="User Ranking - Additive Criteria"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={additiveCriteriaColumns}
              dataSource={additiveCriteriaData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
            <div style={{ marginTop: '16px', padding: '12px', background: '#555555', borderRadius: '6px' }}>
              <Text style={{ color: '#c3c0c0', fontSize: '12px' }}>
                <strong>Criteria Formula:</strong> (Frequency × 0.15) + (Visits × 0.30) + (Registration Days × 0.25) + (Recent Activity × 0.15) + (Subscriptions × 0.15)
              </Text>
            </div>
          </Card>

          <Card 
            title="Visit Frequency (average interval between visits)"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={frequencyColumns}
              dataSource={frequencyData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
          </Card>

          <Card 
            title="Visits Count"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={visitsColumns}
              dataSource={visitsData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
          </Card>

          <Card 
            title="Days Since Registration"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={registrationColumns}
              dataSource={registrationData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
          </Card>

          <Card 
            title="Days Since Last Visit"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={lastVisitColumns}
              dataSource={lastVisitData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
          </Card>

          <Card 
            title="Total Subscriptions Cost"
            style={{ background: '#4a4a4a', border: '1px solid #555555' }}
            headStyle={{ color: '#ffffff', borderBottom: '1px solid #555555' }}
          >
            <Table
              columns={subscriptionColumns}
              dataSource={subscriptionData}
              pagination={{ pageSize: 10 }}
              style={{ background: '#636363' }}
              scroll={{ x: 400 }}
            />
          </Card>
        </div>
      </div>

      <style jsx>{`
        .workpage-bg {
          min-height: 100vh;
          background: #373737;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px;
        }
        .work-container {
          background: #636363;
          border-radius: 16px;
          box-shadow: 0 4px 24px rgba(225, 225, 225, 0.05);
          margin-top: 40px;
          padding: 32px;
          min-width: 350px;
          width: 100%;
          max-width: 1200px;
          display: flex;
          flex-direction: column;
        }
        
        :global(.ant-table) {
          background: #636363 !important;
        }
        
        :global(.ant-table-thead > tr > th) {
          background: #4a4a4a !important;
          color: #ffffff !important;
          border-bottom: 1px solid #555555 !important;
        }
        
        :global(.ant-table-tbody > tr > td) {
          background: #636363 !important;
          color: #ffffff !important;
          border-bottom: 1px solid #555555 !important;
        }
        
        :global(.ant-table-tbody > tr:hover > td) {
          background: #555555 !important;
        }
        
        :global(.ant-card-head-title) {
          color: #ffffff !important;
        }
        
        :global(.ant-pagination-item a) {
          color: #ffffff !important;
        }
        
        :global(.ant-pagination-item-active) {
          background: #667eea !important;
          border-color: #667eea !important;
        }
      `}</style>
    </div>
  );
}