'use client';

import { useState } from 'react';
import { Tag, Modal, Typography } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface UserRatingProps {
  criteria: number;
  username: string;
}

export default function UserRating({ criteria, username }: UserRatingProps) {
  const [isModalVisible, setIsModalVisible] = useState(false);

  const getRatingInfo = () => {
    if (criteria < 0.25) {
      return {
        level: 'newcomer',
        color: 'blue',
        title: "Welcome! You're just starting your journey.",
        tips: [
          'Explore the basic features of the platform',
          'Visit regularly - every day for a week',
          'Discover the benefits of basic subscriptions'
        ]
      };
    } else if (criteria >= 0.25 && criteria < 0.50) {
      return {
        level: 'activist',
        color: 'green',
        title: "There is potential for growth! You are familiar with the service, but you rarely use it.",
        tips: [
          'Try to log in at least once every 2-3 days',
          'Explore the sections that may be useful to you',
          'Try basic subscriptions for a better experience'
        ]
      };
    } else if (criteria >= 0.50 && criteria < 0.75) {
      return {
        level: 'expert',
        color: 'orange',
        title: "Good performance! You use the service regularly.",
        tips: [
          'Visit more often - even short visits improve statistics',
          'Subscription will increase your rating',
          'Participate in activities on the platform'
        ]
      };
    } else {
      return {
        level: 'legend',
        color: 'red',
        title: "Congratulations! You are at the top of our users! Your activity and engagement are at the highest level.",
        tips: [
          'Keep up the good work! Your loyalty is appreciated',
          'Tell your friends about our service - get bonuses',
          'Try premium features for even more comfort'
        ]
      };
    }
  };

  const ratingInfo = getRatingInfo();

  const showModal = () => {
    setIsModalVisible(true);
  };

  const handleCancel = () => {
    setIsModalVisible(false);
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={showModal}>
        <Tag 
          color={ratingInfo.color} 
          style={{ 
            margin: 0, 
            fontWeight: 'bold',
            cursor: 'pointer'
          }}
          icon={<InfoCircleOutlined />}
        >
          {ratingInfo.level.toUpperCase()}
        </Tag>
        <Text style={{ color: '#c3c0c0', fontSize: '12px' }}>
          Rating: {(criteria * 100).toFixed(0)}%
        </Text>
      </div>

      <Modal
        title={`${username}'s Rating: ${ratingInfo.level.toUpperCase()}`}
        open={isModalVisible}
        onCancel={handleCancel}
        footer={null}
        style={{ maxWidth: '500px' }}
      >
        <div style={{ marginTop: '16px' }}>
          <Text strong style={{ fontSize: '16px', display: 'block', marginBottom: '12px' }}>
            {ratingInfo.title}
          </Text>
          
          <div style={{ marginTop: '16px' }}>
            <Text strong>Tips for improvement:</Text>
            <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
              {ratingInfo.tips.map((tip, index) => (
                <li key={index} style={{ marginBottom: '8px' }}>
                  <Text>{tip}</Text>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ 
            marginTop: '20px', 
            padding: '12px', 
            background: '#f5f5f5', 
            borderRadius: '6px' 
          }}>
            <Text type="secondary" style={{ fontSize: '12px' }}>
              Your current rating score: <strong>{(criteria * 100).toFixed(2)}%</strong>
            </Text>
          </div>
        </div>
      </Modal>
    </>
  );
}