import { createContext, useContext, useState, type ReactNode } from 'react';
import type { InfoDetailCardGroup, InfoDetailItem } from '@/api/types';

export interface InfoDrawerPayload {
  title: string;
  subtitle?: string;
  items: InfoDetailItem[];
  cardGroups?: InfoDetailCardGroup[];
}

interface InfoDrawerContextValue {
  openDrawer: (payload: InfoDrawerPayload) => void;
  closeDrawer: () => void;
  payload: InfoDrawerPayload | null;
  open: boolean;
}

const InfoDrawerContext = createContext<InfoDrawerContextValue | null>(null);

export function InfoDrawerProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<InfoDrawerPayload | null>(null);
  const [open, setOpen] = useState(false);

  const openDrawer = (next: InfoDrawerPayload) => {
    setPayload(next);
    setOpen(true);
  };

  const closeDrawer = () => {
    setOpen(false);
  };

  return (
    <InfoDrawerContext.Provider value={{ openDrawer, closeDrawer, payload, open }}>
      {children}
    </InfoDrawerContext.Provider>
  );
}

export function useInfoDrawer(): InfoDrawerContextValue {
  const ctx = useContext(InfoDrawerContext);
  if (!ctx) throw new Error('useInfoDrawer must be used within InfoDrawerProvider');
  return ctx;
}
