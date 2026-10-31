// No "server-only" here: this is a pure string-utility module used by both
// server notification dispatch (lib/notifications/queue) and the client-side
// TemplateManager preview UI. The functions have zero server-only dependencies.
// ============================================================
// Template Engine — Simple {{variable}} replacement
// ============================================================

export interface TemplateVariables {
  [key: string]: string;
}

/**
 * Standard variables available across all templates:
 * venue_name, venue_phone, venue_address, guest_first_name, guest_last_name,
 * booking_reference, arrival_at, reservation_time, guest_count,
 * arrival_instructions, management_url, calendar_url, deposit_amount, notes
 */
export const STANDARD_VARIABLES = [
  "venue_name",
  "venue_phone",
  "venue_address",
  "guest_first_name",
  "guest_last_name",
  "booking_reference",
  "arrival_at",
  "reservation_time",
  "guest_count",
  "arrival_instructions",
  "management_url",
  "calendar_url",
  "deposit_amount",
  "notes",
] as const;

export type StandardVariable = (typeof STANDARD_VARIABLES)[number];

/**
 * Renders a template string by replacing {{variable}} placeholders.
 * Logs a warning for any unresolved variables but does NOT throw.
 *
 * @param template - The template string with {{variable}} placeholders
 * @param variables - Key-value pairs for replacement
 * @returns The rendered string with all known variables replaced
 */
export function renderTemplate(
  template: string,
  variables: Record<string, string>
): string {
  let result = template;
  const unresolved: string[] = [];

  // Match all {{variable}} placeholders
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    const [placeholder, varName] = match;
    if (varName in variables) {
      result = result.replace(placeholder, variables[varName]);
    } else {
      unresolved.push(varName);
    }
  }

  if (unresolved.length > 0) {
    console.warn(
      `[TemplateEngine] Unresolved variables in template: ${unresolved.join(", ")}`
    );
  }

  return result;
}

/**
 * Validates a template string by checking all {{variable}} references
 * are in the standard variables list.
 *
 * @returns Array of unknown variable names (empty if all valid)
 */
export function validateTemplateVariables(template: string): string[] {
  const known = new Set(STANDARD_VARIABLES);
  const unknown: string[] = [];
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    const varName = match[1];
    if (!known.has(varName as StandardVariable)) {
      unknown.push(varName);
    }
  }

  return unknown;
}

/**
 * Extracts all variable names used in a template.
 */
export function extractVariables(template: string): string[] {
  const vars = new Set<string>();
  const regex = /\{\{(\w+)\}\}/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(template)) !== null) {
    vars.add(match[1]);
  }

  return Array.from(vars);
}