import type { Metadata } from 'next'
import '@/index.css'

export const metadata: Metadata = {
  title: 'VeriFlow — identity onboarding',
  description:
    'VeriFlow is a KYC and KYB onboarding app: signed-in applications, camera or file capture, and stored verification records.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="indigo" data-mode="light">
      <head>
        <meta property="og:title" content="VeriFlow" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body>{children}</body>
    </html>
  )
}
