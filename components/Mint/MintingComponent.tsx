'use client';

import { FCABI } from "./abi";
import React, { useState, useEffect } from "react";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import styled from "@emotion/styled";
import { useConnectModal } from "@rainbow-me/rainbowkit";
import Snackbar from "@mui/material/Snackbar";
import MuiAlert from "@mui/material/Alert";
import Image from "next/image";
import { Box, LinearProgress, Alert } from "@mui/material";

import {
  useAccount,
  useWaitForTransactionReceipt,
  useWriteContract,
  useReadContract,
  useChainId,
  useSwitchChain,
  useSimulateContract,
} from "wagmi";
import { formatEther } from 'viem';
import { mainnet } from 'viem/chains';

const CONTRACT_ADDRESS = "0x46b77a64dCeE752dd4F9e5b26A5273B2e182e57A" as const;
const DEFAULT_MAX_MINT_PER_TX = 3;
const WALLET_MINT_LIMIT = 10;

const StyledCard = styled(Card)({
  maxWidth: 320,
  width: "100%",
  margin: "0 auto",
  padding: "14px 16px 16px",
  textAlign: "center",
  borderRadius: 22,
  backgroundColor: "rgba(8, 14, 22, 0.36)",
  backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(8,14,22,0.16) 100%)",
  border: "1px solid rgba(255, 255, 255, 0.22)",
  boxShadow: "0 18px 48px rgba(0, 0, 0, 0.42)",
  backdropFilter: "blur(18px) saturate(140%)",
  WebkitBackdropFilter: "blur(18px) saturate(140%)",
  color: "#f4f7fb",
  overflow: "hidden",
});

const qtyButtonSx = {
  minWidth: 40,
  width: 40,
  height: 36,
  backgroundColor: "#B31414",
  color: "#fff",
  fontSize: 20,
  fontWeight: 700,
  "&:hover": {
    backgroundColor: "#9F1111",
  },
  "&:active": {
    backgroundColor: "black",
  },
  "&.Mui-disabled": {
    backgroundColor: "rgba(179, 20, 20, 0.35)",
    color: "rgba(255,255,255,0.55)",
  },
};

