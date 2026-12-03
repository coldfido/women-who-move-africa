import type { ReactNode } from "react";
import { Geist } from "next/font/google";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});


/** Root layout passthrough — locale layout owns html/body. */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
