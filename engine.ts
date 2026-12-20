export type Batch = {
  name: string;
  kind: string;
  unit: string;
  q: number;
  start: number;
  end: number;
  storage: string;
  lat: number;
  lng: number;
};
export const sample = (): Batch => ({
  name: "Royal Wedding Hall",
  kind: "Cooked meals",
  unit: "servings",
  q: 300,
  start: Date.now() - 3600000,
  end: Date.now() + 5400000,
  storage: "Hot holding",
  lat: 20.932,
  lng: 77.757,
});
export function match(b: Batch, off: number[], delay: number, now: number) {
  const left = (b.end - now) / 60000;
  const names = [
    "Jeevan Foundation",
    "Aadhar Shelter",
    "Seva Kitchen",
    "Udaan Trust",
    "Sahyog Centre",
    "Disha Home",
    "Asha Network",
    "Nirmal House",
  ];
  const all = names.map((name, i) => {
    const lat = [20.945, 20.922, 20.916, 20.965, 20.94, 20.904, 20.957, 20.93][
        i
      ],
      lng = [77.743, 77.776, 77.748, 77.768, 77.789, 77.735, 77.724, 77.715][i];
    const d = 111 * Math.hypot(lat - b.lat, (lng - b.lng) * 0.934);
    const cap = (
      b.unit === "kg"
        ? [32, 25, 22, 30, 18, 15, 40, 25]
        : [120, 100, 80, 100, 60, 50, 150, 90]
    )[i];
    const eta = Math.ceil(10 + d * 5) + delay;
    const hour = (t: number) => new Date(t + 19800000).getUTCHours();
    const closed =
      i === 6 &&
      (hour(now) < 10 || hour(now + eta * 60000) >= 17 || hour(now) >= 17);
    const reason = off.includes(i)
      ? "Cancelled"
      : left <= 0
        ? "Expired"
        : closed
          ? "Outside 10–17 IST"
          : i === 7 && b.kind !== "Fresh produce"
            ? "Produce only"
            : eta >= left
              ? "Too late"
              : "";
    const score = Math.round(
      30 / (1 + d / 4) +
        35 * Math.min(1, cap / b.q) +
        35 * Math.max(0, 1 - eta / Math.max(1, left)),
    );
    return { i, name, lat, lng, d, cap, eta, reason, score };
  });
  const ranked = all
    .filter((a) => !a.reason)
    .sort((a, b) => b.score - a.score || a.d - b.d);
  let plan: { i: number; n: number }[] = [],
    total = 0,
    cost = Infinity;
  for (let mask = 1; mask < 256; mask++) {
    const group = ranked.filter((a) => mask & (1 << a.i));
    if (group.length > 3) continue;
    let sum = 0,
      travel = 0;
    const parts = group
      .map((a) => {
        const n = Math.min(a.cap, b.q - sum);
        sum += n;
        travel += a.d;
        return { i: a.i, n };
      })
      .filter((a) => a.n);
    if (sum > total || (sum === total && travel < cost)) {
      total = sum;
      plan = parts;
      cost = travel;
    }
  }
  return { all, ranked, plan, total, left };
}
