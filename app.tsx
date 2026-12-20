import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sprout,
  History,
  ChevronRight,
  Navigation,
  CircleCheck,
  Plus,
  MapPin,
  Clock3,
  Sparkles,
  RotateCcw,
  Utensils,
  SlidersHorizontal,
  X,
  ArrowRight,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./style.css";
import "./motion.css";
import "./premium.css";
import { sample, match, Batch } from "./engine.ts";
const saved = () => {
  try {
    return JSON.parse(localStorage.anna);
  } catch {
    return null;
  }
};
const date = (t: number) =>
  new Date(t - new Date(t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
function App() {
  const [b, set] = state<Batch>(() => saved()?.b || sample()),
    [off, disable] = state<number[]>(saved()?.off || []),
    [delay, wait] = state(saved()?.delay || 0);
  const [now, tick] = state(Date.now()),
    [edit, open] = state(false),
    [msg, say] = state(""),
    [busy, load] = state(false),
    [tab, select] = state("Rescue desk");
  type Entry = { batch: Batch; when: number; count: number; split: string };
  const [history, store] = state<Entry[]>(() => {
    try {
      return JSON.parse(localStorage.annaLog) || [];
    } catch {
      return [];
    }
  });
  const [detail, show] = state<number | null>(null),
    [change, report] = state(""),
    [tiles, available] = state(false);
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (detail !== null) panel.current?.showModal();
  }, [detail]);
  function save(entries: Entry[]) {
    store(entries);
    try {
      localStorage.annaLog = JSON.stringify(entries);
    } catch {}
  }
  function go(t: string) {
    select(t);
    document.getElementById(t)?.scrollIntoView();
  }
  useEffect(() => {
    const observer = new IntersectionObserver(
      (items) =>
        items.forEach((item) => {
          if (item.isIntersecting) {
            item.target.classList.add("shown");
            observer.unobserve(item.target);
          }
        }),
      { threshold: 0.06 },
    );
    document
      .querySelectorAll(".tile,.reveal")
      .forEach((el) => observer.observe(el));
    if (location.hash === "#features") go("features");
    return () => observer.disconnect();
  }, []);
  const dialog = useRef<HTMLDialogElement>(null),
    version = useRef(0);
  const { all, ranked, plan, total, left } = match(b, off, delay, now);
  const qty = (i: number) => plan.find((a) => a.i === i)?.n || 0;
  const key = JSON.stringify([b, off, delay, plan, ranked.map((a) => a.i)]);
  useEffect(() => {
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    version.current++;
    say("");
    load(false);
    try {
      localStorage.anna = JSON.stringify({ b, off, delay });
    } catch {}
  }, [key]);
  useEffect(() => {
    if (edit) dialog.current.showModal();
  }, [edit]);
  useEffect(() => {
    const map = L.map("map", {
      zoomAnimation: false,
      fadeAnimation: false,
      scrollWheelZoom: false,
    }).setView([b.lat, b.lng], 13);
    available(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    })
      .on("tileload", () => available(true))
      .addTo(map);
    const origin: L.LatLngTuple = [b.lat, b.lng];
    function marker(
      pos: L.LatLngTuple,
      label: string,
      cl: string,
      info: string,
    ) {
      const el = document.createElement("div");
      el.textContent = info;
      L.marker(pos, {
        icon: L.divIcon({
          className: "pin " + cl,
          html: label,
          iconSize: [34, 34],
        }),
      })
        .addTo(map)
        .bindPopup(el);
    }
    all.forEach((a) => {
      const pos: L.LatLngTuple = [a.lat, a.lng],
        n = qty(a.i);
      if (n)
        L.polyline([origin, pos], {
          className: "route",
          color: "#147156",
          dashArray: "6 7",
          weight: 3,
        }).addTo(map);
      marker(
        pos,
        String(a.i + 1),
        n ? "on" : a.reason ? "no" : "",
        a.name +
          " · " +
          (a.reason ||
            a.cap +
              " " +
              b.unit +
              " capacity · " +
              a.eta +
              " min · " +
              a.score +
              "/100"),
      );
    });
    marker(origin, "◆", "donor", b.name);
    map.fitBounds(
      [origin, ...all.map((a) => [a.lat, a.lng] as L.LatLngTuple)],
      { animate: false, padding: [32, 32] },
    );
    return () => {
      map.remove();
    };
  }, [key]);
  const [table, toggle] = state(false);
  function snapshot() {
    save(
      [
        {
          batch: b,
          when: Date.now(),
          count: total,
          split: plan.map((p) => all[p.i].name + " · " + p.n).join(" / "),
        },
        ...history,
      ].slice(0, 20),
    );
  }
  function reset(batch = sample()) {
    snapshot();
    report("");
    set(batch);
    disable([]);
    wait(0);
    tick(Date.now());
    select("Rescue desk");
    go("Rescue desk");
  }
  async function explain() {
    const { plan, ranked, total } = match(b, off, delay, Date.now());
    if (!total) {
      tick(Date.now());
      return;
    }
    const id = ++version.current;
    load(true);
    say("");
    let result =
      "Local calculation · Top matches: " +
      ranked
        .slice(0, 3)
        .map((a) => a.name + " (" + a.score + "/100)")
        .join(", ") +
      ". " +
      total +
      " of " +
      b.q +
      " " +
      b.unit +
      " assigned. The planner maximises coverage, then minimises combined direct distance. " +
      (b.q - total) +
      " still need a recipient.";
    const data = plan.map((p) => ({
      centre: p.i + 1,
      amount: p.n,
      minutes: all[p.i].eta,
    }));
    const pause = new Promise((r) => setTimeout(r, 500));
    try {
      if (location.protocol !== "file:") {
        const r = await fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data, quantity: b.q }),
          signal: AbortSignal.timeout(8000),
        });
        if (r.ok) result = "Groq · " + (await r.json()).text;
      }
    } catch {}
    await pause;
    if (id === version.current) {
      say(result);
      load(false);
    }
  }
  const expired = left <= 0;
  const urgency = Math.min(
    100,
    Math.max(0, Math.floor((100 * (now - b.start)) / (b.end - b.start))),
  );
  return (
    <>
      <header>
        <nav>
          <a href="#home" className="brand">
            <Sprout />
            AnnaSetu
          </a>
          <a href="#features">Features</a>
          <button className="navDesk" onClick={() => go("Rescue desk")}>
            Open desk <ArrowRight size={16} />
          </button>
        </nav>
      </header>
      <div className="intro" id="home">
        <div className="lights">
          <span />
          <span />
          <span />
        </div>
        <div className="introText">
          <span className="eyebrow">
            <MapPin size={14} /> Amravati · Food rescue demo
          </span>
          <h1>
            Surplus food,{" "}
            <i>
              matched
              <svg viewBox="0 0 240 14" preserveAspectRatio="none">
                <path
                  d="M3 11Q100 -2 236 6"
                  fill="none"
                  stroke="#c43178"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>
            </i>
            <br />
            with a <i>place</i> to go.
          </h1>
          <p>
            Find nearby kitchens and shelters, split a donation between them and
            adjust the plan before time runs out.
          </p>
          <div className="choices">
            <button onClick={() => open(true)}>
              <Utensils />
              <span>For donors</span>
              <strong>
                List surplus food <ArrowRight />
              </strong>
            </button>
            <button onClick={() => go("Rescue desk")}>
              <Navigation />
              <span>For coordinators</span>
              <strong>
                Try the rescue desk <ArrowRight />
              </strong>
            </button>
          </div>
          <a className="hand" href="#features">
            Explore the tools ↓
          </a>
        </div>
      </div>
      <div id="features">
        <div className="reveal">
          <h2>
            One donation, <i>many</i>
            <br /> possible destinations.
          </h2>
          <p>
            Explore a working example with eight fictional centres in Amravati.
          </p>
        </div>
        <div className="tiles">
          {(
            [
              [
                MapPin,
                "Nearby centres",
                "Compare pickup times, available capacity and opening hours.",
                "Recipients",
              ],
              [
                Sparkles,
                "Smart splits",
                "See how up to three centres can share a single donation.",
                "Rescue desk",
              ],
              [
                RotateCcw,
                "Instant replanning",
                "Cancel a pickup to see which centre takes the remaining servings.",
                "Rescue desk",
              ],
              [
                SlidersHorizontal,
                "What-if simulator",
                "Change the quantity or add a delay to test the plan.",
                "Simulator",
              ],
              [
                Clock3,
                "Deadline tracking",
                "Watch the remaining time and see late pickups drop out.",
                "Rescue desk",
              ],
              [
                History,
                "Donation history",
                "Review previous plans saved on this device.",
                "History",
              ],
            ] as const
          ).map(([Icon, title, desc, target], i) => (
            <button
              key={title}
              style={{ transitionDelay: (i % 3) * 65 + "ms" }}
              className="tile"
              onClick={() => go(target)}
            >
              <Icon />
              <strong>{title}</strong>
              <span>{desc}</span>
              <ArrowRight />
            </button>
          ))}
        </div>
      </div>
      <main id="Rescue desk">
        <div className="tabs">
          {["Rescue desk", "Simulator", "Recipients", "History"].map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => go(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="row heading">
          <div>
            <small>OPERATIONS &nbsp; / &nbsp; DEMO WORKSPACE</small>
            <h2>Rescue desk</h2>
          </div>
          <button onClick={() => open(true)}>
            <Plus /> New donation
          </button>
        </div>
        <section className="banner">
          <svg
            className="bowl"
            viewBox="0 0 96 96"
            fill="none"
            stroke="#193e32"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="48" cy="48" r="47" fill="#dff3bd" stroke="none" />
            <path d="M54 49Q53 20 79 18Q80 45 54 49Z" fill="#58a378" />
            <path
              d="M54 49L70 29M43 46Q45 25 22 23Q22 45 43 46Z"
              fill="#92c66c"
            />
            <path
              d="M16 55Q22 42 32 45Q43 32 53 45Q70 39 79 55Z"
              fill="#fffaf2"
            />
            <path d="M14 54H82Q76 74 58 77H38Q20 74 14 54Z" fill="#ffb458" />
            <path d="M36 79H60M27 61H67" />
          </svg>
          <div>
            <small>
              <Utensils size={16} /> CURRENT BATCH
            </small>
            <h2>{b.name}</h2>
            {b.kind} · {b.storage}
          </div>
          <div>
            <small>Allocated</small>
            <h2>
              {total} / {b.q}
            </h2>
            {b.unit}
          </div>
          <div>
            <small>Eligible centres</small>
            <h2>{ranked.length} / 8</h2>
            {b.q - total} unassigned
          </div>
          <div>
            <small>
              <Clock3 size={16} /> Time left
            </small>
            <h2 style={{ color: "#ffe09b" }}>
              {expired
                ? "Expired"
                : Math.floor(left) +
                  "m " +
                  String(Math.floor(left * 60) % 60).padStart(2, "0") +
                  "s"}
            </h2>
            Urgency · {urgency}%
          </div>
        </section>
        {change && (
          <section role="status" className="notice">
            <CircleCheck size={19} />
            <span>{change}</span>
            <button className="lite" onClick={() => report("")}>
              Dismiss
            </button>
          </section>
        )}
        <div className="grid">
          <section>
            <div className="row">
              <h3>Distribution map</h3>
              <small>
                <Navigation size={14} />
                {tiles ? "Direct links" : "Schematic view"}
              </small>
            </div>
            <div id="map" />
            <footer>
              {" "}
              <i /> Donor <i /> Allocated <i /> Available <i /> Excluded
            </footer>
          </section>
          <section>
            <div className="row">
              <h3>Allocation plan</h3>
              <b>{Math.round((total / b.q) * 100)}% covered</b>
            </div>
            <div className="bar">
              {plan.map((p) => (
                <div key={p.i} style={{ width: (p.n / b.q) * 100 + "%" }} />
              ))}
            </div>
            {plan.map(({ i, n }, j) => (
              <article key={i}>
                <button className="info" onClick={() => show(i)}>
                  <em>{i + 1}</em>
                  <div>
                    {all[i].name}
                    <small>
                      {all[i].d.toFixed(1)} km · {all[i].eta} min est.
                    </small>
                  </div>
                  <ChevronRight size={14} />
                </button>
                <strong>{n}</strong>
                <button
                  className="lite"
                  onClick={() => {
                    const next = match(b, [...off, i], delay, Date.now());
                    const gains = next.plan
                      .filter((p) => p.n > qty(p.i))
                      .map((p) => all[p.i].name + " +" + (p.n - qty(p.i)));
                    report(
                      all[i].name +
                        " cancelled · " +
                        n +
                        " " +
                        b.unit +
                        " released. " +
                        gains.join(", ") +
                        ". " +
                        (b.q - next.total) +
                        " unassigned at replanning.",
                    );
                    disable([...off, i]);
                  }}
                >
                  Cancel
                </button>
              </article>
            ))}
            {!total && (
              <p>
                {expired
                  ? "Deadline passed. This batch is locked."
                  : "No feasible recipients. Try reducing the delay."}
              </p>
            )}
            <p>
              {msg ||
                "Up to three independent pickups. Cancel a centre to reassign its share instantly."}
            </p>
            <button
              className={busy ? "wide loading" : "wide"}
              disabled={!total || busy}
              onClick={explain}
            >
              <Sparkles size={18} />
              {busy ? "Analysing matches…" : "Find Best Match"}
              <ArrowRight size={17} />
            </button>
          </section>
        </div>
        <section id="Simulator">
          <div className="row">
            <h3>
              <SlidersHorizontal size={19} /> What-if <i>simulator</i>
            </h3>
            <button className="lite" onClick={() => reset()}>
              <RotateCcw size={15} /> Reset demo
            </button>
          </div>
          <div className="controls">
            <label>
              Quantity · {b.q} {b.unit}
              <input
                disabled={expired}
                type="range"
                min="1"
                max="600"
                value={b.q}
                onChange={(e) => set({ ...b, q: +e.target.value })}
              />
            </label>
            <label>
              Added delay · {delay} min
              <input
                disabled={expired}
                type="range"
                min="0"
                max="90"
                value={delay}
                onChange={(e) => wait(+e.target.value)}
              />
            </label>
            {["Nearest", "Largest", "Optimised"].map((x, i) => (
              <div key={x}>
                <small>{x}</small>
                <h2>
                  {
                    [
                      Math.min(
                        b.q,
                        [...ranked].sort((a, b) => a.d - b.d)[0]?.cap || 0,
                      ),
                      Math.min(b.q, Math.max(0, ...ranked.map((a) => a.cap))),
                      total,
                    ][i]
                  }
                </h2>
              </div>
            ))}
          </div>
        </section>
        <section id="Recipients">
          <div className="spread">
            <div>
              <label className="kicker">
                Amravati • {ranked.length} of 8 eligible
              </label>
              <h3>
                Recipient <i>network</i>
              </h3>
            </div>
            <div className="switch">
              {["Cards", "Table"].map((x, i) => (
                <button
                  key={x}
                  aria-pressed={table === !!i}
                  onClick={() => toggle(!!i)}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <p>
            Choose a centre to explore its score. The top three are ranked
            individually. The split uses all eligible centres.
          </p>
          {!table ? (
            <div className="roster">
              {[...ranked, ...all.filter((a) => a.reason)].map((a, j) => (
                <div
                  className={
                    "centre " + (a.reason ? "blocked" : j < 3 ? "best" : "")
                  }
                  key={a.i}
                  style={{ animationDelay: j * 45 + "ms" }}
                >
                  <button className="profile" onClick={() => show(a.i)}>
                    <span className="row">
                      <span className="monogram">
                        {a.name.split(" ").map((x) => x[0])}
                      </span>
                      {!a.reason && j < 3 && <b>#{j + 1} match</b>}
                      <ChevronRight size={19} />
                    </span>
                    <strong>{a.name}</strong>
                    <span className="stats">
                      {a.d.toFixed(1)} km · {a.eta} min · {a.cap} {b.unit}
                    </span>
                    <span className="score">
                      <span>Match score</span>
                      {a.reason ? "—" : a.score + "/100"}
                    </span>
                    <span className="track">
                      <span style={{ width: (a.reason ? 0 : a.score) + "%" }} />
                    </span>
                  </button>
                  <div className="row">
                    <span>
                      {a.reason ||
                        (qty(a.i) ? qty(a.i) + " assigned" : "Available")}
                    </span>
                    <button
                      className="lite"
                      disabled={expired}
                      onClick={() => {
                        report("");
                        disable(
                          off.includes(a.i)
                            ? off.filter((i) => i !== a.i)
                            : [...off, a.i],
                        );
                      }}
                    >
                      {off.includes(a.i) ? "Restore" : "Exclude"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ overflow: "auto" }}>
              <table>
                <thead>
                  <tr>
                    {[
                      "Centre",
                      "Distance",
                      "Capacity",
                      "ETA",
                      "Match",
                      "Status",
                      "",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...ranked, ...all.filter((a) => a.reason)].map((a, j) => (
                    <tr key={a.i}>
                      <td>
                        <button className="info" onClick={() => show(a.i)}>
                          {a.i + 1} · {a.name}
                          <ChevronRight size={14} />
                        </button>
                      </td>
                      <td>{a.d.toFixed(1)} km</td>
                      <td>
                        {a.cap} {b.unit}
                      </td>
                      <td>{a.eta} min</td>
                      <td>
                        {a.reason ? (
                          "—"
                        ) : j < 3 ? (
                          <b>
                            #{j + 1} · {a.score}/100
                          </b>
                        ) : (
                          a.score + "/100"
                        )}
                      </td>
                      <td>
                        {a.reason ||
                          (qty(a.i) ? "Assigned " + qty(a.i) : "Available")}
                      </td>
                      <td>
                        <button
                          disabled={expired}
                          className="lite"
                          onClick={() =>
                            disable(
                              off.includes(a.i)
                                ? off.filter((i) => i !== a.i)
                                : [...off, a.i],
                            )
                          }
                        >
                          {off.includes(a.i) ? "Restore" : "Exclude"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p>
            Score = 30% proximity + 35% capacity fit + 35% time remaining after
            handover. Centres open 24 hours except Asha (10–17 IST). Fictional
            data and estimated times only. The donor sets the deadline. This
            tool cannot verify food safety.
          </p>
        </section>
        <section id="History">
          <div className="spread">
            <div>
              <label className="kicker">
                On this device • {history.length} / 20 plans
              </label>
              <h3>
                Donation <i>history</i>
              </h3>
            </div>
            <div className="row">
              <button className="save" onClick={snapshot}>
                <Plus size={18} />
                Save plan
              </button>
              {history.length > 0 && (
                <button
                  className="lite"
                  onClick={() => {
                    if (confirm("Clear archived plans on this device?"))
                      save([]);
                  }}
                >
                  Clear history
                </button>
              )}
            </div>
          </div>
          <p>
            Save a plan to compare it later. Replacing a batch or resetting the
            demo also saves a copy here.
          </p>
          {!history.length && (
            <div className="empty">
              <History size={44} />
              <div>
                <strong>Your first plan starts here</strong>
                <p>
                  Save the current split, then cancel a pickup to compare the
                  two plans.
                </p>
              </div>
              <button onClick={() => go("Rescue desk")}>
                View plan <ArrowRight size={17} />
              </button>
            </div>
          )}
          <div aria-live="polite">
            {history.map((h) => (
              <details key={h.when}>
                <summary>
                  <time>
                    {new Date(h.when).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                    <small>
                      {new Date(h.when).toLocaleTimeString("en-IN")}
                    </small>
                  </time>
                  <div>
                    <strong>{h.batch.name}</strong>
                    <small>
                      {h.batch.kind} · {h.batch.storage}
                    </small>
                  </div>
                  <div>
                    {h.count} / {h.batch.q} {h.batch.unit}
                    <div className="track">
                      <span
                        style={{ width: (h.count / h.batch.q) * 100 + "%" }}
                      />
                    </div>
                  </div>
                  <ChevronRight />
                </summary>
                <div className="breakdown">
                  {h.split || "No allocation"}
                  <small>
                    {h.batch.q - h.count} unassigned · Deadline{" "}
                    {new Date(h.batch.end).toLocaleString()}
                  </small>
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>
      {detail !== null &&
        (() => {
          const a = all[detail];
          return (
            <dialog ref={panel} onClose={() => show(null)}>
              <div className="row">
                <h3>{a.name}</h3>
                <button
                  aria-label="Close"
                  className="lite"
                  onClick={() => show(null)}
                >
                  <X />
                </button>
              </div>
              <p>
                {a.d.toFixed(1)} km away · {a.eta} min estimated · {a.cap}{" "}
                {b.unit} capacity
              </p>
              <h2>{a.reason || a.score + " / 100"}</h2>
              <p>
                {a.reason
                  ? "Excluded from this plan."
                  : qty(a.i) +
                    " " +
                    b.unit +
                    " assigned. The split favours total coverage, then shortest combined distance."}
              </p>
              {!a.reason &&
                [
                  30 / (1 + a.d / 4),
                  35 * Math.min(1, a.cap / b.q),
                  35 * (1 - a.eta / left),
                ].map((v, i) => (
                  <div key={i}>
                    {["Proximity", "Capacity fit", "Time margin"][i]} ·{" "}
                    {v.toFixed(1)} / {i ? 35 : 30}
                    <div className="bar">
                      <div style={{ width: (v / (i ? 35 : 30)) * 100 + "%" }} />
                    </div>
                  </div>
                ))}
            </dialog>
          );
        })()}

      {edit && (
        <dialog ref={dialog} onClose={() => open(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(
                new FormData(e.currentTarget),
              ) as Record<string, string>;
              const start = Date.parse(f.start),
                end = Date.parse(f.end);
              if (!f.name.trim() || start > Date.now() || end <= Date.now())
                return alert(
                  "Enter a donor, past preparation time and future deadline.",
                );
              reset({
                ...f,
                q: +f.q,
                start,
                end,
                lat: +f.lat,
                lng: +f.lng,
              } as Batch);
              open(false);
            }}
          >
            <div className="row">
              <h3>New donation</h3>
              <button
                type="button"
                className="lite"
                onClick={() => open(false)}
              >
                <X />
              </button>
            </div>
            <p>Archives the current plan. Times use your device clock.</p>
            <label>
              Donor
              <input
                required
                name="name"
                placeholder="Kitchen or venue"
                maxLength={48}
              />
            </label>
            <div className="fields">
              {Object.entries({
                kind: ["Cooked meals", "Fresh produce", "Baked items"],
                storage: ["Hot holding", "Chilled", "Ambient"],
                unit: ["servings", "kg"],
              }).map(([name, list]) => (
                <label key={name}>
                  {name}
                  <select name={name}>
                    {list.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Quantity
                <input
                  name="q"
                  required
                  type="number"
                  min={1}
                  max={600}
                  defaultValue={300}
                />
              </label>
              {["start", "end"].map((x, i) => (
                <label key={x}>
                  {i ? "Consumption deadline" : "Prepared at"}
                  <input
                    required
                    name={x}
                    type="datetime-local"
                    defaultValue={date(Date.now() + (i ? 90 : -60) * 60000)}
                  />
                </label>
              ))}
              {["lat", "lng"].map((x, i) => (
                <label key={x}>
                  {i ? "Longitude" : "Latitude"}
                  <input
                    required
                    name={x}
                    type="number"
                    step="any"
                    min={i ? 77.6 : 20.8}
                    max={i ? 77.9 : 21.1}
                    defaultValue={i ? 77.757 : 20.932}
                  />
                </label>
              ))}
            </div>
            <button className="wide">Create & match</button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
