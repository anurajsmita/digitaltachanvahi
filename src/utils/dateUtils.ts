export const MARATHI_DAYS: { [key: number]: string } = {
  0: 'रविवार',
  1: 'सोमवार',
  2: 'मंगळवार',
  3: 'बुधवार',
  4: 'गुरुवार',
  5: 'शुक्रवार',
  6: 'शनिवार'
};

export const MARATHI_MONTHS: { [key: number]: string } = {
  0: 'जानेवारी',
  1: 'फेब्रुवारी',
  2: 'मार्च',
  3: 'एप्रिल',
  4: 'मे',
  5: 'जून',
  6: 'जुलै',
  7: 'ऑगस्ट',
  8: 'सप्टेंबर',
  9: 'ऑक्टोबर',
  10: 'नोव्हेंबर',
  11: 'डिसेंबर'
};

export function getMarathiDayOfWeek(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString + 'T00:00:00');
  const dayIndex = date.getDay();
  return MARATHI_DAYS[dayIndex] || '';
}

export function formatMarathiDate(dateString: string): string {
  if (!dateString) return '';
  try {
    const parts = dateString.split('T')[0].split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parts[2];
      return `${day} ${MARATHI_MONTHS[monthIndex] || parts[1]} ${year}`;
    }
  } catch {
    // fallback
  }
  return dateString;
}

export function formatDateTimeMarathi(isoString: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'दु.' : 'स.';
    hours = hours % 12 || 12;
    return `${day}/${month}/${year} ${ampm} ${hours}:${minutes}`;
  } catch {
    return isoString;
  }
}

export function toMarathiDigits(num: number | string): string {
  const devanagariDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  return String(num).replace(/[0-9]/g, w => devanagariDigits[+w]);
}
