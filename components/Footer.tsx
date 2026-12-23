import React from 'react';
import { styled } from '@mui/system';

const FooterContainer = styled('footer')({
  color: '#fff',
  width: '100%',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  boxSizing: 'border-box',
});

const SocialLinks = styled('div')({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '18px',
});

const SocialLink = styled('a')({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#fff',
  textDecoration: 'none',
  opacity: 0.92,
  transition: 'opacity 0.15s ease, transform 0.15s ease',
  '&:hover, &:focus-visible': {
    opacity: 1,
    transform: 'translateY(-1px)',
  },
});

const XIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="currentColor"
      d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"
    />
  </svg>
);

const Footer = () => {
  return (
    <FooterContainer>
      <SocialLinks>
        <SocialLink
          href="https://x.com/FrightClub_NFT"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Fright Club on X"
        >
          <XIcon />
        </SocialLink>
        <SocialLink
          href="https://opensea.io/collection/fright-club"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Fright Club on OpenSea"
          style={{ fontSize: 14, letterSpacing: '0.06em', fontWeight: 600 }}
        >
          OpenSea
        </SocialLink>
      </SocialLinks>
    </FooterContainer>
  );
};

export default Footer;
