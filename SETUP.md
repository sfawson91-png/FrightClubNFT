# FrightClub Website Setup Guide

## Environment Variables

Create a `.env.local` file in your project root with the following variables.

Server-only secrets must **never** use the `NEXT_PUBLIC_` prefix. Next.js inlines `NEXT_PUBLIC_*` values into client JavaScript.

```bash
# Database (server-only)
POSTGRES_PRISMA_URL="your_postgres_url"
POSTGRES_URL_NON_POOLING="your_postgres_direct_url"

# Wallet Connect (public client config)
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID="your_walletconnect_project_id"

# Vercel Blob Storage (server-only)
BLOB_READ_WRITE_TOKEN="your_vercel_blob_token"

# IPFS Configuration
# Gateway URLs are public. API credentials are server-only.
NEXT_PUBLIC_IPFS_GATEWAY="https://ipfs.io/ipfs/"
IPFS_API_URL="https://ipfs.infura.io:5001"
IPFS_AUTH_HEADER="Basic your_base64_encoded_credentials"

# Alchemy API (restrict this key by domain in the Alchemy dashboard)
NEXT_PUBLIC_ALCHEMY_API_KEY="your_alchemy_api_key"

# Admin API secret (server-only). Required for metadata, user-data, and blob write routes.
ADMIN_API_SECRET="your_long_random_admin_secret"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your_nextauth_secret"

# MongoDB (if using)
MONGODB_URI="your_mongodb_uri"
```

If this project previously used `NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_POSTGRES_PRISMA_URL`, `NEXT_PUBLIC_POSTGRES_URL_NON_POOLING`, or `NEXT_PUBLIC_IPFS_AUTH_HEADER`, rename those variables in Vercel and rotate any values that were exposed to the browser.

## IPFS Setup

### Option 1: Infura IPFS
1. Sign up for Infura account
2. Create a new IPFS project
3. Get your project ID and secret
4. Set `IPFS_API_URL` to `https://ipfs.infura.io:5001`
5. Set `IPFS_AUTH_HEADER` to `Basic ${base64(projectId:secret)}`

### Option 2: Pinata
1. Sign up for Pinata account
2. Get your API key and secret
3. Set `IPFS_API_URL` to `https://api.pinata.cloud`
4. Update the IPFS client configuration in `lib/ipfs-server.ts`

### Option 3: Local IPFS Node
1. Install IPFS locally
2. Start IPFS daemon
3. Set `IPFS_API_URL` to `http://localhost:5001`

## Smart Contract Integration

The website is configured to work with your existing FrightClub smart contract:
- Contract Address: `0x46b77a64dCeE752dd4F9e5b26A5273B2e182e57A`
- Network: Ethereum Mainnet (Chain ID: 1)
- Mint Price: 0.02 ETH per NFT
- Max per transaction: 3 NFTs
- Max per wallet: 10 NFTs

## Art Generation Integration

The public `/ArtGeneration` page is offline. Unauthenticated requests to metadata and user-data APIs are rejected.

Admin requests must send the server-side `ADMIN_API_SECRET` as either:

- `Authorization: Bearer <ADMIN_API_SECRET>`
- `x-admin-secret: <ADMIN_API_SECRET>`

### API Usage

```javascript
// Update metadata when art generation completes (admin only)
const response = await fetch('/api/ipfs/update-metadata', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${process.env.ADMIN_API_SECRET}`,
  },
  body: JSON.stringify({
    tokenId: 123,
    imageHash: 'QmYourImageHash',
    animationHash: 'QmYourAnimationHash', // optional
    attributes: [ // optional
      { trait_type: 'Background', value: 'Spooky' },
      { trait_type: 'Rarity', value: 'Rare' }
    ]
  })
});
```

Protected routes:

- `/api/ipfs/update-metadata`
- `/api/postUserData`
- `/api/getUserData`
- `/api/saveUserData`
- `/api/address/upload/route`

## Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Rotate the previously committed Vercel Blob read/write token
4. Deploy automatically on push to main branch

### Other Platforms
1. Build the project: `npm run build`
2. Start the production server: `npm start`
3. Configure your hosting platform with the built files

## Performance Optimizations

The website includes several performance optimizations:
- Image optimization with Next.js Image component
- Code splitting and lazy loading
- Bundle optimization
- Caching headers
- Mobile-first responsive design

## Features

### ✅ Completed
- Enhanced homepage with modern UI
- Improved minting flow with better error handling
- IPFS integration for metadata updates
- Mobile-responsive design
- Performance optimizations
- Art generation management system

### 🔄 In Progress
- Advanced analytics dashboard
- Community features
- Marketplace integration

## Support

For technical support or questions:
- Email: saulweiloveman@gmail.com
- Twitter: @FrightClub_NFT
- Developer: @saul_loveman (FOAM Softwares)
