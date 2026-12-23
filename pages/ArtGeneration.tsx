import type { GetServerSideProps, NextPage } from 'next';

// Public art generation and metadata mutation are offline.
export const getServerSideProps: GetServerSideProps = async () => {
  return { notFound: true };
};

const ArtGenerationPage: NextPage = () => {
  return null;
};

export default ArtGenerationPage;
