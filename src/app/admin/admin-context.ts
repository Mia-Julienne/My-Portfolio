"use client";

import { createContext, useContext } from "react";

export const AdminCsrfContext = createContext("");

export function useAdminCsrfToken() {
  return useContext(AdminCsrfContext);
}
