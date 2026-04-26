/**
 * Lightweight validation for normalized product rows (pipeline output).
 */
export function validate(rows) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(rows)) {
    return {
      valid: false,
      errors: [{ msg: "result must be an array" }],
      warnings: [],
      summary: { total: 0, error_count: 1, warning_count: 0 }
    };
  }

  rows.forEach((row, index) => {
    const label = row.nombre ?? row.name ?? `(index ${index})`;
    if (!row.normalized_name || String(row.normalized_name).trim() === "") {
      errors.push({ index, label, msg: "missing normalized_name" });
    }
    if (!(row.nombre || row.name)) {
      warnings.push({ index, msg: "missing nombre/name" });
    }
  });

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      total: rows.length,
      error_count: errors.length,
      warning_count: warnings.length
    }
  };
}
