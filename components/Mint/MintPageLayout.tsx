import { Suspense, useEffect, type ReactNode } from 'react';
import Head from 'next/head';
import LoadingSkeleton from '../util/LoadingSkeleton';
import TeslaCoilLightning from './TeslaCoilLightning';

interface MintPageLayoutProps {
  children: ReactNode;
}

export default function MintPageLayout({ children }: MintPageLayoutProps) {
  useEffect(() => {
    const root = document.documentElement;
    const { body } = document;
    root.classList.add('mint-route');
    body.classList.add('mint-route');
    return () => {
      root.classList.remove('mint-route');
      body.classList.remove('mint-route');
    };
  }, []);

  return (
    <main className="container mint-page">
      <Head>
        <title>Mint - Fright Club</title>
        <meta
          content="Mint a Fright Club NFT in Frankenstein's laboratory"
          name="description"
        />
        <link href="/favicon.ico" rel="icon" />
      </Head>
      <div className="background-image-y" aria-hidden="true" />
      <TeslaCoilLightning />
      <div className="mint-page-content">
        <Suspense fallback={<LoadingSkeleton height={400} />}>{children}</Suspense>
      </div>
    </main>
  );
}
