export const formatAvgDeliveryTime = (avgDeliveryTime) => {
  const parsedDays = Number(avgDeliveryTime);
  const safeDays = Number.isFinite(parsedDays) ? parsedDays : 0;
  const nonNegativeDays = Math.max(safeDays, 0);
  const showHours = safeDays < 0;

  return {
    displayValue: showHours
      ? Math.abs(safeDays * 24).toFixed(1)
      : nonNegativeDays.toFixed(1),
    displayUnit: showHours ? 'часов' : 'дней',
    daysForProgress: nonNegativeDays
  };
};
