export function getBrazilNow(): Date {
  const nowStr = new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' });
  return new Date(nowStr);
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekStartDate(refDate = getBrazilNow()): string {
  const d = new Date(refDate);
  const day = d.getDay(); // 0 = domingo, 1 = segunda...
  d.setDate(d.getDate() - day);
  return formatDateISO(d);
}

export function getTodayISO(): string {
  return formatDateISO(getBrazilNow());
}

export function isAfter20hBrazil(): boolean {
  return getBrazilNow().getHours() >= 20;
}

export function isSundayAfter07hBrazil(): boolean {
  const now = getBrazilNow();
  return now.getDay() === 0 && now.getHours() >= 7;
}
