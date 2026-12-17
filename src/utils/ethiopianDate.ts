export function gregorianToEthiopian(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return '';
  const [y, m, d] = parts;

  let ethYear = y - 8;
  const isCurrGregLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const isNextGregLeap = ((y + 1) % 4 === 0 && (y + 1) % 100 !== 0) || (y + 1) % 400 === 0;
  const mesk1Day = 254 + (isCurrGregLeap || isNextGregLeap ? 1 : 0);
  const isLeapYear = isCurrGregLeap;
  const ethMonthNames = [
    'Meskerem',
    'Tikimt',
    'Hidar',
    'Tahsas',
    'Tir',
    'Yakatit',
    'Magabit',
    'Miyazya',
    'Ginbot',
    'Sene',
    'Hamle',
    'Nehase',
    'Pagume',
  ];

  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const jan1 = new Date(Date.UTC(y, 0, 1));
  const dayOfYear = Math.floor((dateObj.getTime() - jan1.getTime()) / (24 * 60 * 60 * 1000)) + 1;

  let ethMonth = 0;
  let ethDay = 0;

  if (dayOfYear >= mesk1Day) {
    ethYear = y - 7;
    const diff = dayOfYear - mesk1Day;
    ethMonth = Math.floor(diff / 30) + 1;
    ethDay = (diff % 30) + 1;
  } else {
    ethYear = y - 8;
    const diff = dayOfYear + (isLeapYear ? 111 : 110);
    ethMonth = Math.floor(diff / 30) + 1;
    ethDay = (diff % 30) + 1;
  }
  if (ethMonth > 13) ethMonth = 13;
  return `${ethMonthNames[ethMonth - 1] || 'Meskerem'} ${ethDay}, ${ethYear} E.C.`;
}
