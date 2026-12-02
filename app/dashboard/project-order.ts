type ProjectPriority = { is_favorite?: boolean; verified?: boolean | null };

/** Favourites first, then verified sites; preserve existing order within each group. */
export function compareProjectPriority(a: ProjectPriority, b: ProjectPriority): number {
  return Number(Boolean(b.is_favorite)) - Number(Boolean(a.is_favorite))
    || Number(b.verified === true) - Number(a.verified === true);
}
