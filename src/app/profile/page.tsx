import { createClient } from '@/config/supabase-server-config';
import Image from "next/image";
import Back from "../../../public/back.png";
import '@/components/profile.css'
import ClientLogoutButton from '@/components/ClientLogoutButton';
import { Button } from 'antd';
import SavedItemsList from "@/components/SavedWorksList";
import UserRating from '@/components/UserRating';
import { calculateUserCriteria } from '@/components/calculateCriteria';

export default async function ProfilePage() {
    const db = await createClient();
    const {data, error} = await db.auth.getUser();
    let user = null;
    let isAdmin = false;
    let userCriteria = 0;

    if (data?.user) {
        const userProfile = await db.from('Users').select('*').eq('UsersID', data.user.id).single();
        user = { ...data.user, profile: userProfile.data};
        
        isAdmin = userProfile.data?.RolesID === 2;

        try {
            userCriteria = await calculateUserCriteria(data.user.id);
        } catch (criteriaError) {
            console.error('Error calculating user criteria:', criteriaError);
            userCriteria = 0;
        }
    } else {
        console.log(error);
    }

    return (
        <div className="profile-container">
            <header className="profile-header">
                <a className="back-button" href="/works">
                    <Image src={Back} alt="back" />
                </a>
                <div className="username-container">
                    {user && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <p className="username">{user.profile?.Username}</p>
                            <UserRating 
                                criteria={userCriteria} 
                                username={user.profile?.Username || 'User'}
                            />
                        </div>
                    )}
                </div>
                <div className="logout-button">
                    <ClientLogoutButton />
                </div>
            </header>
            <main className="profile-main">
                <div className="sub-but">
                    <Button href="/subscriptions" style={{marginRight: 5}}>Subscribe</Button>
                    
                    {isAdmin && (
                        <Button 
                            href="/statistics" 
                            type="primary"
                            style={{
                                marginLeft: 10,
                                background: '#667eea',
                                borderColor: '#667eea'
                            }}
                        >
                            Statistics
                        </Button>
                    )}
                </div>
                <div className="create BTN-container">
                    <Button href="/profile/create_work" style={{marginRight: 24}}>Create work</Button>
                    <Button href="/profile/create_idea" style={{marginLeft: 24}}>Create idea</Button>
                </div>
                <div className="collection-profile">Your collection</div>
                <div className="saved-list">
                    <SavedItemsList />
                </div>
            </main>
        </div>
    );
}