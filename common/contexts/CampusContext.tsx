import { Campuses } from '@/constants/campus';
import { getData, storeData } from '@/utils/storage';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useState } from 'react';

export interface CampusContextProviderProps {
  campus: Campuses | null;
  isLoaded: boolean;
  changeCampus: (newCampus: Campuses) => Promise<void>;
}

const CampusContext = createContext<CampusContextProviderProps | null>(null);

const isCampus = (value: unknown): value is Campuses => {
  return Object.values(Campuses).includes(value as Campuses);
};

const CampusContextProvider = ({ children }: PropsWithChildren) => {
  const [campus, setCampus] = useState<Campuses | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;

    const fetchCampus = async () => {
      try {
        const storedCampus = await getData('campus');
        if (!cancelled && isCampus(storedCampus)) {
          setCampus(storedCampus);
        }
      } finally {
        if (!cancelled) {
          setIsLoaded(true);
        }
      }
    };

    fetchCampus();

    return () => {
      cancelled = true;
    };
  }, []);

  const changeCampus = useCallback(async (newCampus: Campuses) => {
    if (campus !== newCampus) {
      await storeData('campus', newCampus);
      setCampus(newCampus);
    }
  }, [campus]);

  const contextValue = { campus, isLoaded, changeCampus };

  return (
    <CampusContext.Provider value={contextValue}>
      {children}
    </CampusContext.Provider>
  );
};

export const useCampus = () => {
  const campusContext = useContext(CampusContext);
  if (!campusContext) {
    throw new Error('no campus context');
  }
  return campusContext;
};

export default CampusContextProvider;
