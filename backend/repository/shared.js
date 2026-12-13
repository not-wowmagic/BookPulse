// Shared Supabase query shaping for both repositories (063): error
// unwrapping and upsert+select. Default fallback preserves the trending
// repo's "Unknown Supabase error"; the metadata repo historically
// interpolated error.message directly, so its callers pass null.
const UNKNOWN_ERROR = "Unknown Supabase error";

export function requireData(operation, response, fallbackMessage = UNKNOWN_ERROR) {
  if (response.error) {
    const message = fallbackMessage
      ? response.error.message || fallbackMessage
      : response.error.message;
    throw new Error(`${operation} failed: ${message}`);
  }
  return response.data;
}

export async function upsertAndSelect(
  supabase,
  { operation, table, row, onConflict, columns, single = false, fallbackMessage = UNKNOWN_ERROR }
) {
  let query = supabase
    .from(table)
    .upsert(row, { onConflict, ignoreDuplicates: false })
    .select(columns);

  if (single) {
    query = query.single();
  }

  const response = await query;
  return requireData(operation, response, fallbackMessage);
}
