import type { Metadata } from "next";
import { descriptions, pageMetadata } from "@/lib/seo";
export const metadata: Metadata = pageMetadata("nfl/", "NFL Standings, Playoff Picture & Stat Leaders | League Snapshot", descriptions.nfl);
export default function Layout({children}:{children:React.ReactNode}) { return children; }
