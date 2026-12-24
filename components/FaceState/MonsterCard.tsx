'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  LinearProgress,
  Typography,
} from '@mui/material';
import {
  useAccount,
  useChainId,
  useReadContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi';
import { mainnet } from 'viem/chains';
import MonsterMedia from './MonsterMedia';
import {
  ETHERSCAN_ADDRESS_URL,
  ETHERSCAN_TOKEN_URL,
  ETHERSCAN_TX_URL,
  FACE_STATES,
  FRIGHT_CLUB_ABI,
  FRIGHT_CLUB_ADDRESS,
  faceStateLabel,
  formatTxError,
  isConfiguredBaseUri,
  shortenAddress,
  type FaceStateId,
  type FaceStateUriStatus,
} from '@/lib/frightClub';

interface MonsterCardProps {
  tokenId: number;
  uriStatuses: FaceStateUriStatus[];
  urisReady: boolean;
  canMutate: boolean;
  onUpdated?: () => void;
}

export default function MonsterCard({
  tokenId,
  uriStatuses,
  urisReady,
  canMutate,
  onUpdated,
}: MonsterCardProps) {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();
  const [selectedState, setSelectedState] = useState<FaceStateId | null>(null);
  const [confirmingChoice, setConfirmingChoice] = useState(false);

  const tokenIdBig = BigInt(tokenId);
  const wrongNetwork = isConnected && chainId !== mainnet.id;

  const {
    data: faceStateRaw,
    refetch: refetchFaceState,
    isPending: facePending,
  } = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'tokenFaceState',
    args: [tokenIdBig],
    chainId: mainnet.id,
  });

  const {
    data: tokenUriRaw,
    refetch: refetchTokenUri,
    isPending: tokenUriPending,
  } = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'tokenURI',
    args: [tokenIdBig],
    chainId: mainnet.id,
  });

  const { data: ownerRaw, refetch: refetchOwner } = useReadContract({
    address: FRIGHT_CLUB_ADDRESS,
    abi: FRIGHT_CLUB_ABI,
    functionName: 'ownerOf',
    args: [tokenIdBig],
    chainId: mainnet.id,
  });

  const currentState = Number(faceStateRaw ?? 0) as FaceStateId;
  const tokenUri = typeof tokenUriRaw === 'string' ? tokenUriRaw : '';
  const owner = typeof ownerRaw === 'string' ? ownerRaw : '';
  const ownsToken =
    Boolean(address) && owner.toLowerCase() === address?.toLowerCase();

  const {
    writeContract,
    data: txHash,
    isPending: isWritePending,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract();

  const {
    data: receipt,
    isLoading: isConfirming,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: mainnet.id,
  });

  useEffect(() => {
    setSelectedState(currentState);
    setConfirmingChoice(false);
  }, [currentState, tokenId]);

  useEffect(() => {
    if (receipt?.status === 'success') {
      void refetchFaceState();
      void refetchTokenUri();
      void refetchOwner();
      onUpdated?.();
    }
  }, [receipt, refetchFaceState, refetchTokenUri, refetchOwner, onUpdated]);

  const selectedStatus = uriStatuses.find((status) => status.id === selectedState);
  const currentStatus = uriStatuses.find((status) => status.id === currentState);
  const selectedConfigured = isConfiguredBaseUri(selectedStatus?.uri);
  const busy = isWritePending || isConfirming;
  const dirty = selectedState !== null && selectedState !== currentState;

  const switchDisabledReason = useMemo(() => {
    if (!canMutate) return 'Look up a monster you own to switch its Face State.';
    if (!ownsToken) return 'Only the wallet that owns this monster can switch its Face State.';
    if (wrongNetwork) return 'Switch to Ethereum mainnet to send the transaction.';
    if (!dirty) return 'Pick a different Face State to switch.';
    if (!urisReady) return 'Checking which Face States are configured on-chain.';
    if (!selectedConfigured) {
      return `${faceStateLabel(selectedState)} is not configured on-chain yet.`;
    }
    return '';
  }, [
    canMutate,
    ownsToken,
    wrongNetwork,
    dirty,
    selectedConfigured,
    selectedState,
    urisReady,
  ]);

  const handlePick = (state: FaceStateId) => {
    if (busy) return;
    resetWrite();
    setSelectedState(state);
    setConfirmingChoice(false);
  };

  const submitSwitch = () => {
    if (
      selectedState === null ||
      !ownsToken ||
      !selectedConfigured ||
      selectedState === currentState
    ) {
      return;
    }

    if (wrongNetwork) {
      switchChain?.({ chainId: mainnet.id });
      return;
    }

    if (!address) return;

    writeContract({
      address: FRIGHT_CLUB_ADDRESS,
      abi: FRIGHT_CLUB_ABI,
      functionName: 'setFaceState',
      args: [tokenIdBig, selectedState],
      account: address,
      chain: mainnet,
    });
  };

  return (
    <article className="face-state-card">
      <MonsterMedia
        tokenId={tokenId}
        tokenUri={tokenUri}
        loadingUri={tokenUriPending}
      />

      <div className="face-state-card-body">
        <div className="face-state-card-heading">
          <Typography variant="h6" component="h3">
            Fright Club #{tokenId}
          </Typography>
          <Chip
            className={`face-state-badge face-state-badge-${currentState}`}
            label={facePending ? 'Reading…' : faceStateLabel(currentState)}
            size="small"
          />
        </div>

        <Typography className="face-state-owner" variant="body2">
          Owner{' '}
          {owner ? (
            <a
              href={`${ETHERSCAN_ADDRESS_URL}${owner}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {shortenAddress(owner, 4)}
            </a>
          ) : (
            'unknown'
          )}
          {' · '}
          <a
            href={`${ETHERSCAN_TOKEN_URL}${tokenId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Etherscan
          </a>
        </Typography>

        {urisReady && !facePending && currentStatus && !currentStatus.configured && (
          <Alert severity="warning" className="face-state-inline-alert">
            This monster is currently set to {currentStatus.label}, but that
            state has no base URI on-chain yet, so metadata may be empty.
          </Alert>
        )}

        {canMutate && ownsToken ? (
          <>
            <Typography className="face-state-picker-label" variant="body2">
              Choose a Face State
            </Typography>
            <div className="face-state-picker" role="group" aria-label="Face State choices">
              {FACE_STATES.map((state) => {
                const status = uriStatuses.find((item) => item.id === state.id);
                const configured = Boolean(status?.configured);
                const selected = selectedState === state.id;
                return (
                  <button
                    key={state.id}
                    type="button"
                    className={`face-state-choice${selected ? ' is-selected' : ''}${
                      configured ? '' : ' is-unavailable'
                    }`}
                    onClick={() => handlePick(state.id)}
                    disabled={busy}
                    aria-pressed={selected}
                  >
                    <span>{state.label}</span>
                    <small>
                      {!urisReady
                        ? 'Checking…'
                        : state.id === currentState
                          ? 'Current'
                          : configured
                            ? status?.distinct
                              ? 'Ready'
                              : 'Shared art'
                            : 'Coming soon'}
                    </small>
                  </button>
                );
              })}
            </div>

            {urisReady && selectedStatus && !selectedStatus.configured && (
              <Alert severity="info" className="face-state-inline-alert">
                {selectedStatus.label} is coming soon. Switching into an empty
                on-chain base URI would make this token&apos;s metadata blank, so
                the switch stays locked until the owner sets that URI.
              </Alert>
            )}

            {urisReady && selectedStatus?.configured && selectedStatus.sharedWith.length > 0 && (
              <Alert severity="info" className="face-state-inline-alert">
                {selectedStatus.label} currently shares artwork with{' '}
                {selectedStatus.sharedWith.join(' and ')}. The Face State still
                updates on-chain.
              </Alert>
            )}

            {confirmingChoice && dirty && selectedConfigured ? (
              <Box className="face-state-confirm">
                <Typography variant="body2">
                  Switch #{tokenId} from {faceStateLabel(currentState)} to{' '}
                  {faceStateLabel(selectedState)}? This writes to Ethereum
                  mainnet and needs a wallet confirmation.
                </Typography>
                <div className="face-state-confirm-actions">
                  <Button
                    variant="outlined"
                    onClick={() => setConfirmingChoice(false)}
                    disabled={busy}
                  >
                    Keep current
                  </Button>
                  <Button
                    variant="contained"
                    onClick={submitSwitch}
                    disabled={busy}
                    className="face-state-primary-btn"
                  >
                    Confirm switch
                  </Button>
                </div>
              </Box>
            ) : (
              <Button
                fullWidth
                variant="contained"
                className="face-state-primary-btn"
                disabled={Boolean(switchDisabledReason) || busy}
                onClick={() => {
                  if (wrongNetwork) {
                    switchChain?.({ chainId: mainnet.id });
                    return;
                  }
                  setConfirmingChoice(true);
                }}
              >
                {wrongNetwork
                  ? 'Switch to Ethereum'
                  : busy
                    ? isConfirming
                      ? 'Confirming on-chain…'
                      : 'Waiting for wallet…'
                    : dirty
                      ? `Switch to ${faceStateLabel(selectedState)}`
                      : 'Face State is current'}
              </Button>
            )}

            {switchDisabledReason && !busy && dirty && (
              <Typography className="face-state-help" variant="body2">
                {switchDisabledReason}
              </Typography>
            )}
          </>
        ) : (
          <Typography className="face-state-help" variant="body2">
            {ownsToken
              ? 'Connect the owner wallet on Ethereum mainnet to switch this Face State.'
              : 'Read-only lookup. Connect the owner wallet to switch this monster.'}
          </Typography>
        )}

        {isWritePending && (
          <Box className="face-state-progress">
            <Typography variant="body2">Confirm the transaction in your wallet.</Typography>
            <LinearProgress />
          </Box>
        )}

        {isConfirming && txHash && (
          <Box className="face-state-progress">
            <Typography variant="body2">
              Waiting for Ethereum to confirm the Face State change.
            </Typography>
            <LinearProgress />
          </Box>
        )}

        {receipt?.status === 'success' && txHash && (
          <Alert severity="success" className="face-state-inline-alert">
            Face State updated.{' '}
            <a href={`${ETHERSCAN_TX_URL}${txHash}`} target="_blank" rel="noopener noreferrer">
              View transaction
            </a>
          </Alert>
        )}

        {(writeError || receiptError) && (
          <Alert severity="error" className="face-state-inline-alert">
            {formatTxError(writeError || receiptError)}
          </Alert>
        )}
      </div>
    </article>
  );
}
