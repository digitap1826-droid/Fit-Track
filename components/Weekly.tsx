import { useState } from "react";
import { Pencil, Plus, CalendarDays, Play } from "lucide-react";
import { Profile, Session, Lift, groups, methods } from "../model";
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export function Weekly({
  profile,
  edit,
  start,
  clear,
}: {
  profile: Profile;
  edit: (d: number) => void;
  start: (w: Session) => void;
  clear: (d: number) => void;
}) {
  return (
    <section className="week">
      <h3>
        <CalendarDays /> Weekly plan
      </h3>
      <p>
        Repeats every week. Choose a day to build a workout or copy a template.
      </p>
      {days.map((day, d) => {
        const w = profile.week?.[d];
        return (
          <div className="weekday" key={day}>
            <strong>
              {day}
              {d == (new Date().getDay() + 6) % 7 && <small>Today</small>}
            </strong>
            <div>
              {w ? (
                <>
                  <b>{w.name}</b>
                  <small>
                    {w.items.map((e) => profile.lifts[e.id].name).join(" · ")}
                  </small>
                </>
              ) : (
                "Rest day"
              )}
            </div>
            <div className="actions">
              {w && (
                <button onClick={() => start(w)}>
                  <Play />
                  Start
                </button>
              )}
              <button
                className="link"
                aria-label={(w ? "Edit " : "Plan ") + day}
                onClick={() => edit(d)}
              >
                {w ? (
                  <>
                    <Pencil />
                    Edit
                  </>
                ) : (
                  <>
                    <Plus />
                    Plan workout
                  </>
                )}
              </button>
              {w && <button onClick={() => clear(d)}>Rest day</button>}
            </div>
          </div>
        );
      })}
    </section>
  );
}
export function CreateLift({
  profile,
  add,
}: {
  profile: Profile;
  add: (l: Lift) => void;
}) {
  const [open, toggle] = useState(false),
    [error, set] = useState("");
  if (!open)
    return (
      <button className="link" onClick={() => toggle(true)}>
        <Plus />
        New exercise
      </button>
    );
  return (
    <form
      className="quick"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const val = (k: string) => String(data.get(k) || "").trim();
        if (!val("name")) return set("Enter a name.");
        if (
          profile.lifts.some(
            (l) => l.name.toLowerCase() == val("name").toLowerCase(),
          )
        )
          return set(
            "That name is already in your library. Choose a different name.",
          );
        add({
          custom: true,
          name: val("name"),
          group: val("group"),
          method: val("method"),
          equipment: val("equipment"),
          secondary: val("secondary"),
          notes: val("notes"),
        });
        toggle(false);
        set("");
      }}
    >
      <h3>New exercise</h3>
      <div className="actions">
        <label>
          Exercise name
          <input autoFocus required name="name" placeholder="Exercise name" />
        </label>
        <label>
          Muscle group
          <select name="group">
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Tracking
          <select name="method">
            {methods.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Equipment
          <input name="equipment" />
        </label>
        <label>
          Secondary muscle
          <input name="secondary" />
        </label>
        <label>
          Notes
          <input name="notes" />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="red">Create & add</button>
      <button
        type="button"
        onClick={() => {
          toggle(false);
          set("");
        }}
      >
        Cancel
      </button>
    </form>
  );
}
