import type { NextPage } from 'next';
import Head from 'next/head';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useGesture } from 'react-use-gesture';
import Footer from '../components/Footer';
import { useAccount } from 'wagmi';

const DESKTOP_FLASHLIGHT_SIZE = 220;
const MOBILE_FLASHLIGHT_SIZE = 170;
const MOBILE_MAX_WIDTH = 768;

const getDefaultFlashlightSize = () => {
  if (typeof window === 'undefined') return DESKTOP_FLASHLIGHT_SIZE;
  return window.innerWidth <= MOBILE_MAX_WIDTH
    ? MOBILE_FLASHLIGHT_SIZE
    : DESKTOP_FLASHLIGHT_SIZE;
};

const Home: NextPage = () => {
  const { isConnected } = useAccount();
  const [flashlightSize, setFlashlightSize] = useState<number>(DESKTOP_FLASHLIGHT_SIZE);
  const [clickCount, setClickCount] = useState<number>(0);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const flashlightSizeRef = useRef(flashlightSize);
  flashlightSizeRef.current = flashlightSize;

  const lightOverlay = (x: number, y: number) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    overlay.style.setProperty('--x', `${x}px`);
    overlay.style.setProperty('--y', `${y}px`);
    overlay.style.setProperty('--size', `${flashlightSizeRef.current}px`);
    overlay.classList.add('is-lit');
  };

  const bind = useGesture({
    onMove: ({ xy: [x, y] }) => {
      lightOverlay(x, y);
    },
    onClick: (event) => {
      const nativeEvent = event.event as PointerEvent | MouseEvent | TouchEvent;
      const pointerType =
        nativeEvent && 'pointerType' in nativeEvent
          ? (nativeEvent as PointerEvent).pointerType
          : undefined;
      // Touch taps should move the beam, not enlarge it.
      if (pointerType === 'touch' || window.innerWidth <= MOBILE_MAX_WIDTH) {
        return;
      }
      if (event.event.target instanceof HTMLElement) {
        if (!event.event.target.closest('a, button')) {
          if (clickCount === 3) {
            setFlashlightSize(getDefaultFlashlightSize());
            setClickCount(0);
          } else {
            setFlashlightSize((p) => p * 1.5);
            setClickCount((p) => p + 1);
          }
        }
      }
    },
  });

  useEffect(() => {
    setFlashlightSize(getDefaultFlashlightSize());
  }, []);

  useEffect(() => {
    overlayRef.current?.style.setProperty('--size', `${flashlightSize}px`);
  }, [flashlightSize]);

  useEffect(() => {
    const lightFromTouch = (event: TouchEvent) => {
      const touch = event.touches[0] ?? event.changedTouches[0];
      if (!touch) return;
      lightOverlay(touch.clientX, touch.clientY);
    };

    window.addEventListener('touchstart', lightFromTouch, { passive: true });
    window.addEventListener('touchmove', lightFromTouch, { passive: true });
    return () => {
      window.removeEventListener('touchstart', lightFromTouch);
      window.removeEventListener('touchmove', lightFromTouch);
    };
  }, []);

  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      const overlay = overlayRef.current;
      if (!overlay) return;
      const { gamma, beta } = e;
      if (gamma != null && beta != null) {
        const x = (gamma + 90) * (window.innerWidth / 180);
        const y = (beta + 180) * (window.innerHeight / 360);
        overlay.style.setProperty('--x', `${x}px`);
        overlay.style.setProperty('--y', `${y}px`);
      }
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, []);

  return (
    <main className="container" {...bind()}>
      <Head>
        <title>🧛‍♂️ Fright Club 🧟‍♂️</title>
        <meta name="description" content="3131 animated monsters ready for fun at the Fright Club" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className={`background-image-x ${isConnected ? 'loggedin' : 'loggedout'}`} />
      <div className="overlay overlay-home" ref={overlayRef} />

      <Image src="/logo.svg" alt="Logo" width={500} height={200} className="logo" priority />

      <div className="myfooter">
        <Footer />
      </div>
    </main>
  );
};

export default Home;
