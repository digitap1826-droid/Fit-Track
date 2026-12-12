import { Weekly, CreateLift, days } from "../components/Weekly";
import Google from "../components/Google";
import React, { useState as state, useEffect, useRef } from "react";
import Head from "next/head";
import { createClient } from "@supabase/supabase-js";
import {
  LayoutDashboard,
  Dumbbell,
  History,
  Layers,
  ChartNoAxesCombined,
  Settings,
  Plus,
  CalendarDays,
  ChevronRight,
  PanelLeft,
  Clock3,
  Trophy,
  Weight,
  Activity,
  Star,
  ArrowUp,
  ArrowDown,
  Trash2,
  Copy,
  Check,
  Timer,
  Download,
  X,
  ArrowRight,
  Flame,
  BarChart3,
} from "lucide-react";
import {
  Profile,
  Session,
  Entry,
  Lift,
  blank,
  methods,
  groups,
  stats,
  day,
  date,
  label,
  sum,
  fresh,
  load,
} from "../model";
import { Calendar, Chart } from "../charts";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;
const pages = [
  "Dashboard",
  "Workouts",
  "Exercises",
  "My plan",
  "Analytics",
  "Settings",
  "Log workout",
  "Exercise progress",
  "Edit template",
  "Exercise details",
];
const icons = [
  LayoutDashboard,
  History,
  Dumbbell,
  Layers,
  ChartNoAxesCombined,
  Settings,
];
const ranges = [
  "Last 7 days",
  "Last 30 days",
  "Last 90 days",
  "Last 6 months",
  "Last year",
  "All time",
  "Custom",
];
const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const copy = structuredClone;
function select(a: string[], v: string, f: (v: string) => void) {
  return (
    <select value={v} onChange={(e) => f(e.target.value)}>
      {a.map((x) => (
        <option key={x}>{x}</option>
      ))}
    </select>
  );
}
function TimerBox({ w }: { w: Session }) {
  let [now, tick] = state(Date.now()),
    [end, set] = state(0);
  useEffect(() => {
    let i = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(i);
  }, []);
  return (
    <div className="flex gap-3 items-center">
      <Clock3 />
      {Math.max(0, Math.floor((now - (w.start || now)) / 1000))}s
      <button onClick={() => set(end ? 0 : Date.now() + 90000)}>
        <Timer />
        {end
          ? end <= now
            ? "Rest complete"
            : Math.ceil((end - now) / 1000) + "s · Stop"
          : "Rest 90s"}
      </button>
    </div>
  );
}
export default function App() {
  let [p, P] = state<Profile | null>(null),
    [ready, R] = state(false),
    [mode, M] = state("Welcome"),
    [email, E] = state(""),
    [pass, B] = state(""),
    [msg, N] = state(""),
    [page, G] = state(0),
    [small, S] = state(false),
    [range, H] = state(ranges[1]),
    [from, F] = state(day(-29)),
    [to, T] = state(day()),
    [id, I] = state(0),
    [q, Q] = state(""),
    [group, U] = state("All groups"),
    [metric, K] = state("volume"),
    [when, W] = state(""),
    [filter, J] = state("All exercises"),
    [plan, A] = state<Session>(),
    [weekday, setDay] = state(-1),
    [templateId, setTemplate] = state(-1),
    [item, L] = state<Lift>(),
    [calendar, C] = state(false),
    [bucket, D] = state("Weekly");
  let user = useRef(""),
    version = useRef(0),
    queue = useRef(Promise.resolve()),
    fail = useRef(false);
  async function hydrate(uid: string, name?: string) {
    user.current = uid;
    let { data, error } = await db!.rpc("read_training");
    if (error) {
      user.current = "";
      N(error.message);
      R(true);
      return;
    }
    version.current = data?.version || 0;
    P(data?.profile || { ...fresh(), name: name || "Athlete" });
    R(true);
  }
  useEffect(() => {
    if (!db) {
      try {
        P(JSON.parse(localStorage.formData || "null") || fresh(true));
      } catch {
        N("Browser storage unavailable");
      }
      R(true);
      return;
    }
    let problem =
      new URLSearchParams(location.hash.slice(1)).get("error_description") ||
      new URLSearchParams(location.search).get("error_description");
    if (problem) {
      N("Sign-in was cancelled or failed. Please try again.");
      window.history.replaceState({}, "", "/");
    }
    let reset =
      location.hash.includes("type=recovery") ||
      location.search.includes("reset");
    if (reset) {
      M("New password");
      R(true);
    } else
      db.auth
        .getSession()
        .then(({ data }) =>
          data.session
            ? hydrate(
                data.session.user.id,
                data.session.user.user_metadata.full_name,
              )
            : R(true),
        )
        .catch(() => {
          N("Unable to load session. Try signing in again.");
          R(true);
        });
    const listener = db.auth.onAuthStateChange((event, session) => {
      if (
        user.current &&
        (event === "SIGNED_OUT" ||
          (session && user.current !== session.user.id))
      )
        location.replace("/");
    });
    return () => listener.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (msg) {
      let t = setTimeout(() => N(""), 5000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  async function auth() {
    if (!db) {
      P(fresh(true));
      return;
    }
    let credentials = { email, password: pass };
    let r =
      mode == "Register"
        ? await db.auth.signUp(credentials)
        : mode == "Reset password"
          ? await db.auth.resetPasswordForEmail(email, {
              redirectTo: location.origin + "/?reset",
            })
          : mode == "New password"
            ? await db.auth.updateUser({ password: pass })
            : await db.auth.signInWithPassword(credentials);
    if (r.error) return N(r.error.message);
    if (
      mode == "Reset password" ||
      (mode == "Register" && !("session" in r.data && r.data.session))
    ) {
      M("Sign in");
      N("Check your email for a link.");
      return;
    }
    location.assign("/");
  }
  const notice = msg && <aside role="status">{msg}</aside>;
  if (!ready)
    return <section className="animate-pulse">Loading workouts…</section>;
  if (!p)
    return (
      <main className="auth">
        <section>
          <h1>FORM</h1>
          <h2>{mode == "Welcome" ? "Your training log" : mode}</h2>
          {mode == "Welcome" ? (
            <p>
              Record sets, revisit workouts and explore your progress by
              exercise.
            </p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                auth();
              }}
            >
              {mode != "New password" && (
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => E(e.target.value)}
                />
              )}
              {mode != "Reset password" && (
                <input
                  required
                  minLength={8}
                  type="password"
                  placeholder="Password"
                  value={pass}
                  onChange={(e) => B(e.target.value)}
                />
              )}
              <button className="red">{mode}</button>
            </form>
          )}
          {mode != "New password" && <Google db={db} />}
          {["Sign in", "Register", "Reset password"]
            .filter((x) => x != mode)
            .map((x) => (
              <button key={x} onClick={() => M(x)}>
                {x}
              </button>
            ))}
          <button
            onClick={() => {
              try {
                P(JSON.parse(localStorage.formData || "null") || fresh(true));
              } catch {
                P(fresh(true));
              }
            }}
          >
            Explore demo
          </button>
          {notice}
        </section>
      </main>
    );
  let demo = !user.current;
  const profile = p;
  function save(t = "") {
    let a = copy(profile);
    P(a);
    if (t) N(t);
    if (demo) {
      try {
        localStorage.formData = JSON.stringify(a);
      } catch {
        N("Storage full. Export your data.");
      }
      return;
    }
    queue.current = queue.current
      .then(async () => {
        if (fail.current) return;
        if (
          (await db!.auth.getSession()).data.session?.user.id !== user.current
        )
          throw Error();
        let { error } = await db!.rpc("save_training", {
          doc: a,
          expected: version.current,
        });
        if (error) throw error;
        version.current++;
      })
      .catch(() => {
        fail.current = true;
        N("Cloud save failed. Export before refreshing.");
      });
  }
  function go(i: number) {
    G(i);
    Q("");
    U("All groups");
    W("");
    J("All exercises");
    C(false);
    window.scrollTo(0, 0);
  }
  let unit = p.lb ? "lb" : "kg",
    factor = p.lb ? 1 / 0.45359237 : 1,
    weight = (n: number) => fmt(n * factor) + " " + unit;
  let all = p.logs.slice().sort((a, b) => b.date.localeCompare(a.date));
  let start = [
    day(-6),
    day(-29),
    day(-89),
    day(0, new Date(new Date().setMonth(new Date().getMonth() - 6))),
    day(0, new Date(new Date().setFullYear(new Date().getFullYear() - 1))),
    "",
    from,
  ][ranges.indexOf(range)];
  let logs = all.filter(
    (w) => w.date >= start && w.date <= (range == "Custom" ? to : day()),
  );
  let stat = (w: Session, i = -1) => stats(w, profile, i);
  let prev = (i: number) =>
    all.find((w) => w.items.some((e) => e.id == i) && w !== p!.draft);
  function begin(w?: Session, edit = false) {
    if (p!.draft && !confirm("Replace your unfinished workout?")) return;
    p!.draft =
      w && edit
        ? { ...copy(w), start: Date.now(), ...{ source: p!.logs.indexOf(w) } }
        : {
            name: w?.name || "New workout",
            date: day(),
            notes: w?.notes || "",
            start: Date.now(),
            minutes: 0,
            items: copy(w?.items || []).map((e) => ({
              ...e,
              sets: e.sets.map((s) => ({ ...s, done: false })),
            })),
          };
    save();
    go(6);
  }
  const todayIndex = (new Date().getDay() + 6) % 7;
  const scheduled = p.week?.[todayIndex];
  function editDay(d: number) {
    setDay(d);
    A(
      copy(
        profile.week?.[d] || {
          name: days[d] + " workout",
          items: [],
          notes: "",
          minutes: 0,
          date: "",
        },
      ),
    );
    go(8);
  }
  let work = page == 8 ? plan : p.draft;
  function update() {
    if (page == 8) A(copy(plan!));
    else save();
  }
  function finish(template = false) {
    let w = copy(work!) as Session & { source?: number };
    if (!w.name.trim() || !w.items.length)
      return N("Name the session and add an exercise.");
    if (template || page == 8) {
      w.date = "";
      delete w.source;
      delete w.start;
      w.items.forEach((e) => e.sets.forEach((s) => (s.done = false)));
      if (page === 8 && weekday >= 0) {
        profile.week = { ...profile.week, [weekday]: w };
        save(days[weekday] + " saved");
        go(3);
        return;
      }
      let i = p!.plans.findIndex((t) => t.name == w.name);
      if (page === 8 && templateId >= 0) {
        if (i >= 0 && i !== templateId)
          return N("Choose another template name.");
        profile.plans[templateId] = w;
        save("Template updated");
        go(3);
        return;
      }
      if (i >= 0 && !confirm("Replace the existing template?")) return;
      if (i >= 0) p!.plans[i] = w;
      else p!.plans.push(w);
      save("Template saved");
      if (page == 8) go(3);
      return;
    }
    if (
      !w.date ||
      w.date > day() ||
      !w.items.some((e) => e.sets.some((s) => s.done))
    )
      return N("Choose a valid date and check completed sets.");
    w.items = w.items
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) }))
      .filter((e) => e.sets.length);
    if (
      w.items.some((e) =>
        e.sets.some(
          (s) =>
            s.reps <= 0 ||
            !Number.isInteger(s.reps) ||
            (p!.lifts[e.id].method == "Assisted" && s.body <= s.kg),
        ),
      )
    )
      return N(
        "Enter positive whole reps or seconds. Assistance must be below body load.",
      );
    w.minutes = w.minutes || Math.round((Date.now() - w.start!) / 60000);
    delete w.start;
    let index = w.source;
    delete w.source;
    if (index != null) p!.logs[index] = w;
    else p!.logs.unshift(w);
    delete p!.draft;
    save("Workout saved");
    H("All time");
    go(0);
  }
  function controls<T>(a: T[], i: number, fn = update, dup = false) {
    return (
      <div className="flex tools">
        {[-1, 1].map((n) => (
          <button
            key={n}
            aria-label={n < 0 ? "Move up" : "Move down"}
            disabled={!a[i + n]}
            onClick={() => {
              [a[i], a[i + n]] = [a[i + n], a[i]];
              fn();
            }}
          >
            {n < 0 ? <ArrowUp /> : <ArrowDown />}
          </button>
        ))}
        {dup && (
          <button
            aria-label="Duplicate"
            onClick={() => {
              a.splice(i, 0, copy(a[i]));
              fn();
            }}
          >
            <Copy />
          </button>
        )}
        <button
          aria-label="Remove"
          onClick={() => {
            a.splice(i, 1);
            fn();
          }}
        >
          <Trash2 />
        </button>
      </div>
    );
  }
  function progress(i: number) {
    I(i);
    K(profile.lifts[i].method == "Timed" ? "seconds" : "volume");
    go(7);
  }
  let history = all.filter((w) => w.items.some((e) => e.id == id));
  function rows(list: Session[]) {
    return list.length ? (
      list.map((w) => (
        <details key={profile.logs.indexOf(w)}>
          <summary>
            <span className="badge">
              <Dumbbell />
            </span>
            <strong>
              {w.name}
              <small>
                {label(w.date)}, {w.date.slice(0, 4)}
              </small>
            </strong>
            <span>{w.items.length} exercises</span>
            <span>
              <Clock3 />
              {w.minutes ? w.minutes + " min" : "—"}
            </span>
            <b>{weight(stat(w, page == 7 ? id : -1).volume)}</b>
            <ChevronRight />
          </summary>
          {w.items.map((e, i) => (
            <div key={i}>
              <button onClick={() => progress(e.id)}>
                {profile.lifts[e.id].name}
                <ArrowRight />
              </button>
              {e.sets.map((s, j) => (
                <small key={j}>
                  {describe(s, e.id)} {s.warm ? " · Warm-up" : ""}
                </small>
              ))}
            </div>
          ))}
          <p>{w.notes}</p>
          <button onClick={() => begin(w, true)}>Edit</button>
          <button onClick={() => begin(w)}>Duplicate</button>
          <button
            onClick={() => {
              if (confirm("Delete workout?")) {
                let index = profile.logs.indexOf(w),
                  draft = profile.draft as
                    (Session & { source?: number }) | undefined;
                if (draft?.source != null) {
                  if (draft.source == index) delete draft.source;
                  else if (draft.source > index) draft.source--;
                }
                profile.logs.splice(index, 1);
                save("Workout deleted");
              }
            }}
          >
            Delete
          </button>
        </details>
      ))
    ) : (
      <p>No workouts found.</p>
    );
  }
  function describe(s: ReturnType<typeof blank>, i: number) {
    let m = profile.lifts[i].method;
    return m == "Timed"
      ? s.reps + " sec"
      : weight(load(s, m)) +
          " × " +
          s.reps +
          (m == "Per side" ? " per side" : "");
  }
  function pick(d: string) {
    go(1);
    W(d);
  }
  let totals = logs.map((w) => stat(w)),
    volume = sum(totals.map((s) => s.volume));
  let cards = [
    [
      "Workouts",
      logs.length,
      Dumbbell,
      logs.map(
        (w) =>
          logs.filter(
            (t) => t.date <= w.date && t.date >= day(-6, date(w.date)),
          ).length,
      ),
    ],
    [
      "Training volume",
      fmt(Math.round(volume * factor)),
      Weight,
      totals.map((s) => s.volume),
    ],
    [
      "Working sets",
      sum(totals.map((s) => s.sets)),
      Layers,
      totals.map((s) => s.reps),
    ],
    [
      "Training time",
      fmt(sum(logs.map((w) => w.minutes))),
      Clock3,
      logs.map((w) => w.minutes),
    ],
  ] as const;
  let lift = p.lifts[id];
  let filtered = p.lifts
    .map((l, i) => ({ ...l, i }))
    .filter(
      (l) =>
        !l.hidden &&
        l.name.toLowerCase().includes(q.toLowerCase()) &&
        (group == "All groups" ||
          l.group == group ||
          (group == "Favourites" && l.fav) ||
          (group == "Recent" && prev(l.i))),
    );
  let search = (
    <div className="actions">
      <input
        type="search"
        placeholder="Search exercises"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {select(["All groups", "Favourites", "Recent", ...groups], group, U)}
    </div>
  );
  let chosen =
    page == 7 ? logs.filter((w) => w.items.some((e) => e.id == id)) : logs;
  let names = {
    volume: "Training volume",
    max: "Max load",
    reps: "Repetitions",
    sets: "Working sets",
    seconds: "Time",
  };
  let chart = chosen
    .slice()
    .reverse()
    .map((w) => ({
      x: label(w.date),
      y: +(
        stat(w, page == 7 ? id : -1)[
          (page == 7 ? metric : "volume") as keyof typeof names
        ] * (page != 7 || ["volume", "max"].includes(metric) ? factor : 1)
      ).toFixed(2),
    }));
  function csv() {
    let data = [
      [
        "Date",
        "Workout",
        "Minutes",
        "Exercise",
        "Group",
        "Method",
        "Set",
        "Input kg",
        "Body kg",
        "Reps or seconds",
        "Warmup",
        "Volume kg",
        "Notes",
      ],
    ];
    all.forEach((w) =>
      w.items.forEach((e) =>
        e.sets.forEach((s, i) => {
          let l = profile.lifts[e.id];
          data.push(
            [
              w.date,
              w.name,
              w.minutes,
              l.name,
              l.group,
              l.method,
              i + 1,
              s.kg,
              s.body,
              s.reps,
              s.warm,
              stat({ ...w, items: [{ ...e, sets: [s] }] }).volume,
              w.notes,
            ].map(String),
          );
        }),
      ),
    );
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          data
            .map((r) =>
              r
                .map(
                  (v) =>
                    '"' +
                    v.replace(/^[=+@-]/, "'$&").replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "form.csv";
    a.click();
  }
  let records = p.lifts
    .map((l, i) => ({
      l,
      i,
      best: Math.max(0, ...all.map((w) => stat(w, i).max)),
    }))
    .filter((r) => r.best)
    .sort((a, b) => b.best - a.best);
  let periods: Record<string, number> = {};
  for (let w of logs.slice().reverse()) {
    let k =
      bucket == "Weekly"
        ? day(-((date(w.date).getDay() + 6) % 7), date(w.date))
        : w.date.slice(0, 7);
    periods[k] = (periods[k] || 0) + stat(w).volume;
  }
  let counts = groups
    .map((g) => ({
      g,
      n: sum(
        logs.map(
          (w) =>
            stat({
              ...w,
              items: w.items.filter((e) => profile.lifts[e.id].group == g),
            }).sets,
        ),
      ),
    }))
    .filter((a) => a.n)
    .sort((a, b) => b.n - a.n);
  let addCustom = () => {
    I(profile.lifts.length);
    L({
      name: "",
      secondary: "",
      notes: "",
      group: "Chest",
      equipment: "",
      method: "Weighted",
      custom: true,
    });
    go(9);
  };
  return (
    <div className={small ? "compact" : ""}>
      <Head>
        <title>FORM — Training log</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <nav>
        <header>
          <div className="logo">
            <i />
            <i />
            <i />
          </div>
          <h1>FORM</h1>
        </header>
        <small>WORKSPACE</small>
        {icons.map((Icon, i) => (
          <button
            title={pages[i]}
            key={i}
            onClick={() => go(i)}
            className={
              page == i || (page == 7 && i == 2) || (page == 6 && i == 1)
                ? "active"
                : ""
            }
          >
            <Icon />
            <span>{pages[i]}</span>
          </button>
        ))}
        <footer>
          <button onClick={() => go(5)}>
            <b className="avatar">
              {p.name
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)}
            </b>
            <span>
              {p.name}
              <small>{demo ? "Demo profile" : "My profile"}</small>
            </span>
            <ChevronRight />
          </button>
        </footer>
      </nav>
      <main>
        {notice}
        <header>
          <button aria-label="Toggle sidebar" onClick={() => S(!small)}>
            <PanelLeft />
          </button>
          <div className="logo">
            <i />
            <i />
            <i />
          </div>
          <span>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          {demo && (
            <button className="demo" onClick={() => go(5)}>
              Demo mode
            </button>
          )}
          <button className="avatar" onClick={() => go(5)}>
            {p.name[0]}
          </button>
        </header>
        <article key={page}>
          {fail.current && (
            <p>Changes are local only. Export CSV before reloading.</p>
          )}
          <div className="row head">
            <div>
              <h2>
                {page == 7
                  ? lift.name
                  : page == 8 && weekday >= 0
                    ? days[weekday] + " plan"
                    : page == 3
                      ? "My workout plan"
                      : pages[page]}
              </h2>
              {page == 0 && (
                <p>
                  Welcome back, {p.name.split(" ")[0]}. Here’s your training
                  overview.
                </p>
              )}
            </div>
            <div className="actions">
              {[0, 4, 7].includes(page) && (
                <>
                  <label className="range">
                    <CalendarDays />
                    {select(ranges, range, H)}
                  </label>
                  {range == "Custom" && (
                    <>
                      <input
                        type="date"
                        value={from}
                        onChange={(e) => F(e.target.value)}
                      />
                      <input
                        type="date"
                        value={to}
                        onChange={(e) => T(e.target.value)}
                      />
                    </>
                  )}
                </>
              )}
              {page < 2 && (
                <button
                  className="red"
                  onClick={() => (p.draft ? go(6) : begin())}
                >
                  <Plus />
                  {p.draft ? "Resume workout" : "Start workout"}
                </button>
              )}
              {page == 2 && (
                <button className="red" onClick={addCustom}>
                  <Plus />
                  New exercise
                </button>
              )}
              {page == 3 && (
                <button
                  className="red"
                  onClick={() => {
                    setDay(-1);
                    setTemplate(-1);
                    A({ name: "", items: [], notes: "", minutes: 0, date: "" });
                    go(8);
                  }}
                >
                  <Plus />
                  New template
                </button>
              )}
              {[4, 5].includes(page) && (
                <button onClick={csv}>
                  <Download />
                  Export CSV
                </button>
              )}
            </div>
          </div>
          {page == 0 && (
            <>
              <section className="row daily">
                <div>
                  <h3>
                    {days[todayIndex]} · {scheduled?.name || "Weekly plan"}
                  </h3>
                  <small>
                    {scheduled
                      ? scheduled.items
                          .map((e) => profile.lifts[e.id].name)
                          .join(" · ")
                      : "Choose which workouts to do each day."}
                  </small>
                </div>
                <div className="actions">
                  <button onClick={() => go(3)}>Edit plan</button>
                  {scheduled && (
                    <button className="red" onClick={() => begin(scheduled)}>
                      Start planned workout
                    </button>
                  )}
                </div>
              </section>
              <div className="cards">
                {cards.map(([t, v, Icon, series], i) => {
                  let a = series.slice(0, 14).reverse(),
                    min = Math.min(...a),
                    max = Math.max(...a);
                  return (
                    <section key={t}>
                      <div className="kicker">
                        <Icon />
                        {t}
                      </div>
                      <div className="value">
                        {v} <small>{i == 1 ? unit : i == 3 ? "min" : ""}</small>
                      </div>
                      {a.length > 1 && (
                        <svg className="spark" viewBox="0 0 100 40">
                          <polyline
                            points={a
                              .map(
                                (n, j) =>
                                  (j * 98) / (a.length - 1) +
                                  "," +
                                  (36 - (32 * (n - min)) / (max - min || 1)),
                              )
                              .join(" ")}
                            stroke="#ff354b"
                            strokeWidth="2"
                            fill="none"
                          />
                        </svg>
                      )}
                    </section>
                  );
                })}
              </div>
              <div className="split">
                <Chart data={chart} title="Training volume" unit={unit} />
                <Calendar logs={all} pick={pick} />
              </div>
              <div className="split">
                <section>
                  <div className="row">
                    <h3>Recent workouts</h3>
                    <button className="link" onClick={() => go(1)}>
                      View all <ArrowRight />
                    </button>
                  </div>
                  {rows(all.slice(0, 4))}
                </section>
                <section>
                  <div className="row">
                    <h3>Personal records</h3>
                    <Trophy color="#f53047" />
                  </div>
                  {!records.length && <p>No weighted sets yet.</p>}
                  {records.slice(0, 5).map((r) => (
                    <button
                      className="line"
                      key={r.i}
                      onClick={() => progress(r.i)}
                    >
                      {r.l.name}
                      <b>{weight(r.best)}</b>
                    </button>
                  ))}
                </section>
              </div>
            </>
          )}
          {page == 1 && (
            <>
              <div className="actions">
                <input
                  placeholder="Search workouts"
                  value={q}
                  onChange={(e) => Q(e.target.value)}
                />
                {select(["All groups", ...groups], group, U)}
                {select(
                  ["All exercises", ...p.lifts.map((l) => l.name)],
                  filter,
                  J,
                )}
                <input
                  type="date"
                  value={when}
                  onChange={(e) => W(e.target.value)}
                />
                <button onClick={() => C(!calendar)}>
                  <CalendarDays />
                  {calendar ? "List" : "Calendar"}
                </button>
              </div>
              {calendar && <Calendar logs={all} pick={pick} />}
              <section>
                {rows(
                  all.filter(
                    (w) =>
                      w.name.toLowerCase().includes(q.toLowerCase()) &&
                      (!when || w.date == when) &&
                      w.items.some(
                        (e) =>
                          (group == "All groups" ||
                            profile.lifts[e.id].group == group) &&
                          (filter == "All exercises" ||
                            profile.lifts[e.id].name == filter),
                      ),
                  ),
                )}
              </section>
            </>
          )}
          {page == 2 && (
            <>
              {search}
              <section>
                {!filtered.length && "No matching exercises."}
                {filtered.map((l) => (
                  <div className="row borderline" key={l.i}>
                    <button onClick={() => progress(l.i)}>
                      <Dumbbell />
                      <strong>
                        {l.name}
                        <small>
                          {l.group} · {l.equipment} · {l.method}
                        </small>
                      </strong>
                    </button>
                    <button
                      aria-label="Favourite"
                      onClick={() => {
                        profile.lifts[l.i].fav = !l.fav;
                        save();
                      }}
                    >
                      <Star fill={l.fav ? "#f22c43" : "none"} />
                    </button>
                  </div>
                ))}
              </section>
            </>
          )}
          {page == 3 && (
            <>
              <Weekly
                profile={profile}
                start={begin}
                edit={editDay}
                clear={(d) => {
                  if (
                    confirm("Remove the recurring workout for " + days[d] + "?")
                  ) {
                    delete profile.week![d];
                    save("Rest day saved");
                  }
                }}
              />
              <h3>Workout templates</h3>
            </>
          )}
          {page == 3 && (
            <div className="grid md:grid-cols-2 gap-4">
              {p.plans.map((w, i) => (
                <section key={i}>
                  <h3>{w.name}</h3>
                  <p>
                    {w.items.map((e) => profile.lifts[e.id].name).join(" · ")}
                  </p>
                  <button className="red" onClick={() => begin(w)}>
                    Start workout
                  </button>
                  <button
                    onClick={() => {
                      setDay(-1);
                      setTemplate(i);
                      A(copy(w));
                      go(8);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    aria-label="Delete template"
                    onClick={() => {
                      if (confirm("Delete template?")) {
                        profile.plans.splice(i, 1);
                        save();
                      }
                    }}
                  >
                    <Trash2 />
                  </button>
                </section>
              ))}
            </div>
          )}
          {page == 4 && (
            <>
              <section>
                {logs.length} workouts · {counts.length} muscle groups ·{" "}
                {new Set(logs.flatMap((w) => w.items.map((e) => e.id))).size}{" "}
                exercises ·{" "}
                {fmt(
                  sum(logs.map((w) => w.minutes)) /
                    (logs.filter((w) => w.minutes).length || 1),
                )}{" "}
                min average
              </section>
              <Chart
                title="Training volume"
                data={Object.entries(periods).map(([x, y]) => ({
                  x,
                  y: +(y * factor).toFixed(2),
                }))}
                unit={unit}
                extra={select(["Weekly", "Monthly"], bucket, D)}
              />
              <section>
                <h3>Working sets by muscle group</h3>
                {counts.map(({ g, n }) => (
                  <p key={g}>
                    {g} · {n}
                    <progress
                      className="block w-full accent-red-500"
                      value={n}
                      max={sum(counts.map((c) => c.n))}
                    />
                  </p>
                ))}
              </section>
              <section>
                <h3>Exercise history & records</h3>
                {p.lifts.map(
                  (l, i) =>
                    prev(i) && (
                      <button
                        className="line"
                        key={i}
                        onClick={() => progress(i)}
                      >
                        {l.name}{" "}
                        <b>
                          {weight(records.find((r) => r.i == i)?.best || 0)}
                        </b>
                      </button>
                    ),
                )}
              </section>
            </>
          )}
          {page == 5 && (
            <section>
              <h3>{demo ? "Demo mode" : "Profile"}</h3>
              {demo && (
                <p>
                  Sample sessions and changes stay in this browser. Anyone using
                  this browser profile can see them.
                </p>
              )}
              <label>
                Display name{" "}
                <input
                  value={p.name}
                  onChange={(e) => {
                    profile.name = e.target.value;
                    save();
                  }}
                />
              </label>{" "}
              Units{" "}
              {select(["kg", "lb"], unit, (v) => {
                profile.lb = v == "lb";
                save();
              })}
              <p>
                Volume counts completed working sets. Per-side reps are doubled.
                Timed sets track seconds separately. Bodyweight uses entered
                load plus added weight. Assisted sets subtract assistance from
                entered load.
              </p>
              {demo ? (
                <>
                  <button
                    onClick={() => {
                      if (confirm("Clear demo workouts and changes?")) {
                        P(fresh());
                        localStorage.formData = JSON.stringify(fresh());
                        go(0);
                      }
                    }}
                  >
                    Clear demo data
                  </button>
                  <Google db={db} />
                  {db && (
                    <button onClick={() => location.reload()}>
                      Email sign-in
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    onClick={async () => {
                      await queue.current;
                      await db!.auth.signOut();
                      location.reload();
                    }}
                  >
                    Log out
                  </button>
                  <button
                    onClick={async () => {
                      if (
                        confirm(
                          "Permanently delete your account and all records?",
                        )
                      ) {
                        await queue.current;
                        let { error } = await db!.rpc("delete_account");
                        if (error) return N(error.message);
                        await db!.auth.signOut();
                        location.reload();
                      }
                    }}
                  >
                    Delete account
                  </button>
                </>
              )}
            </section>
          )}
          {page == 7 && (
            <>
              <section>
                {[
                  lift.group,
                  lift.secondary,
                  lift.equipment,
                  lift.method,
                  lift.notes,
                ]
                  .filter(Boolean)
                  .join(" · ")}{" "}
                <button
                  onClick={() => {
                    L(copy(lift));
                    go(9);
                  }}
                >
                  Edit details
                </button>
                {history.length > 1 && (
                  <p>
                    Latest volume {weight(stat(history[0], id).volume)} ·
                    Previous {weight(stat(history[1], id).volume)}{" "}
                    {stat(history[1], id).volume > 0 &&
                      "(" +
                        fmt(
                          100 *
                            (stat(history[0], id).volume /
                              stat(history[1], id).volume -
                              1),
                        ) +
                        "%)"}
                  </p>
                )}
              </section>
              <Chart
                title={names[metric as keyof typeof names]}
                unit={
                  ["volume", "max"].includes(metric)
                    ? unit
                    : metric == "seconds"
                      ? "s"
                      : ""
                }
                data={chart}
                extra={select(
                  Object.values(names),
                  names[metric as keyof typeof names],
                  (v) => K(Object.keys(names)[Object.values(names).indexOf(v)]),
                )}
              />
              <section>
                <h3>Session history</h3>
                {rows(history)}
              </section>
            </>
          )}
          {page == 9 && item && (
            <section>
              <div className="actions">
                {(["name", "secondary", "equipment", "notes"] as const).map(
                  (k) => (
                    <label key={k}>
                      {k}{" "}
                      <input
                        disabled={!item.custom && k != "notes"}
                        value={item[k]}
                        onChange={(e) => L({ ...item, [k]: e.target.value })}
                      />
                    </label>
                  ),
                )}
                {item.custom && (
                  <>
                    {select(groups, item.group, (v) =>
                      L({ ...item, group: v }),
                    )}
                    {!prev(id) &&
                      select(methods, item.method, (v) =>
                        L({ ...item, method: v }),
                      )}
                  </>
                )}
                <button
                  className="red"
                  onClick={() => {
                    if (
                      !item.name.trim() ||
                      profile.lifts.some(
                        (l, i) =>
                          i != id &&
                          l.name.toLowerCase() == item.name.toLowerCase(),
                      )
                    )
                      return N("Enter a unique name");
                    profile.lifts[id] = item;
                    save("Exercise saved");
                    go(2);
                  }}
                >
                  Save
                </button>
                {item.custom && lift && (
                  <button
                    onClick={() => {
                      lift.hidden = true;
                      save("Archived");
                      go(2);
                    }}
                  >
                    Archive
                  </button>
                )}
              </div>
            </section>
          )}
          {(page == 6 || page == 8) && work && (
            <>
              <section>
                <div className="actions">
                  <input
                    placeholder="Workout name"
                    aria-label="Workout name"
                    value={work.name}
                    onChange={(e) => {
                      work.name = e.target.value;
                      update();
                    }}
                  />
                  {page === 8 && weekday >= 0 && (
                    <select
                      aria-label="Copy workout"
                      value=""
                      onChange={(e) => {
                        const [kind, index] = e.target.value.split(":");
                        const source =
                          kind == "plan"
                            ? profile.plans[+index]
                            : profile.week?.[+index];
                        if (
                          source &&
                          (!work!.items.length ||
                            confirm("Replace the exercises in this day?"))
                        )
                          A(copy(source));
                      }}
                    >
                      <option value="" disabled>
                        Copy a template or day
                      </option>
                      {profile.plans.map((w, i) => (
                        <option key={i} value={"plan:" + i}>
                          {w.name}
                        </option>
                      ))}
                      {days.map(
                        (d, i) =>
                          i !== weekday &&
                          profile.week?.[i] && (
                            <option key={d} value={"day:" + i}>
                              {d} · {profile.week[i].name}
                            </option>
                          ),
                      )}
                    </select>
                  )}
                  {page == 8 && <button onClick={() => go(3)}>Cancel</button>}
                  {page == 6 && (
                    <>
                      <input
                        type="date"
                        value={work.date}
                        onChange={(e) => {
                          work.date = e.target.value;
                          update();
                        }}
                      />
                      <TimerBox w={work} />
                      <label>
                        Minutes{" "}
                        <input
                          type="number"
                          min="0"
                          placeholder="Auto"
                          value={work.minutes || ""}
                          onChange={(e) => {
                            work.minutes = Math.max(0, +e.target.value);
                            update();
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>
              </section>
              {work.items.map((entry, i) => {
                let l = profile.lifts[entry.id],
                  last = prev(entry.id)?.items.find((a) => a.id == entry.id),
                  m = l.method;
                return (
                  <section key={i}>
                    <div className="row">
                      <h3>{l.name}</h3>
                      {controls(work!.items, i)}
                    </div>
                    <small>
                      {m} · {weight(stat({ ...work!, items: [entry] }).volume)}{" "}
                      {last &&
                        " · Previous " +
                          last.sets
                            .map((s) => describe(s, entry.id))
                            .join(", ")}
                    </small>
                    {entry.sets.map((s, j) => {
                      function field(k: "kg" | "body" | "reps", title: string) {
                        let f = k == "reps" ? 1 : factor;
                        return (
                          <label>
                            {title}
                            <input
                              aria-label={title}
                              type="number"
                              min="0"
                              step="any"
                              inputMode={k == "reps" ? "numeric" : "decimal"}
                              value={+(s[k] * f).toFixed(4) || ""}
                              onChange={(e) => {
                                s[k] = Math.max(0, +e.target.value) / f;
                                update();
                              }}
                            />
                          </label>
                        );
                      }
                      return (
                        <div className="actions set" key={j}>
                          <b>{j + 1}</b>
                          {select(
                            ["Work", "Warm-up"],
                            s.warm ? "Warm-up" : "Work",
                            (v) => {
                              s.warm = v == "Warm-up";
                              update();
                            },
                          )}
                          {["Bodyweight", "Assisted"].includes(m) &&
                            field("body", "Body " + unit)}
                          {m != "Timed" &&
                            field(
                              "kg",
                              (m == "Assisted"
                                ? "Assist "
                                : m == "Bodyweight"
                                  ? "Added "
                                  : "Weight ") + unit,
                            )}
                          {field("reps", m == "Timed" ? "Seconds" : "Reps")}
                          {page == 6 && (
                            <>
                              <span>
                                {m == "Timed"
                                  ? s.reps + " s"
                                  : weight(
                                      load(s, m) *
                                        s.reps *
                                        (m == "Per side" ? 2 : 1),
                                    )}
                              </span>
                              <button
                                aria-label="Complete set"
                                aria-pressed={s.done}
                                className={s.done ? "red" : "check"}
                                onClick={() => {
                                  s.done = !s.done;
                                  update();
                                }}
                              >
                                <Check />
                              </button>
                            </>
                          )}
                          {controls(entry.sets, j, update, true)}
                        </div>
                      );
                    })}
                    <button
                      onClick={() => {
                        entry.sets.push(blank());
                        update();
                      }}
                    >
                      <Plus />
                      Add set
                    </button>
                  </section>
                );
              })}
              <section>
                <div className="row">
                  <h3>Add exercises</h3>
                  <CreateLift
                    profile={profile}
                    add={(l) => {
                      let id = profile.lifts.push(l) - 1;
                      work!.items.push({ id, sets: [blank()] });
                      if (page === 8) A(copy(work!));
                      Q("");
                      U("All groups");
                      save("Added to library and workout");
                    }}
                  />
                </div>
                {search}
                <div className="picker">
                  {filtered.map((l) => (
                    <button
                      key={l.i}
                      onClick={() => {
                        work!.items.push({ id: l.i, sets: [blank()] });
                        Q("");
                        update();
                      }}
                    >
                      <Plus />
                      {l.name}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <input
                  placeholder="Session notes"
                  value={work.notes}
                  onChange={(e) => {
                    work!.notes = e.target.value;
                    update();
                  }}
                />
                <div className="actions">
                  <button className="red" onClick={() => finish()}>
                    {page == 8
                      ? weekday >= 0
                        ? "Save " + days[weekday]
                        : "Save template"
                      : "Finish workout"}
                  </button>
                  {page == 6 && (
                    <>
                      <b>{weight(stat(work).volume)}</b>
                      <button onClick={() => finish(true)}>
                        Save as template
                      </button>
                      <button onClick={() => go(0)}>Save draft</button>
                      <button
                        onClick={() => {
                          if (confirm("Discard draft?")) {
                            delete profile.draft;
                            save();
                            go(0);
                          }
                        }}
                      >
                        Discard
                      </button>
                    </>
                  )}
                </div>
              </section>
            </>
          )}
        </article>
      </main>
    </div>
  );
}
