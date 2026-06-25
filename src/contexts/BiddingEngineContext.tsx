import React, { createContext, useContext, useReducer, useCallback } from "react";
import type { Slot96, SlotEditEntry, AuditEntry, SlotDay } from "@/components/trader/types";
import { generateSlotsForDay, generateInitialAuditLog } from "@/lib/biddingEngineMockData";

export type BidUnit = "MW" | "kW";

interface BiddingState {
  slots: { yesterday: Slot96[]; today: Slot96[]; tomorrow: Slot96[] };
  draftMode: boolean;
  customerApproved: boolean;
  auditLog: AuditEntry[];
  unit: BidUnit;
}

type Action =
  | { type: "UPDATE_SLOT"; day: SlotDay; index: number; field: "proposed_bid_vol" | "proposed_bid_price"; value: number }
  | { type: "TOGGLE_DRAFT" }
  | { type: "CUSTOMER_APPROVE" }
  | { type: "REVERT_TO_AI"; day: SlotDay; index: number }
  | { type: "ADD_AUDIT"; entry: AuditEntry }
  | { type: "UPDATE_AI_PRICES"; prices: { index: number; price: number }[] }
  | { type: "SET_UNIT"; unit: BidUnit };

function updateDaySlots(
  state: BiddingState,
  day: SlotDay,
  updater: (slots: Slot96[]) => Slot96[]
): BiddingState {
  return {
    ...state,
    slots: { ...state.slots, [day]: updater(state.slots[day]) },
  };
}

function reducer(state: BiddingState, action: Action): BiddingState {
  switch (action.type) {
    case "UPDATE_SLOT": {
      if (state.customerApproved) return state;
      if (action.day === "yesterday") return state; // read-only
      return updateDaySlots(state, action.day, (slots) =>
        slots.map((s) => {
          if (s.index !== action.index) return s;
          const prevVal = action.field === "proposed_bid_vol" ? s.proposed_bid_vol : s.proposed_bid_price;
          const entry: SlotEditEntry = {
            timestamp: new Date(),
            field: action.field,
            prev: prevVal,
            next: action.value,
          };
          return {
            ...s,
            [action.field]: action.value,
            is_manual_override: true,
            slot_edit_history: [...(s.slot_edit_history ?? []), entry],
          };
        })
      );
    }
    case "TOGGLE_DRAFT":
      return { ...state, draftMode: !state.draftMode };
    case "CUSTOMER_APPROVE":
      return { ...state, customerApproved: true };
    case "REVERT_TO_AI": {
      if (action.day === "yesterday") return state;
      return updateDaySlots(state, action.day, (slots) =>
        slots.map((s) =>
          s.index === action.index
            ? {
                ...s,
                proposed_bid_vol: s.load_forecast_mw,
                proposed_bid_price: s.ai_price_forecast,
                is_manual_override: false,
                slot_edit_history: [],
              }
            : s
        )
      );
    }
    case "ADD_AUDIT":
      return { ...state, auditLog: [action.entry, ...state.auditLog] };
    case "UPDATE_AI_PRICES": {
      // QA Rule 1: never overwrite manual overrides (applies to today)
      return updateDaySlots(state, "today", (slots) =>
        slots.map((s) => {
          if (s.is_manual_override) return s;
          const update = action.prices.find((p) => p.index === s.index);
          return update
            ? { ...s, ai_price_forecast: update.price, proposed_bid_price: update.price }
            : s;
        })
      );
    }
    case "SET_UNIT":
      return { ...state, unit: action.unit };
    default:
      return state;
  }
}

const initialState: BiddingState = {
  slots: {
    yesterday: generateSlotsForDay("yesterday"),
    today: generateSlotsForDay("today"),
    tomorrow: generateSlotsForDay("tomorrow"),
  },
  draftMode: true,
  customerApproved: false,
  auditLog: generateInitialAuditLog(),
  unit: "MW",
};

// Flatten helper for legacy consumers (TraderCommandCenter etc.)
export function flattenSlots(state: BiddingState): Slot96[] {
  return [...state.slots.yesterday, ...state.slots.today, ...state.slots.tomorrow];
}

interface ContextValue {
  slots: BiddingState["slots"];
  allSlots: Slot96[]; // flattened for backward compat
  draftMode: boolean;
  customerApproved: boolean;
  auditLog: AuditEntry[];
  unit: BidUnit;
  dispatch: React.Dispatch<Action>;
  updateSlot: (day: SlotDay, index: number, field: "proposed_bid_vol" | "proposed_bid_price", value: number) => void;
  toggleDraft: () => void;
  approveCustomer: () => void;
  revertToAI: (day: SlotDay, index: number) => void;
  addAudit: (action: string, user: AuditEntry["user"], details?: string) => void;
  setUnit: (unit: BidUnit) => void;
}

const BiddingEngineContext = createContext<ContextValue | null>(null);

export function BiddingEngineProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const updateSlot = useCallback(
    (day: SlotDay, index: number, field: "proposed_bid_vol" | "proposed_bid_price", value: number) => {
      dispatch({ type: "UPDATE_SLOT", day, index, field, value });
      dispatch({
        type: "ADD_AUDIT",
        entry: {
          id: crypto.randomUUID(),
          timestamp: new Date(),
          action: `Slot ${index} ${field === "proposed_bid_vol" ? "volume" : "price"} → ${value}`,
          user: "Trader",
        },
      });
    },
    []
  );

  const toggleDraft = useCallback(() => {
    dispatch({ type: "TOGGLE_DRAFT" });
    dispatch({
      type: "ADD_AUDIT",
      entry: {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        action: state.draftMode ? "Switched to Live Execution" : "Switched to Draft Mode",
        user: "Trader",
      },
    });
  }, [state.draftMode]);

  const approveCustomer = useCallback(() => {
    dispatch({ type: "CUSTOMER_APPROVE" });
    dispatch({
      type: "ADD_AUDIT",
      entry: {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        action: "Customer authorized 96-slot bid execution",
        user: "Customer",
      },
    });
  }, []);

  const revertToAI = useCallback((day: SlotDay, index: number) => {
    dispatch({ type: "REVERT_TO_AI", day, index });
    dispatch({
      type: "ADD_AUDIT",
      entry: {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        action: `Slot ${index} reverted to Prolt recommendation`,
        user: "AI",
      },
    });
  }, []);

  const addAudit = useCallback(
    (action: string, user: AuditEntry["user"], details?: string) => {
      dispatch({
        type: "ADD_AUDIT",
        entry: { id: crypto.randomUUID(), timestamp: new Date(), action, user, details },
      });
    },
    []
  );

  const setUnit = useCallback((unit: BidUnit) => {
    dispatch({ type: "SET_UNIT", unit });
  }, []);

  const allSlots = flattenSlots(state);

  return (
    <BiddingEngineContext.Provider
      value={{
        ...state,
        allSlots,
        dispatch,
        updateSlot,
        toggleDraft,
        approveCustomer,
        revertToAI,
        addAudit,
        setUnit,
      }}
    >
      {children}
    </BiddingEngineContext.Provider>
  );
}

export function useBiddingEngine() {
  const ctx = useContext(BiddingEngineContext);
  if (!ctx) throw new Error("useBiddingEngine must be inside BiddingEngineProvider");
  return ctx;
}
