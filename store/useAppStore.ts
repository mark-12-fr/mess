"use client";

import { create } from "zustand";

export type ToastKind = "success" | "error" | "info";

export type ToastItem = {
  id: string;
  kind: ToastKind;
  title: string;
  description?: string;
};

type AppState = {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, "id">) => string;
  dismissToast: (id: string) => void;
};

let counter = 0;

export const useAppStore = create<AppState>((set) => ({
  toasts: [],
  pushToast: (toast) => {
    counter += 1;
    const id = `toast-${Date.now()}-${counter}`;
    set((state) => ({ toasts: [...state.toasts.slice(-3), { ...toast, id }] }));
    return id;
  },
  dismissToast: (id) => {
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) }));
  },
}));

function emit(kind: ToastKind, title: string, description?: string) {
  return useAppStore.getState().pushToast({ kind, title, description });
}

export const toast = {
  success: (title: string, description?: string) =>
    emit("success", title, description),
  error: (title: string, description?: string) =>
    emit("error", title, description),
  info: (title: string, description?: string) => emit("info", title, description),
};
