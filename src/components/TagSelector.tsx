import { Select, Spin, Button, Modal, Form as AntForm, Input, message, Space } from "antd";
import { useEffect, useState } from "react";
import { createClient } from "@/config/supabase-browser-config";
import "@/components/reg-style.css";

const db = createClient();

type Tag = {
  TagsID: string;
  TagsDescription: string;
};

type TagSelectorProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export default function TagSelector({ value, onChange }: TagSelectorProps) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [form] = AntForm.useForm();
  const [msg, ctx] = message.useMessage();
  const fetchTags = async () => {
    setLoading(true);
    const { data, error } = await db.from("Tags").select("*");
    if (!error && data) setTags(data);
    setLoading(false);
  };
  useEffect(() => { fetchTags(); }, []);
  const handleAddTag = async () => {
    try {
      const { TagsID, TagsDescription } = form.getFieldsValue();
      if (!TagsID || !TagsDescription) {
        msg.error("Fill in both fields!");
        return;
      }
      if (tags.some(t => t.TagsID.toLowerCase() === TagsID.trim().toLowerCase())) {
        msg.error("The tag with this name already exists");
        return;
      }
      setModalLoading(true);
      const { data: newTag, error } = await db
        .from("Tags")
        .insert({ TagsID: TagsID.trim(), TagsDescription: TagsDescription.trim() })
        .select()
        .single();
      if (error) throw new Error(error.message);
      setTags(prev => [...prev, newTag]);
      setModalOpen(false);
      form.resetFields();
      msg.success("The tag has been added!");
      onChange?.(newTag.TagsID);
    } catch (err: any) {
      msg.error(err.message);
    } finally {
      setModalLoading(false);
    }
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      {ctx}
      <Space>
        <Select
          style={{ minWidth: 240, width: 300 }}
          placeholder="Select an tag"
          loading={loading}
          value={value}
          onChange={onChange}
          optionLabelProp="label"
          options={tags.map(tag => ({
            value: tag.TagsID,
            label: `${tag.TagsID} - ${tag.TagsDescription}`,
          }))}
          notFoundContent={loading ? <Spin size="small" /> : "There are no tags"}
          showSearch
          allowClear
        />
        <Button type="dashed" onClick={() => setModalOpen(true)}>
          + Add a new tag
        </Button>
      </Space>
      <Modal className="my-gray-modal"
        open={modalOpen}
        
        title="Add a new tag"
        onOk={handleAddTag}
        onCancel={() => { setModalOpen(false); form.resetFields(); } }
        okText="Add"
        cancelText="Cancel"
        confirmLoading={modalLoading}
      >
        <AntForm form={form} layout="vertical">
          <AntForm.Item
            name="TagsID"
            label="Tag name"
            rules={[
              { required: true, message: "Enter a tag name (for example, nature)" },
            ]}
          >
            <Input maxLength={50} placeholder="For example, nature, summer, my_tag" />
          </AntForm.Item>
          <AntForm.Item
            name="TagsDescription"
            label="Tag Description"
            rules={[{ required: true, message: "Enter a description of the tag" }]}
          >
            <Input maxLength={100} placeholder="Nature, Summer, My tag..." />
          </AntForm.Item>
        </AntForm>
      </Modal>
    </Space>
  );
}
