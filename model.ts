export interface Lift {
  name: string;
  group: string;
  equipment: string;
  method: string;
  secondary: string;
  notes: string;
  fav?: boolean;
  custom?: boolean;
  hidden?: boolean;
}
export interface Series {
  kg: number;
  reps: number;
  done: boolean;
  warm: boolean;
  body: number;
}
export interface Entry {
  id: number;
  sets: Series[];
}
export interface Session {
  name: string;
  date: string;
  items: Entry[];
  notes: string;
  minutes: number;
  start?: number;
}
export interface Profile {
  week?: Record<number, Session>;
  name: string;
  lb: boolean;
  lifts: Lift[];
  logs: Session[];
  plans: Session[];
  draft?: Session;
}
export const methods = [
  "Weighted",
  "Bodyweight",
  "Assisted",
  "Per side",
  "Timed",
];
export const groups =
  "Chest Back Shoulders Biceps Triceps Quadriceps Hamstrings Glutes Calves Core Forearms Full-body".split(
    " ",
  );
export function day(n = 0, d = new Date()) {
  let a = new Date(d);
  a.setDate(a.getDate() + n);
  return [
    a.getFullYear(),
    String(a.getMonth() + 1).padStart(2, "0"),
    String(a.getDate()).padStart(2, "0"),
  ].join("-");
}
export const date = (s: string) => new Date(s + "T12:00:00");
export const label = (s: string) =>
  date(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const blank = (): Series => ({
  kg: 0,
  body: 0,
  reps: 0,
  done: false,
  warm: false,
});
export function load(s: Series, m: string) {
  return m == "Timed"
    ? 0
    : m == "Assisted"
      ? Math.max(0, s.body - s.kg)
      : s.kg + (m == "Bodyweight" ? s.body : 0);
}
export function stats(w: Session, p: Profile, id = -1) {
  let volume = 0,
    max = 0,
    reps = 0,
    sets = 0,
    seconds = 0;
  for (let e of w.items)
    if (id < 0 || id == e.id) {
      let m = p.lifts[e.id].method;
      for (let s of e.sets)
        if (s.done && !s.warm) {
          sets++;
          if (m == "Timed") {
            seconds += s.reps;
            continue;
          }
          let r = s.reps * (m == "Per side" ? 2 : 1),
            k = load(s, m);
          volume += k * r;
          max = Math.max(max, k);
          reps += r;
        }
    }
  return { volume, max, reps, sets, seconds };
}
export function fresh(demo = false): Profile {
  const lifts: Lift[] = [
    "Bench Press|0|Barbell|4",
    "Incline Press|0|Dumbbell|2",
    "Shoulder Press|2|Dumbbell|4",
    "Triceps Pushdown|4|Cable|",
    "Lat Pulldown|1|Cable|3",
    "Seated Row|1|Cable|3",
    "Biceps Curl|3|Dumbbell|10|3",
    "Back Squat|5|Barbell|7",
    "Romanian Deadlift|6|Barbell|7",
    "Leg Press|5|Machine|7",
    "Calf Raise|8|Machine|",
    "Plank|9|Mat|2|4",
    "Wrist Curl|10|Dumbbell|",
    "Deadlift|11|Barbell|6",
    "Hip Thrust|7|Barbell|6",
    "Pull-up|1|Bar|3|1",
    "Assisted Dip|4|Machine|0|2",
    "Push-up|0|None|4|1",
    "Lateral Raise|2|Dumbbell|",
    "Leg Curl|6|Machine|",
    "Cable Fly|0|Cable|2",
    "Hammer Curl|3|Dumbbell|10|3",
    "Leg Extension|5|Machine|",
    "Crunch|9|Mat||1",
  ].map((x) => {
    let [name, g, equipment, b, m] = x.split("|");
    return {
      name,
      group: groups[+g],
      equipment,
      secondary: b ? groups[+b] : "",
      method: methods[+m || 0],
      notes: "",
    };
  });
  let plans = [
    "Push",
    "Pull",
    "Legs",
    "Upper Body",
    "Lower Body",
    "Full Body",
  ].map((name, i) => ({
    name,
    date: "",
    minutes: 0,
    notes: "",
    items: [
      [0, 1, 2, 3],
      [4, 5, 6, 12],
      [7, 8, 9, 10],
      [0, 4, 2, 5],
      [7, 14, 19, 10],
      [13, 1, 5, 11],
    ][i].map((id) => ({ id, sets: [blank()] })),
  }));
  let logs = demo
    ? [
        1, 3, 5, 7, 10, 12, 14, 16, 19, 21, 24, 26, 28, 30, 33, 36, 39, 42, 45,
        48, 51, 54, 57, 60,
      ].map((n, i) => {
        let t = plans[[0, 1, 2, 3, 4, 5][i % 6]];
        return {
          ...t,
          name: t.name + (i % 6 < 3 ? " Day" : ""),
          date: day(-n),
          minutes: 42 + (i % 5) * 6,
          items: t.items.map(({ id }) => ({
            id,
            sets: Array.from({ length: i % 4 == 1 ? 3 : 4 }, (_, j) => ({
              ...blank(),
              done: true,
              kg:
                [
                  60, 22, 20, 25, 48, 50, 12, 65, 45, 80, 35, 0, 12, 75, 55, 0,
                  0, 0, 0, 28,
                ][id] + (id == 11 ? 0 : 2.5 * (j - Math.floor(i / 8))),
              reps: id == 11 ? 45 : 10 - j + (i % 3),
            })),
          })),
        };
      })
    : [];
  return {
    name: demo ? "Alex Morgan" : "Athlete",
    lb: false,
    lifts,
    plans,
    logs,
  };
}
