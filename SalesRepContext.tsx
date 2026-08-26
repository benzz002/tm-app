import { createContext, useContext, ReactNode } from "react";
import { trpc } from "@/lib/trpc";

type SalesRep = {
  id: number;
  username: string;
  fullName: string;
  employeeId: string;
  role: "admin" | "sales_rep";
  phone?: string;
};

type SalesRepContextType = {
  salesRep: SalesRep | null;
  isLoading: boolean;
  isAdmin: boolean;
  refetch: () => void;
};

const SalesRepContext = createContext<SalesRepContextType | undefined>(undefined);

export function SalesRepProvider({ children }: { children: ReactNode }) {
  const { data: salesRep, isLoading, refetch } = trpc.salesRep.me.useQuery();

  const isAdmin = salesRep?.role === "admin";

  return (
    <SalesRepContext.Provider value={{ salesRep: salesRep || null, isLoading, isAdmin, refetch }}>
      {children}
    </SalesRepContext.Provider>
  );
}

export function useSalesRep() {
  const context = useContext(SalesRepContext);
  if (context === undefined) {
    throw new Error("useSalesRep must be used within a SalesRepProvider");
  }
  return context;
}
