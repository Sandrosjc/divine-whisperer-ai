import { createContext, useContext, useState, type ReactNode } from "react";

export type MedicineProfile = "plantao" | "estudante" | "residencia";

type MedicineProfileContextValue = {
  profile: MedicineProfile;
  setProfile: (profile: MedicineProfile) => void;
};

const defaultMedicineProfileControls: MedicineProfileContextValue = {
  profile: "plantao",
  setProfile: () => {},
};

export const MedicineProfileContext = createContext<MedicineProfileContextValue>(
  defaultMedicineProfileControls,
);

type MedicineProfileProviderProps = {
  children: ReactNode;
};

export function MedicineProfileProvider({ children }: MedicineProfileProviderProps) {
  const [profile, setProfile] = useState<MedicineProfile>("plantao");

  return (
    <MedicineProfileContext.Provider value={{ profile, setProfile }}>
      {children}
    </MedicineProfileContext.Provider>
  );
}

export function useMedicineProfileControls() {
  return useContext(MedicineProfileContext);
}
