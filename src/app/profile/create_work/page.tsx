'use client'

import { Button, Form, Input, message, Upload} from "antd";
import { UploadOutlined } from '@ant-design/icons';
import { createClient } from '@/config/supabase-browser-config';
import { useEffect, useState } from 'react';
import TagSelector from "@/components/TagSelector";
import Image from "next/image";
import "@/components/reg-style.css";
import Back from "../../../../public/back.png";

export default function CreateWorkPage() {
    const [messageApi, contextHolder] = message.useMessage();
    const [form] = Form.useForm();
    const db = createClient();
    const [loading, setLoading] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [user, setUser] = useState<any>(null);

    const getUser = async () => {
        try {
            setLoading(true);
            const {data, error} = await db.auth.getUser();
            if (error) {
                throw new Error(error.message);
            }
            const userProfile = await db.from('Users').select('*').eq('UsersID', data?.user.id).single();
            setUser({ ...data?.user, profile: userProfile.data});
        } catch (error: any){
            messageApi.error(error.message);
        } finally {
            setLoading(false);
        }
    }
    useEffect(() => {
        getUser();
    }, []);
    const handleUploadChange = (info) => {
        setUploadFile(info.fileList[0] || null);
    };
    const validateContent = (_, __) => {
        const text = form.getFieldValue('ContentText');
        if (uploadFile || (text && text.trim())) {
            return Promise.resolve();
        }
        return Promise.reject(new Error('Fill in at least one field: text or image'));
    };
    const onSubmit = async (values) => {
        try {
            setLoading(true);
            let imageUrl = null;
            if (uploadFile && uploadFile.originFileObj) {
                const file = uploadFile.originFileObj;
                const filePath = `images/${Date.now()}_${file.name}`;
                const { data: uploadData, error: uploadError } = await db.storage
                    .from('images')
                    .upload(filePath, file);
                if (uploadError) {
                    console.error('uploadError=', uploadError);
                    throw new Error(uploadError.message);
                }
                const { data: publicUrlData } = db.storage
                    .from('images')
                    .getPublicUrl(filePath);
                imageUrl = publicUrlData?.publicUrl;
            }
            const { error: insertError } = await db.from('Works').insert([{
                UsersID: user.id,
                ContentImg: imageUrl,
                ContentText: values.ContentText || null,
                TagsID: values.TagsID || null,
            }]);
            if (insertError) throw new Error(insertError.message);

            messageApi.success("Work added successfully!");
            form.resetFields();
            setUploadFile(null);
        } catch (error) {
            messageApi.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center auth-parent">
            {contextHolder}
            <header className="reg-header">
                <a className="back_link" href="/profile">
                    <span className="visually-hidden">Back</span>
                    <Image src={Back} alt="back"/>
                </a>
            </header>
            <div className="main-index">
                <Form
                    form={form}
                    className="flex flex-col w-[500px] gap-5 p-6"
                    layout="vertical"
                    onFinish={onSubmit}
                >
                    <h1 className="text-2xl font-bold mb-2 text-white">Add a work</h1>

                    <Form.Item label={<label style={{color: 'white'}}>Image</label>} required={false} shouldUpdate>
                        <Upload
                            beforeUpload={() => false}
                            onChange={handleUploadChange}
                            fileList={uploadFile ? [uploadFile] : []}
                            maxCount={1}
                            accept="image/*"
                        >
                            <Button icon={<UploadOutlined/>}>Upload an image</Button>
                        </Upload>
                    </Form.Item>
                    <Form.Item
                        name="ContentText"
                        label={<label style={{color: 'white'}}>The text of the work</label>}
                        required={false}
                        rules={[
                            {validator: validateContent}
                        ]}
                    >
                        <Input.TextArea placeholder="Enter the text of the work" rows={4}/>
                    </Form.Item>

                    <Form.Item
                        name="TagsID"
                        label={<label style={{color: 'white'}}>Tags</label>}
                    >
                        <TagSelector/>
                    </Form.Item>
                    <Button htmlType="submit" loading={loading}>
                        Publish the work
                    </Button>
                </Form>
            </div>
        </div>
    );
}


