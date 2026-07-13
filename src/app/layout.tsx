import type { Metadata } from "next";import { Cairo } from "next/font/google";import "./globals.css";
const cairo=Cairo({subsets:["arabic"],variable:"--font-cairo"});
export const metadata:Metadata={title:"وصلة | إدارة الاشتراكات",description:"نظام إدارة اشتراكات الإنترنت"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body className={cairo.variable}>{children}</body></html>}
