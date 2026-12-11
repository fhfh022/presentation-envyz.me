export const FormatDate = (dateStr) => {
  const date = new Date(dateStr);
  const day = date.getDate();
  const monthName = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const month = monthName[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
};
