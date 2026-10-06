import clsx, { type ClassValue } from "clsx";

/** Junta classes condicionalmente. */
export const cn = (...inputs: ClassValue[]): string => clsx(inputs);
