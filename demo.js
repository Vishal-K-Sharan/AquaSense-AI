export const scenes = {
  dry: [22, 34, 38, 8, 10],
  wet: [72, 26, 82, 78, 14],
  healthy: [54, 28, 57, 12, 7],
  cloudy: [22, 32, 46, 75, 8],
  fault: [null, 32, 46, 8, 8],
};
export function scenario(key, time) {
  const [soil, temp, humidity, pop, wind] = scenes[key];
  const history = [16, 15, 12, 14, 13, 8, 7, 9, 4, 6, 3, 2, 0].map((d, i) => ({
    soil: soil + d,
    temp: temp - d / 3,
    humidity: humidity + d,
    time: time - (12 - i) * 6500,
  }));
  return {
    field:
      soil === null
        ? { error: "missing" }
        : { time, soil, temp, humidity, history },
    weather: {
      time,
      temp: temp - 2,
      humidity: humidity + 5,
      city: "Kolar",
      condition: {
        dry: "Clear",
        wet: "Rain",
        healthy: "Clouds",
        cloudy: "Clouds",
        fault: "Clear",
      }[key],
      wind,
      slots: [pop, pop + 5, pop + 12, pop + 8].map((pop, i) => ({
        pop,
        time: time + (i + 1) * 10800000,
      })),
    },
  };
}

// Bounded, repeatable fluctuations for the classroom activity.
export function advance(snapshot, key, time) {
  const base = scenario(key, time);
  if (
    !base.field.history ||
    !snapshot.field.history ||
    time <= snapshot.field.history.at(-1).time
  )
    return base;
  const phase = (snapshot.phase || 0) + 1;
  const field = base.field;
  field.soil += Math.sin(phase) * 0.6;
  field.temp += Math.cos(phase) * 0.3;
  const { soil, temp, humidity } = field;
  field.history = [
    ...snapshot.field.history.slice(-17),
    { time, soil, temp, humidity },
  ];
  return { ...base, field, phase };
}
