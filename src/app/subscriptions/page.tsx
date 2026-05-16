'use client';

import { useState, useEffect } from 'react';
import { Button, Card, List, Modal, message, Typography } from 'antd';
import { ExclamationCircleOutlined } from '@ant-design/icons';
import { createClient } from '@/config/supabase-browser-config';
import Back from "../../../public/back.png";
import Image from "next/image";


const { confirm } = Modal;
const { Title, Text } = Typography;

interface Subscription {
  SubID: number;
  SubCost: number;
  SubPeriod: number;
}

interface Subscribing {
  SubsID: string;
  UsersID: string;
  SubID: number;
  created_at: string;
  sub_end: string;
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [currentSubscribing, setCurrentSubscribing] = useState<Subscribing | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasingId, setPurchasingId] = useState<number | null>(null);
  const [messageApi, contextHolder] = message.useMessage();
  
  const supabase = createClient();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        messageApi.error('The user is not logged in');
        return;
      }

      const { data: subsData, error: subsError } = await supabase
        .from('Subscriptions')
        .select('*')
        .order('SubCost');

      if (subsError) throw subsError;
      setSubscriptions(subsData || []);

      const { data: subscribingData, error: subscribingError } = await supabase
        .from('Subscribing')
        .select('*')
        .eq('UsersID', user.id)
        .gt('sub_end', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1);

      if (subscribingError) throw subscribingError;
      setCurrentSubscribing(subscribingData?.[0] || null);

    } catch (error: any) {
      messageApi.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateEndDate = (days: number): string => {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + days);
    return endDate.toISOString();
  };

  const handlePurchase = (subscription: Subscription) => {
    if (currentSubscribing) {
      const endDate = new Date(currentSubscribing.sub_end).toLocaleDateString();
      messageApi.error(`You already have an active subscription to ${endDate}`);
      return;
    }

    confirm({
      title: 'Confirmation of subscription',
      icon: <ExclamationCircleOutlined />,
      content: (
        <div>
          <p>Are you sure you want to subscribe??</p>
          <p><strong>Cost:</strong> {subscription.SubCost} ₽</p>
          <p><strong>Period:</strong> {subscription.SubPeriod} days</p>
        </div>
      ),
      okText: 'Confirm',
      cancelText: 'Cancel',
      onOk: () => purchaseSubscription(subscription),
    });
  };

  const purchaseSubscription = async (subscription: Subscription) => {
    try {
      setPurchasingId(subscription.SubID);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        messageApi.error('The user is not logged in');
        return;
      }

      const { data: activeSub, error: checkError } = await supabase
        .from('Subscribing')
        .select('*')
        .eq('UsersID', user.id)
        .gt('sub_end', new Date().toISOString())
        .limit(1);

      if (checkError) throw checkError;
      if (activeSub && activeSub.length > 0) {
        const endDate = new Date(activeSub[0].sub_end).toLocaleDateString();
        messageApi.error(`You already have an active subscription to ${endDate}`);
        return;
      }

      const { error: insertError } = await supabase
        .from('Subscribing')
        .insert([
          {
            UsersID: user.id,
            SubID: subscription.SubID,
            sub_end: calculateEndDate(subscription.SubPeriod),
          },
        ]);

      if (insertError) throw insertError;

      messageApi.success('The subscription has been successfully completed!');
      await fetchData();

    } catch (error: any) {
      messageApi.error(error.message);
    } finally {
      setPurchasingId(null);
    }
  };

  const formatDays = (days: number): string => {
    if (days === 365) return '1 year';
    if (days === 730) return '2 years';
    if (days >= 30) return `${Math.round(days / 30)} months`;
    return `${days} days`;
  };

  return (
    <div className="workpage-bg">
      {contextHolder}
      
      <div className="work-container" style={{ maxWidth: '800px', minWidth: '350px' }}>
        <a className="back-button" href="/profile">
            <Image src={Back} alt="back" />
        </a>
        <Title level={1} style={{ color: '#ffffff', textAlign: 'center', marginBottom: 32 }}>
          Available subscriptions
        </Title>

        {currentSubscribing && (
          <Card 
            title={
              <Text style={{ color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }}>
                Current active subscription
              </Text>
            }
            style={{ 
              marginBottom: 24, 
              borderColor: '#633ad4ff',
              background: '#4a4a4a'
            }}
            bodyStyle={{ padding: '16px' }}
          >
            <Text style={{ color: '#ffffff', fontSize: '16px' }}>
              The subscription is active until: <strong>{new Date(currentSubscribing.sub_end).toLocaleDateString()}</strong>
            </Text>
          </Card>
        )}

        <List
          loading={loading}
          dataSource={subscriptions}
          renderItem={(subscription) => (
            <List.Item
              style={{
                background: '#4a4a4a',
                marginBottom: 12,
                padding: '16px',
                borderRadius: '12px',
                border: '1px solid #555555'
              }}
              actions={[
                <Button
                  type="primary"
                  loading={purchasingId === subscription.SubID}
                  disabled={!!currentSubscribing}
                  onClick={() => handlePurchase(subscription)}
                  style={{
                    background: currentSubscribing ? '#c4ade2ff' : '#8366eaff',
                    borderColor: currentSubscribing ? '#8b769bff' : '#8366eaff',
                    fontWeight: 'bold'
                  }}
                >
                  {currentSubscribing ? 'Have a subscription' : 'Acquire'}
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={
                  <Text style={{ color: '#ffffff', fontSize: '18px', fontWeight: 'bold' }}>
                    Subscription to {formatDays(subscription.SubPeriod)}
                  </Text>
                }
                description={
                  <Text style={{ color: '#d6b2ffff', fontSize: '14px' }}>
                    {subscription.SubPeriod} days
                  </Text>
                }
              />
              <div>
                <Text style={{ color: '#ffffff', fontSize: '20px', fontWeight: 'bold' }}>
                  {subscription.SubCost} ₽
                </Text>
              </div>
            </List.Item>
          )}
          locale={{ emptyText: 'There are no subscriptions available' }}
        />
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
          box-shadow: 0 4px 24px rgba(255, 255, 255, 0.05);
          margin-top: 40px;
          padding: 32px;
          min-width: 350px;
          max-width: 800px;
          width: 100%;
          display: flex;
          flex-direction: column;
        }
        
        :global(.ant-list-item-meta-content) {
          flex: 1;
        }
        
        :global(.ant-list-empty-text) {
          color: #ffffff !important;
          text-align: center;
          padding: 40px 0;
        }
        
        :global(.ant-card-head) {
          border-bottom: 1px solid #555555;
        }
        
        :global(.ant-card-head-title) {
          color: #ffffff !important;
        }
        
        :global(.ant-modal-content) {
          background: #636363;
        }
        
        :global(.ant-modal-header) {
          background: #636363;
          border-bottom: 1px solid #555555;
        }
        
        :global(.ant-modal-title) {
          color: #ffffff;
        }
        
        :global(.ant-modal-body) {
          color: #ffffff;
        }
        
        :global(.ant-modal-footer) {
          border-top: 1px solid #555555;
        }
        
        :global(.ant-spin-container) {
          color: #ffffff;
        }
        
        :global(.ant-list-item-action) {
          margin-left: 16px;
        }
      `}</style>
    </div>
  );
}