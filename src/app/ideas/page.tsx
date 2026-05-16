'use client';
import "@/components/style.css";
import Link from "next/link";
import IdeasList from "@/components/IdeasList";
import { useState } from "react";

export default function IdeasPage() {
  const [searchQuery, setSearchQuery] = useState('');
  
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };
  return (
      <div>
        <header className="page-header">
        <nav className="navigation">
            <ul className="navigation-list">
                <li className="navigation-item">
                  <input 
                    className="search input-field" 
                    type="text" 
                    placeholder="Searching by tags..." 
                    value={searchQuery}
                    onChange={handleSearchChange}
                  />
                </li>
                <li className="navigation-item">
                    <Link href="/profile" className="navigation-link">
                        <span className="profile-link">Profile</span>
                    </Link>
                </li>
            </ul>
        </nav>
        <div className="page-links-container">
            <ul className="link-header">
                <li className="header-item"><a className="page-link now-off" href="/works">works /</a></li>
                <li className="header-item"><a className="page-link now-on"> Ideas</a></li>
            </ul>
        </div>
    </header>
    <main className="main-index">
      <div className="card-container">
        <IdeasList searchTag={searchQuery}/>
      </div>
    </main>
      </div>
  );
}
