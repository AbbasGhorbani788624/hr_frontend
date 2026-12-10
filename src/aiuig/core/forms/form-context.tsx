"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { FormHostContext } from "./types";

const FormContext = createContext<FormHostContext>({});

export function FormContextProvider({
  value,
  children,
}: {
  value?: FormHostContext;
  children: ReactNode;
}) {
  return (
    <FormContext.Provider value={value ?? {}}>
      {children}
    </FormContext.Provider>
  );
}

export function useFormContext(): FormHostContext {
  return useContext(FormContext);
}
