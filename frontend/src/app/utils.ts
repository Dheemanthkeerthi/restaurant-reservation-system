import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

const pad = (n: number) => String(n).padStart(2, '0');

/** Today's date in the browser's local time as YYYY-MM-DD. */
export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Current local time as HH:mm. */
export function nowStr(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** First 5 characters of a time string: 19:00:00 -> 19:00. */
export function hhmm(t: string | undefined | null): string {
  return t ? t.substring(0, 5) : '';
}

/** Field-level validation text for a form control (empty string when there is nothing to show). */
export function fieldError(c: AbstractControl | null, label: string): string {
  if (!c || !(c.touched || c.dirty) || !c.errors) {
    return '';
  }
  const e = c.errors;
  if (e['required']) return `${label} is required`;
  if (e['maxlength']) return `${label} must be at most ${e['maxlength'].requiredLength} characters`;
  if (e['minlength']) return `${label} must be at least ${e['minlength'].requiredLength} characters`;
  if (e['min']) return `${label} must be at least ${e['min'].min}`;
  if (e['max']) return `${label} must be at most ${e['max'].max}`;
  if (e['email']) return 'Enter a valid email address';
  if (e['pattern']) return `${label} has an invalid format`;
  return `${label} is invalid`;
}

/** Group validator: end time must be after start time. */
export const timeOrderValidator: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
  const s = g.get('startTime')?.value;
  const e = g.get('endTime')?.value;
  return s && e && e <= s ? { timeOrder: true } : null;
};

/** Adds (or subtracts) days to a YYYY-MM-DD date string, using local time. */
export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
