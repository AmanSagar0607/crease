"use client";

import useSWR from "swr";

export const WORLD_GEOJSON =
  "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@v5.1.2/geojson/ne_110m_admin_0_countries.geojson";

export interface WorldFeatureProperties {
  NAME_LONG: string;
  ISO_A3?: string;
}

export type WorldData = GeoJSON.FeatureCollection<
  GeoJSON.Geometry,
  WorldFeatureProperties
>;

async function fetchWorld(url: string): Promise<WorldData> {
  const response = await fetch(url, { cache: 'force-cache', signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error('World map unavailable.');
  return response.json();
}

export function useWorldData(url: string = WORLD_GEOJSON): WorldData | null {
  const { data } = useSWR<WorldData>(url, fetchWorld, { dedupingInterval: 86_400_000, revalidateOnFocus: false, revalidateIfStale: false });
  return data ?? null;
}
