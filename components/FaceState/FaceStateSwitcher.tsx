'use client';

import { FormEvent, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Alert,
  Button,
  TextField,
  Typography,
} from '@mui/material';
import { useConnectModal } from '@rainbow-me/rainbowkit';
import {
  useAccount,
  useChainId,
  useReadContract,
  useSwitchChain,
} from 'wagmi';
import { mainnet } from 'viem/chains';
import MonsterCard from './MonsterCard';
import {
  FRIGHT_CLUB_ABI,
  FRIGHT_CLUB_ADDRESS,
  FRIGHT_CLUB_MAX_TOKEN_ID,
  FRIGHT_CLUB_MIN_TOKEN_ID,
  describeFaceStateUris,
  parseLookupTokenId,
  shortenAddress,
} from '@/lib/frightClub';

export default function FaceStateSwitcher() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const { openConnectModal } = useConnectModal();
  const [lookupInput, setLookupInput] = useState('1');
  const [lookupTokenId, setLookupTokenId] = useState<number | null>(1);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const wrongNetwork = isConnected && chainId !== mainnet.id;

  const jokingUri = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'stateBaseURIs',
    args: [0],
    chainId: mainnet.id,
  });
  const scaryUri = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'stateBaseURIs',
    args: [1],
    chainId: mainnet.id,
  });
  const straightUri = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'stateBaseURIs',
    args: [2],
    chainId: mainnet.id,
  });

  const uriReadsPending =
    jokingUri.isPending || scaryUri.isPending || straightUri.isPending;
  const uriReadsReady = !uriReadsPending;
  const uriReadsError = jokingUri.isError || scaryUri.isError || straightUri.isError;

  const uriStatuses = useMemo(
    () =>
      describeFaceStateUris([
        typeof jokingUri.data === 'string' ? jokingUri.data : '',
        typeof scaryUri.data === 'string' ? scaryUri.data : '',
        typeof straightUri.data === 'string' ? straightUri.data : '',
      ]),
    [jokingUri.data, scaryUri.data, straightUri.data]
  );

  const {
    data: ownedTokensRaw,
    isPending: tokensPending,
    isError: tokensError,
    refetch: refetchOwnedTokens,
  } = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'tokensOfOwner',
    args: address ? [address] : undefined,
    chainId: mainnet.id,
    query: { enabled: Boolean(address) },
  });

  const ownedTokenIds = useMemo(() => {
    if (!Array.isArray(ownedTokensRaw)) return [];
    return (ownedTokensRaw as Array<bigint | number | string>).map((id) => Number(id));
  }, [ownedTokensRaw]);

  const isHolder = isConnected && ownedTokenIds.length > 0;
  const isNonHolder = isConnected && !tokensPending && ownedTokenIds.length === 0;

  const handleLookup = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseLookupTokenId(lookupInput);
    if (parsed === null) {
      setLookupError(
        `Enter a token ID from ${FRIGHT_CLUB_MIN_TOKEN_ID} to ${FRIGHT_CLUB_MAX_TOKEN_ID}.`
      );
      setLookupTokenId(null);
      return;
    }
    setLookupError(null);
    setLookupTokenId(parsed);
  };

  return (
    <div className="face-state-shell">
      <header className="face-state-hero">
        <Image src="/logo.svg" alt="Fright Club" width={188} height={76} priority />
        <Typography variant="h3" component="h1">
          Face State Switcher
        </Typography>
        <Typography className="face-state-lead" variant="body1">
          Every Fright Club monster keeps its expression on Ethereum. Holders can
          switch a token between Joking, Scary, and Straight Face. The artwork
          for each state is read live from the contract, so new looks appear
          here as soon as they are set on-chain.
        </Typography>
      </header>

      <section className="face-state-panel" aria-labelledby="face-state-status-heading">
        <Typography id="face-state-status-heading" variant="h5" component="h2">
          On-chain Face States
        </Typography>
        <Typography className="face-state-help" variant="body2">
          These base URIs are loaded live from the contract on every visit.
        </Typography>
        <div className="face-state-status-grid">
          {uriStatuses.map((status) => (
            <div
              key={status.id}
              className={`face-state-status-card${
                uriReadsReady
                  ? status.configured
                    ? ' is-ready'
                    : ' is-soon'
                  : ''
              }`}
            >
              <Typography variant="h6">{status.label}</Typography>
              <Typography variant="body2">
                {!uriReadsPending && status.configured
                  ? status.distinct
                    ? 'Distinct artwork is live on-chain.'
                    : `Live, currently sharing artwork with ${status.sharedWith.join(
                        ' and '
                      )}.`
                  : uriReadsPending
                    ? 'Checking the contract…'
                    : 'Coming soon. This state is not configured on-chain yet.'}
              </Typography>
            </div>
          ))}
        </div>
        {uriReadsError && (
          <Alert severity="error" className="face-state-inline-alert">
            Could not read Face State URIs from Ethereum. Refresh and try again.
          </Alert>
        )}
      </section>

      <section className="face-state-panel" aria-labelledby="face-state-wallet-heading">
        <Typography id="face-state-wallet-heading" variant="h5" component="h2">
          {isHolder ? 'Your monsters' : 'Holder switcher'}
        </Typography>

        {!isConnected && (
          <div className="face-state-empty">
            <Typography variant="body1">
              Connect MetaMask, Coinbase Wallet, or another browser wallet to
              load the Fright Club NFTs you own and switch their Face State.
            </Typography>
            <ol className="face-state-steps">
              <li>Connect your wallet on Ethereum mainnet.</li>
              <li>We load the Fright Club tokens you own and each current Face State.</li>
              <li>Pick a configured state and confirm the switch in your wallet.</li>
            </ol>
            <Button
              variant="contained"
              className="face-state-primary-btn"
              onClick={() => openConnectModal?.()}
            >
              Connect Wallet
            </Button>
          </div>
        )}

        {isConnected && (
          <Typography className="face-state-help" variant="body2">
            Connected as {shortenAddress(address, 4)}
          </Typography>
        )}

        {wrongNetwork && (
          <Alert
            severity="warning"
            className="face-state-inline-alert"
            action={
              <Button color="inherit" size="small" onClick={() => switchChain?.({ chainId: mainnet.id })}>
                Switch
              </Button>
            }
          >
            Face State writes happen on Ethereum mainnet. Switch networks to
            send a transaction. Lookups still work from here.
          </Alert>
        )}

        {isConnected && tokensPending && (
          <Typography className="face-state-help">Loading your Fright Club tokens…</Typography>
        )}

        {tokensError && (
          <Alert severity="error" className="face-state-inline-alert">
            Could not load tokens for this wallet. Check the network and try again.
          </Alert>
        )}

        {isNonHolder && (
          <div className="face-state-empty">
            <Typography variant="body1">
              This wallet does not currently own a Fright Club NFT. You can still
              inspect any token below, or mint a monster if the lab is open.
            </Typography>
          </div>
        )}

        {isHolder && (
          <div className="face-state-grid">
            {ownedTokenIds.map((tokenId) => (
              <MonsterCard
                key={tokenId}
                tokenId={tokenId}
                uriStatuses={uriStatuses}
                urisReady={uriReadsReady}
                canMutate
                onUpdated={() => {
                  void refetchOwnedTokens();
                  void jokingUri.refetch();
                  void scaryUri.refetch();
                  void straightUri.refetch();
                }}
              />
            ))}
          </div>
        )}
      </section>

      <section className="face-state-panel" aria-labelledby="face-state-lookup-heading">
        <Typography id="face-state-lookup-heading" variant="h5" component="h2">
          Look up any monster
        </Typography>
        <Typography className="face-state-help" variant="body2">
          Anyone can inspect a token from {FRIGHT_CLUB_MIN_TOKEN_ID} to{' '}
          {FRIGHT_CLUB_MAX_TOKEN_ID} in read-only mode. If the connected wallet
          owns that token, the switcher unlocks on the card.
        </Typography>
        <form className="face-state-lookup" onSubmit={handleLookup}>
          <TextField
            label="Token ID"
            value={lookupInput}
            onChange={(event) => setLookupInput(event.target.value)}
            inputProps={{ inputMode: 'numeric', min: FRIGHT_CLUB_MIN_TOKEN_ID, max: FRIGHT_CLUB_MAX_TOKEN_ID }}
            size="small"
          />
          <Button type="submit" variant="contained" className="face-state-primary-btn">
            Inspect Face State
          </Button>
        </form>
        {lookupError && (
          <Alert severity="error" className="face-state-inline-alert">
            {lookupError}
          </Alert>
        )}
        {lookupTokenId !== null && (
          <div className="face-state-lookup-result">
            <MonsterCard
              tokenId={lookupTokenId}
              uriStatuses={uriStatuses}
              urisReady={uriReadsReady}
              canMutate={Boolean(isConnected)}
              onUpdated={() => {
                void refetchOwnedTokens();
                void jokingUri.refetch();
                void scaryUri.refetch();
                void straightUri.refetch();
              }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
