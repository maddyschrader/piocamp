/**
 * Fictional DEMO camps are hidden when NEXT_PUBLIC_SHOW_DEMO=false (the production setting).
 * Every public catalog query must go through hideDemoCamps().
 */
export function showDemoCamps(env: string | undefined = process.env.NEXT_PUBLIC_SHOW_DEMO): boolean {
  return env?.trim().toLowerCase() !== "false";
}

type Filterable<Q> = { eq(column: string, value: boolean): Q };

/** Adds `is_demo = false` to a camp_orgs query unless demo camps are switched on. */
export function hideDemoCamps<Q extends Filterable<Q>>(query: Q, column = "is_demo", show = showDemoCamps()): Q {
  return show ? query : query.eq(column, false);
}
