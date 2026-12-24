import { useEffect, type ReactNode } from 'react';
import Head from 'next/head';

interface FaceStateLayoutProps {
  children: ReactNode;
}

export default function FaceStateLayout({ children }: FaceStateLayoutProps) {
  useEffect(() => {
    const root = document.documentElement;
    const { body } = document;
    root.classList.add('face-state-route');
    body.classList.add('face-state-route');
    return () => {
      root.classList.remove('face-state-route');
      body.classList.remove('face-state-route');
    };
  }, []);

  return (
    <main className="container face-state-page">
      <Head>
        <title>Face State - Fright Club</title>
        <meta
          content="Connect a wallet, inspect Fright Club Face States, and switch your monster on-chain."
          name="description"
        />
        <link href="/favicon.ico" rel="icon" />
      </Head>
      <div className="background-image-faces" aria-hidden="true" />
      <div className="face-state-page-content">{children}</div>
    </main>
  );
}
