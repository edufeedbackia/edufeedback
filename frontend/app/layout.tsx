import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Analytics } from '@vercel/analytics/next'
import { ToastProvider } from '@/components/toast'
import { TutorialProvider } from '@/components/tutorial-provider'
import { TutorialButton } from '@/components/tutorial-button'
import './globals.css'

export const metadata: Metadata = {
  title: 'SIMEAI: Sistema de Monitoreo Estudiantil con Inteligencia Artificial',
  description: 'Created with v0',
  generator: 'v0.app',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <TutorialProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
          <TutorialButton />
        </TutorialProvider>
        <Analytics />
      </body>
    </html>
  )
}
