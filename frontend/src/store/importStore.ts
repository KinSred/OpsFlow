import { create } from "zustand"
import type { ParseResult } from "../domain/import/ImportEngine"

export type FieldMapping = {
  sourceColumn: string
  targetField: string | null
}

export interface ImportSessionState {
  file: File | null
  parseResult: ParseResult | null
  isProcessing: boolean
  progress: number
  error: string | null
  mappings: FieldMapping[]
}

const initialSessionState: ImportSessionState = {
  file: null,
  parseResult: null,
  isProcessing: false,
  progress: 0,
  error: null,
  mappings: []
}

interface ImportState {
  internal: ImportSessionState
  carrier: ImportSessionState

  // Actions
  setFile: (role: "internal" | "carrier", file: File | null) => void
  setParseResult: (role: "internal" | "carrier", result: ParseResult | null) => void
  setIsProcessing: (role: "internal" | "carrier", isProcessing: boolean) => void
  setProgress: (role: "internal" | "carrier", progress: number) => void
  setError: (role: "internal" | "carrier", error: string | null) => void
  updateMapping: (role: "internal" | "carrier", sourceColumn: string, targetField: string | null) => void
  autoMap: (role: "internal" | "carrier", inferences: ParseResult["schema"]["inferences"]) => void
  reset: (role: "internal" | "carrier") => void

  // Global result
  reconResults: any[]
  setReconResults: (results: any[]) => void

  // Resolution Map (Key: trackCode_issueType, Value: "accepted" | "disputed")
  resolutionMap: Record<string, "accepted" | "disputed">
  acceptIssue: (key: string) => void
  disputeIssue: (key: string) => void
}

export const useImportStore = create<ImportState>((set) => ({
  internal: { ...initialSessionState },
  carrier: { ...initialSessionState },
  reconResults: [],
  resolutionMap: {},

  setReconResults: (results) => set({ reconResults: results, resolutionMap: {} }),

  acceptIssue: (key) => set((state) => ({
    resolutionMap: { ...state.resolutionMap, [key]: "accepted" }
  })),

  disputeIssue: (key) => set((state) => ({
    resolutionMap: { ...state.resolutionMap, [key]: "disputed" }
  })),

  setFile: (role, file) => set((state) => ({
    [role]: { ...state[role], file, error: null, progress: 0 }
  })),

  setParseResult: (role, parseResult) => set((state) => ({
    [role]: { ...state[role], parseResult }
  })),

  setIsProcessing: (role, isProcessing) => set((state) => ({
    [role]: { ...state[role], isProcessing }
  })),

  setProgress: (role, progress) => set((state) => ({
    [role]: { ...state[role], progress }
  })),

  setError: (role, error) => set((state) => ({
    [role]: { ...state[role], error, isProcessing: false }
  })),

  updateMapping: (role, sourceColumn, targetField) => set((state) => {
    const session = state[role]
    const newMappings = [...session.mappings]
    const idx = newMappings.findIndex(m => m.sourceColumn === sourceColumn)
    
    if (idx >= 0) {
      newMappings[idx].targetField = targetField
    } else {
      newMappings.push({ sourceColumn, targetField })
    }
    
    return {
      [role]: { ...session, mappings: newMappings }
    }
  }),

  autoMap: (role, inferences) => set((state) => ({
    [role]: {
      ...state[role],
      mappings: inferences.map(inf => ({
        sourceColumn: inf.sourceColumn,
        targetField: inf.inferredField
      }))
    }
  })),

  reset: (role) => set({
    [role]: { ...initialSessionState }
  })
}))
