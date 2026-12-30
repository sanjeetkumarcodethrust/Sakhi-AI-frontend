export function localDate(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
}

export function ageOn(birth: string, today = localDate()) {
  if (!birth || localDate(new Date(birth + "T00:00:00")) !== birth) return null;
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(today.slice(5) < birth.slice(5));
}
