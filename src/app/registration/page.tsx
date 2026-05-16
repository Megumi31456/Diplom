'use client'
import Image from "next/image";
import "@/components/reg-style.css";
import Back from "../../../public/back.png";
import {Button, Form, Input, message} from "antd";
import { createClient } from '@/config/supabase-browser-config';
import {useState} from "react";

export default function RegistrationPage() {
    const supabase = createClient();
    const [messageApi, contextHolder] = message.useMessage();
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    
    const onSubmit = async (values: any) => {
        try {
            setLoading(true);
        
            const { data: authData, error: signUpError } = await supabase.auth.signUp({
                email: values.email,
                password: values.password,
                options: {
                    data: {
                        username: values.username,
                    },
                },
            });
        
            if (signUpError) throw new Error(signUpError.message);
        
            if (authData.user) {
                const { error: insertError } = await supabase
                    .from('Users')
                    .insert({
                        UsersID: authData.user.id,
                        Email: values.email,
                        Username: values.username,
                        RolesID: 1,
                    });
            
                if (insertError) {
                    console.error('Error saving user:', insertError);
                    throw new Error('Failed to save user profile');
                }
            }
        
            messageApi.success("Successfully registered!");
            form.resetFields();
        
        } catch (error: any) {
            messageApi.error(error.message);
        } finally {
            setLoading(false);
        }
    };
    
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
                    <Form form={form} className="flex flex-col" layout="vertical" onFinish={onSubmit}>
                        <div>
                            <ul className="link-header-reg">
                                <li className="header-item"><a className="page-link now-on">Registration </a></li>
                                <li className="header-item"><a className="page-link now-off" href="/authorization">/ authorization</a></li>
                            </ul>
                        </div>
                        <Form.Item
                            name="username"
                            rules={[{required: true, message: "Enter your username"}]}>
                            <Input placeholder="Enter your username" />
                        </Form.Item>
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
                        <Button htmlType="submit" loading={loading}>Register</Button>
                    </Form>
                </div>
            </main>
        </div>
    );
}