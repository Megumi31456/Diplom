'use client'
import {Button} from 'antd';

import Link from "next/link";
import "@/components/mainstyle.css";

export default function Home (){
  return (
      <div className="auth-parent h-screen">
          <div className="navigation-list">
              <Link className="navigation-link" href="/works">Take a look</Link>
              <div className="signIn-button">
                  <Button danger href="/authorization">Sign in</Button>
              </div>
              <div className="signUp-button">
                  <Button href="/registration">Sign up</Button>
              </div>
          </div>
      </div>

  );
}
