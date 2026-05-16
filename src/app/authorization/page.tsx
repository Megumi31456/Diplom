'use client'

import Image from "next/image";
import "@/components/reg-style.css";
import Back from "../../../public/back.png";
import {Button, Form, Input, message} from "antd";

import { createClient } from "@/config/supabase-browser-config";
import {useState} from "react";
import {useRouter} from "next/navigation";

export default function AuthorizationPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const onSubmit = async (values: any) => {
        try {
            setLoading(true);
            const  {email, password} = values;
            const db = createClient();
            const {error} = await db.auth.signInWithPassword({
                email,
                password,
            });
            if (error) {
                const friendlyMessage = error.message.includes('Invalid login credentials')
                    ? 'Incorrect email or password'
                    : error.message;
                throw new Error(friendlyMessage);
            } else {
                messageApi.success("Successful login");
                router.push("/works");
            }
        } catch (error: any) {
            messageApi.error(error.message);
        } finally {
            setLoading(false);
        }
    }
    return (
        <div>
            <header className="reg-header">
                <a className="back_link" href="/works">
                    <span className="visually-hidden">Back</span>
                    <Image src={Back} alt="back" />
                </a>
            </header>
            <main className="main-index">
                <div className="flex items-center justify-center auth-parent">
                    {contextHolder}
                    <Form className="flex flex-col" layout="vertical" onFinish={onSubmit}>
                        <div>
                            <ul className="link-header-reg">
                                <li className="header-item"><a className="page-link now-off" href="/registration">registration /</a></li>
                                <li className="header-item"><a className="page-link now-on"> Authorization</a></li>
                            </ul>
                        </div>
                        <Form.Item
                            name="email"
                            rules={[
                                {required: true, message: "Enter email address"},
                                {type: "email", message: "Enter a valid email address"},
                            ]}>
                            <Input placeholder="Enter email address" />
                        </Form.Item>
                        <Form.Item
                            name="password"
                            rules={[{required: true, message: "Enter your password"}]}>
                            <Input.Password placeholder="Enter your password" />
                        </Form.Item>
                        <Button htmlType="submit" loading={loading}>Log in</Button>
                    </Form>
                </div>
            </main>
        </div>
    );
}
