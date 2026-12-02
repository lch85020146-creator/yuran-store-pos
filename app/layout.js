import './globals.css';

export var metadata = {
  title: 'Yuran POS',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'Yuran POS', statusBarStyle: 'black-translucent' },
  other: { 'mobile-web-app-capable': 'yes' }
};

export var viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#111827'
};

export default function RootLayout(props) {
  return (
    <html lang="ko">
      <head>
        <link rel="apple-touch-icon" href="/icon-180.png" />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