const MintNFTComponent = () => {
  const [snackbarError, setSnackbarError] = useState<string | null>(null);
  const [_mintAmount, setMintAmount] = useState<number>(1);
  const { isConnected, address } = useAccount();
  const chainIdRaw = useChainId();
  const { switchChain } = useSwitchChain();
  const { openConnectModal } = useConnectModal();

  const { data: maxMintAmountPerTxData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "maxMintAmountPerTx",
    chainId: mainnet.id,
  });

  const { data: totalSupplyData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "totalSupply",
    chainId: mainnet.id,
  });

  const { data: maxSupplyData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "maxSupply",
    chainId: mainnet.id,
  });

  const { data: costData } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "cost",
    chainId: mainnet.id,
  });

  const { data: walletBalance } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: mainnet.id,
    query: {
      enabled: !!address,
    },
  });

  const { data: isPaused } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: "paused",
    chainId: mainnet.id,
  });

  const maxMintPerTx = Number(maxMintAmountPerTxData ?? DEFAULT_MAX_MINT_PER_TX) || DEFAULT_MAX_MINT_PER_TX;
  const priceWei = (costData ?? BigInt(0)) as bigint;
  const totalWei = priceWei * BigInt(_mintAmount);

  const { data: sim, error: simError, isPending: simPending } = useSimulateContract({
    address: CONTRACT_ADDRESS,
    abi: FCABI,
    functionName: 'mint',
    args: [BigInt(_mintAmount)],
    chainId: mainnet.id,
    ...(totalWei > BigInt(0) ? { value: totalWei } : {}),
  });

  const {
    writeContract,
    data: txHash,
    isPending: isMintLoading,
    error: mintError,
  } = useWriteContract();

  const {
    data: txData,
    error: txError,
    isLoading: isTxLoading,
  } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const [mintSuccess, setMintSuccess] = useState(false);

  const qty: number = Number(_mintAmount ?? 0);
  const connected: boolean = Boolean(isConnected);
  const chainIdNum: number | undefined =
    typeof chainIdRaw === "number" ? chainIdRaw : undefined;

  const isWrongNetwork: boolean =
    connected && (chainIdNum === undefined ? true : chainIdNum !== mainnet.id);

  const pending: boolean = Boolean(isMintLoading || isTxLoading);
  const walletAtLimit = walletBalance !== undefined && Number(walletBalance) >= WALLET_MINT_LIMIT;
  const priceReady = typeof costData === "bigint";
  const supplyReady = typeof totalSupplyData === "bigint";

  const mintDisabled: boolean =
    qty <= 0 ||
    !connected ||
    isWrongNetwork ||
    pending ||
    Boolean(isPaused) ||
    walletAtLimit ||
    simPending ||
    !sim?.request;

  useEffect(() => {
    if (txData && !isTxLoading) {
      setMintSuccess(true);
      setSnackbarError(null);
    }
  }, [txData, isTxLoading]);

  useEffect(() => {
    if (isMintLoading) {
      setMintSuccess(false);
    }
  }, [isMintLoading]);

  useEffect(() => {
    if (_mintAmount > maxMintPerTx) {
      setMintAmount(maxMintPerTx);
    }
  }, [_mintAmount, maxMintPerTx]);

  const calculateCostInEth = (amount: number) => {
    if (!priceReady) return null;
    const total = priceWei * BigInt(amount);
    return `${formatEther(total)} ETH`;
  };

  const incrementMintAmount = () => {
    if (_mintAmount < maxMintPerTx) {
      setMintAmount(_mintAmount + 1);
    }
  };

  const decrementMintAmount = () => {
    if (_mintAmount > 1) {
      setMintAmount(_mintAmount - 1);
    }
  };

  const mintNFT = async () => {
    try {
      setSnackbarError(null);

      if (!isConnected) {
        openConnectModal?.();
        return;
      }

      if (isWrongNetwork) {
        switchChain?.({ chainId: mainnet.id });
        return;
      }

      if (isPaused === true) {
        setSnackbarError("Minting is currently paused");
        return;
      }

      if (!writeContract) {
        setSnackbarError("Mint function not available. Please try again.");
        return;
      }

      if (walletAtLimit) {
        setSnackbarError("You have reached the maximum limit of 10 NFTs per wallet");
        return;
      }

      if (!sim?.request) {
        setSnackbarError(`Mint simulation failed: ${simError ? String(simError.message ?? simError) : 'No request'}`);
        return;
      }

      await writeContract(sim.request);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
      setSnackbarError(`Minting failed: ${errorMessage}`);
    }
  };

  const handlePrimaryClick = () => {
    if (!connected) {
      openConnectModal?.();
      return;
    }
    if (isWrongNetwork) {
      switchChain?.({ chainId: mainnet.id });
      return;
    }
    void mintNFT();
  };

  const primaryLabel = !connected
    ? "Connect Wallet"
    : isWrongNetwork
      ? "Switch to Ethereum"
      : isPaused
        ? "Minting Paused"
        : walletAtLimit
          ? "Limit Reached"
          : isMintLoading
            ? "Minting..."
            : "Mint NFT";

  const primaryDisabled =
    connected && !isWrongNetwork ? mintDisabled : pending;

  const costLabel = calculateCostInEth(_mintAmount);

  return (
    <StyledCard className="mint-card">
      <CardContent className="mint-card-content">
        <Box className="mint-logo-wrap">
          <Image src="/logo.svg" alt="Fright Club" width={168} height={68} priority />
        </Box>

        <Box className="mint-preview-wrap">
          <video className="mint-preview" autoPlay loop muted playsInline>
            <source src="/PreReveal.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </Box>

        {isWrongNetwork && (
          <Typography className="mint-network-warning" variant="body2" align="center">
            Please switch to Ethereum mainnet to mint.
          </Typography>
        )}

        {(priceReady || supplyReady) && (
          <Box className="mint-meta">
            {priceReady && (
              <Typography variant="body2" align="center">
                {formatEther(priceWei)} ETH each
              </Typography>
            )}
            {supplyReady && (
              <Typography variant="body2" align="center">
                {Number(totalSupplyData).toLocaleString()}
                {typeof maxSupplyData === "bigint"
                  ? ` / ${Number(maxSupplyData).toLocaleString()}`
                  : ""}{" "}
                minted
              </Typography>
            )}
            {walletBalance !== undefined && (
              <Typography variant="body2" align="center">
                You own {Number(walletBalance)} / {WALLET_MINT_LIMIT}
              </Typography>
            )}
          </Box>
        )}

        <Box className="mint-qty-row">
          <Button
            variant="contained"
            onClick={decrementMintAmount}
            disabled={_mintAmount <= 1}
            sx={qtyButtonSx}
            aria-label="Decrease mint quantity"
          >
            -
          </Button>
          <Typography className="mint-qty-value" variant="h6" component="div" align="center">
            {_mintAmount}
          </Typography>
          <Button
            variant="contained"
            onClick={incrementMintAmount}
            disabled={_mintAmount >= maxMintPerTx}
            sx={qtyButtonSx}
            aria-label="Increase mint quantity"
          >
            +
          </Button>
        </Box>

        {costLabel && (
          <Typography className="mint-total" variant="body2" align="center">
            Total {costLabel}
          </Typography>
        )}

        <Button
          className="mint-primary-btn"
          variant="contained"
          onClick={handlePrimaryClick}
          disabled={primaryDisabled}
          fullWidth
          sx={{
            mt: 1,
            py: 1.1,
            backgroundColor: "#B31414",
            color: "#fff",
            fontWeight: 700,
            letterSpacing: "0.04em",
            "&:hover": {
              backgroundColor: "#9F1111",
            },
            "&:active": {
              backgroundColor: "black",
            },
            "&.Mui-disabled": {
              backgroundColor: "rgba(179, 20, 20, 0.4)",
              color: "rgba(255,255,255,0.7)",
            },
          }}
        >
          {primaryLabel}
        </Button>

        {mintError && connected && !isWrongNetwork && (
          <Typography className="mint-inline-error" color="error" align="center">
            Mint failed. Please try again.
          </Typography>
        )}

        {isMintLoading && (
          <Box sx={{ mt: 1.25 }}>
            <Typography variant="body2" align="center" sx={{ mb: 0.75, color: "#f4f7fb" }}>
              Minting in progress...
            </Typography>
            <LinearProgress />
          </Box>
        )}

        {isTxLoading && (
          <Box sx={{ mt: 1.25 }}>
            <Typography variant="body2" align="center" sx={{ mb: 0.75, color: "#f4f7fb" }}>
              Confirming transaction...
            </Typography>
            <LinearProgress />
          </Box>
        )}

        {mintSuccess && (
          <Alert severity="success" sx={{ mt: 1.25, textAlign: "left" }}>
            Successfully minted {_mintAmount} NFT{_mintAmount > 1 ? "s" : ""}!
          </Alert>
        )}
      </CardContent>

      {snackbarError && (
        <Snackbar open={!!snackbarError} autoHideDuration={6000} onClose={() => setSnackbarError(null)}>
          <MuiAlert onClose={() => setSnackbarError(null)} severity="error">
            {snackbarError}
          </MuiAlert>
        </Snackbar>
      )}

      {txError && (
        <Snackbar open={!!txError} autoHideDuration={6000} onClose={() => undefined}>
          <MuiAlert onClose={() => undefined} severity="error">
            {txError.message}
          </MuiAlert>
        </Snackbar>
      )}
    </StyledCard>
  );
};

export default MintNFTComponent;
