'use client'
import React from 'react';
import '@ant-design/v5-patch-for-react-19';
import {ConfigProvider} from "antd";

interface AntDesignThemeProps {
    children: React.ReactNode;
}

function AntDesignTheme({ children }: AntDesignThemeProps) {
    const primaryColor = '#fdfdfd'
    return (
        <ConfigProvider
            theme={{
                token: {
                    colorPrimary: primaryColor,
                    controlOutline: 'none',
                    borderRadius: 5
                },
                components: {
                    Button: {
                        controlHeight: 45,
                    },
                    Input: {
                        controlHeight: 45
                    },
                    Select: {
                        controlHeight: 45
                    }
                }
            }}
        >
            {children}
        </ConfigProvider>
    )
}
export default AntDesignTheme;
