const idFormatter = new Intl.NumberFormat('id-ID');
const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

function partsOf(value: string | Date): Date {
  return typeof value === 'string' ? new Date(value) : value;
}

export function countWeekdays(startDateIso: string, endDateIso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDateIso) || !/^\d{4}-\d{2}-\d{2}$/.test(endDateIso)) {
    return 0;
  }
  const start = new Date(`${startDateIso}T00:00:00`);
  const end = new Date(`${endDateIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end.getTime() < start.getTime()) {
    return 0;
  }
  let days = 0;
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime()) {
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      days += 1;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function formatCurrencyIDR(amount: number): string {
  return `Rp ${idFormatter.format(amount)}`;
}

export function formatDate(value: string | Date): string {
  return dateFormatter.format(partsOf(value));
}

export function formatDateRange(start: string | Date, end: string | Date): string {
  const startDate = partsOf(start);
  const endDate = partsOf(end);

  if (startDate.getTime() === endDate.getTime()) {
    return formatDate(startDate);
  }

  const startParts = formatDate(startDate).split(' ');
  const endParts = formatDate(endDate).split(' ');
  const day = startParts[0];
  const startMonthYear = startParts.slice(1).join(' ');

  if (startParts[1] === endParts[1] && startParts[2] === endParts[2]) {
    return `${day}–${endParts[0]} ${startMonthYear}`;
  }

  if (startParts[2] === endParts[2]) {
    return `${day} ${startParts[1]} – ${endParts[0]} ${endParts[1]} ${endParts[2]}`;
  }

  return `${day} ${startMonthYear} – ${endParts[0]} ${endParts[1]} ${endParts[2]}`;
}

export function formatRelativeDays(daysAgo: number): string {
  if (daysAgo <= 0) {
    return 'today';
  }
  if (daysAgo === 1) {
    return 'yesterday';
  }
  return `${daysAgo} days ago`;
}

export function formatFullName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`.trim();
}
