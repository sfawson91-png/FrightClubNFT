// Public clients must not write wallet or IP records.

type UserData = {
    userID: string;
    address: string;
    ipAddress: string;
};


export const useSaveUserData = () => {
    const saveUserDataToDB = async (_userData: UserData): Promise<void> => {
      return;
    };

    return { saveUserDataToDB };
  };
