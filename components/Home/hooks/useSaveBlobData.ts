// Public clients must not write wallet or IP records.

type UserData = {
  userID: string;
  address: string;
  ipAddress: string;
};

export const useSaveBlobData = () => {
  const saveBlobData = async (_blobData: UserData): Promise<void> => {
    return;
  };

  return { saveBlobData };
};
