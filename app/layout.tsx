import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import Sidebar from '@/components/Sidebar';
import { ToastProvider } from '@/components/ui';

export const metadata: Metadata = {
  title: 'CloudDrive | Ruang Simpan Dokumen Kampus',
  description: 'Aplikasi object storage berbasis cloud untuk mengelola dokumen akademik institusi pendidikan.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen font-sans antialiased">
        <ToastProvider>
          <Suspense>
            <Sidebar>{children}</Sidebar>
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
