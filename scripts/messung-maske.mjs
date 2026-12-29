// Zufallsreihe: lauter verschiedene erfundene Aufträge (Briefe, Tabellen, Listen, eigener Auftrag). Der Sollwert kommt aus dem Erzeuger: was er als Person,
// Anschrift, Geburtstag oder Nummer hineinschreibt, darf nicht lesbar hinausgehen, Beträge und Sachwörter bleiben, und der Rückweg stimmt Zeichen für Zeichen.
//   node scripts/messung-maske.mjs [Anzahl] [Startzahl]    ALT=<Ordner mit lib/> rechnet mit einer anderen Fassung · ZEIGE=1 zeigt Beispiele
// Rückgabe 0 = nichts lesbar, nichts gesperrt, Rückweg gleich · 1 = rot
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const laut = console.log; console.log = () => {};
const welt = {}; new Function("window", "self", "globalThis", readFileSync("src/public/vendor/maske/25_pseudonym.js", "utf8"))(welt, welt, welt); const p = welt.SbkimPseudonym || globalThis.SbkimPseudonym;
const { auftragMaskieren, freiVerdecken } = await import(pathToFileURL(resolve(process.env.ALT || ".", "lib/pseudo/auftrag.ts")).href), { zurueckfuehren } = await import("../lib/maske/maske.ts"); console.log = laut;
const N = Number(process.argv[2]) || 500, START = Number(process.argv[3]) || 1;
let saat = START * 7919; const z = () => { saat = (saat + 0x6D2B79F5) | 0; let t = Math.imul(saat ^ (saat >>> 15), 1 | saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const eins = (l) => l[Math.floor(z() * l.length)], ganz = (a, b) => a + Math.floor(z() * (b - a + 1)), zwei = (n) => String(n).padStart(2, "0"), mal = (n, f) => Array.from({ length: n }, f);
const VOR = "Zoraya Henrik Swantje Ayşe Jorin Levke Oke Tjark Silke Mara Ole Fenna Hauke Ilva Bente Momme Otto Anna".split(" "), NA = "Quen Achter Oster Moos Korn Birken Sand Fenn Pustel Lüt Deich Harms Wester Kratz".split(" "), NB = "delin kirch loh kamp dörp husen wiek berg feld rade".split(" ");
const STR = "Lindenweg Birkenstraße Mühlenweg Deichstraße Hafenkamp Kirchgang".split(" "), ORT = "Kiel Husum Beispielstadt Nordheim Flensburg".split(" ");
const person = () => { const v = eins(VOR), n = eins(NA) + eins(NB); return { v, n, geb: `${zwei(ganz(1, 28))}.${zwei(ganz(1, 12))}.${ganz(1935, 2018)}`, nr: String(ganz(10000, 9999999)) }; };
const betrag = () => `${ganz(5, 990)},${zwei(ganz(0, 99))} €`;
/** @returns {{ text: string, geheim: string[], offen: string[] }} */
function stueck(leute) {
  const a = eins(leute), b = eins(leute), g = [a.v + " " + a.n, a.n], e = betrag(), t = eins([" | ", "\t", " ; "]), wahl = ganz(0, 12), str = `${eins(STR)} ${ganz(1, 180)}`, ort = `${ganz(20000, 29999)} ${eins(ORT)}`;
  const reihe = mal(ganz(2, 7), () => eins(leute)).filter((x, i, l) => l.indexOf(x) === i), alle = reihe.flatMap((x) => [x.v + " " + x.n, x.n]);
  if (wahl === 0) return { text: `Sehr geehrte${eins(["r Herr", " Frau"])} ${a.n},\n\nIhre Rechnung über ${e} ist noch offen. Bitte zahlen Sie bis Freitag.\n\nMit freundlichen Grüßen\n${b.v} ${b.n}`, geheim: [a.n, b.n, b.v + " " + b.n], offen: [e, "Rechnung"] };
  if (wahl === 1) return { text: `${a.v} ${a.n}\n${str}\n${ort}\n\nBetreff: Heizung ausgefallen\nSeit Montag ist die Heizung kalt. Mieter ist Herr ${b.v} ${b.n}.`, geheim: [...g, b.n, str, ort], offen: ["Heizung ausgefallen"] };
  if (wahl === 2) return { text: `Name${t}Kundennummer\n${reihe.map((x) => `${x.v} ${x.n}${t}${x.nr}`).join("\n")}`, geheim: [...alle, ...reihe.map((x) => x.nr)], offen: ["Kundennummer"].filter(() => t !== "\t") };
  if (wahl === 3) return { text: `Name${t}Geburtsdatum${t}Beitrag\n${reihe.map((x, i) => `${x.v} ${x.n}${t}${x.geb}${t}${i + 11},50 €`).join("\n")}`, geheim: [...alle, ...reihe.map((x) => x.geb)], offen: ["11,50 €"] };
  if (wahl === 4) return { text: `Nachname, Vorname – Klasse\n${reihe.map((x) => `${x.n}, ${x.v} – ${ganz(1, 9)}a`).join("\n")}`, geheim: reihe.map((x) => x.n), offen: ["Klasse"] };
  if (wahl === 5) return { text: `Kundennummer: ${a.nr}\nVersicherte Person: ${a.v} ${a.n}\nGeburtsdatum: ${a.geb}\nErstattung: ${e}`, geheim: [a.nr, ...g, a.geb], offen: [e, "Erstattung"] };
  if (wahl === 6) return { text: `${eins(["Bäckerei", "Hausverwaltung", "Tischlerei", "Autohaus"])} ${a.n}\nAngebot über ${e}, gültig vier Wochen.`, geheim: [a.n], offen: [e, "Angebot"] };
  if (wahl === 7) return { text: `Frau ${a.v} ${a.n}, geb. ${a.geb}, wohnhaft ${str}, ${ort}, klagt über Schmerzen. Termin am 03.12.2026.`, geheim: [...g, a.geb, str, ort], offen: ["Schmerzen", "03.12.2026"] };
  if (wahl >= 10) {   // zwei Tabellen nacheinander, Spalten in jeder Reihenfolge, mit und ohne Leerzeilen (Fund der Prüfung vom 29.12.2026)
    const eine = () => { const l = mal(ganz(1, 4), () => eins(leute)), f = eins(["Vor Nach", "Nachname", "Nachname, Vorname"]), tr = f.includes(",") ? eins([" | ", "\t", " ; "]) : eins([" | ", "\t", " ; ", ", "]);
      const sp = [[f === "Vor Nach" ? "Name" : f, (x) => (f === "Vor Nach" ? x.v + " " + x.n : f === "Nachname" ? x.n : x.n + ", " + x.v), (x) => (f === "Nachname" ? [x.n] : [x.v + " " + x.n, x.n + ", " + x.v, x.n])],
        ...[[eins(["Kundennummer", "Kunden-Nr."]), (x) => x.nr, (x) => [x.nr]], ["Geburtsdatum", (x) => x.geb, (x) => [x.geb]], ["Datum", () => "01.03.2026", () => []], ["Klasse", () => "3a", () => []]].sort(() => z() - .5).slice(0, ganz(1, 3))].sort(() => z() - .5);
      return { text: sp.map((c) => c[0]).join(tr) + "\n" + eins(["", "", "\n"]) + l.map((x) => sp.map((c) => c[1](x)).join(tr)).join(eins(["\n", "\n", "\n\n"])), geheim: l.flatMap((x) => sp.flatMap((c) => c[2](x))) }; };
    const t1 = eine(), t2 = eine(); return { text: t1.text + eins(["\n", "\n\n", "\n\nWeitere Angaben:\n"]) + t2.text, geheim: [...t1.geheim, ...t2.geheim], offen: [] };
  }
  if (wahl === 8) return { text: `Herr ${a.v} ${a.n} fährt einen Ottomotor. Telefon 0${ganz(150, 179)} ${ganz(1000000, 9999999)}`, geheim: g, offen: ["Ottomotor"] };
  return { text: `Schrauben 4 x 40${t}${e}\nDübel 8 mm${t}3,20 €\nSumme${t}${betrag()}`, geheim: [], offen: ["Schrauben", "Dübel", e, "Summe"] };
}
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), lesbar = (t, w) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(w)}(?![\\p{L}\\p{N}])`, "u").test(t);
const zahl = { lesbar: 0, gesperrt: 0, rueckweg: 0, weg: 0, erlaubt: 0, frei: 0 }, bsp = {}; const merke = (k, x) => { zahl[k]++; if ((bsp[k] ||= []).length < 6) bsp[k].push(x); };
const gesehen = new Set(); let texte = 0;
for (let i = 0; i < N; i++) {
  const leute = mal(ganz(2, 6), person), st = mal(ganz(1, 4), () => stueck(leute)), nur = JSON.stringify(st); if (gesehen.has(nur)) continue; gesehen.add(nur);
  const kern = (korr) => auftragMaskieren(p, st.map((s, k) => ({ kennung: "D0" + (k + 1), pfad: "x.txt", art: "text", text: s.text, fassung: "", funde: 0, unsicher: [], leck: null, schon: false })), korr);
  const r = kern({ verdecken: [], bleibt: [] }), geheim = [...new Set(st.flatMap((s) => s.geheim))];
  r.stuecke.forEach((s, k) => { texte++; const f = s.fassung.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");
    for (const w of geheim) if (lesbar(f, w)) { merke("lesbar", `${w} in ${JSON.stringify(f)}`); break; }
    if (s.leck) merke("gesperrt", `${s.leck} in ${JSON.stringify(f)}`);
    if (zurueckfuehren(p, s.fassung, r.map).text !== st[k].text) merke("rueckweg", JSON.stringify([st[k].text, zurueckfuehren(p, s.fassung, r.map).text]));
    for (const w of st[k].offen) if (!f.includes(w)) { merke("weg", `${w} fehlt in ${JSON.stringify(f)}`); break; } });
  // „darf bleiben“ mit dem bloßen Vornamen: der Nachname daneben bleibt trotzdem verdeckt
  const wer = eins(leute), e = kern({ verdecken: [], bleibt: [wer.v] }); e.stuecke.forEach((s) => { const f = s.fassung; for (const w of geheim) if (w !== wer.v && lesbar(f, w)) { merke("erlaubt", `${wer.v} frei, ${w} in ${JSON.stringify(f)}`); break; } });
  const auf = `Bitte an Frau ${wer.v} ${wer.n} schreiben, Kundennummer: ${wer.nr}, Antwort bis 03.12.2026.`, fr = freiVerdecken(p, auf, { verdecken: [], bleibt: [] }, r.map);
  if (!fr.frei || lesbar(fr.frei.text, wer.n) || fr.frei.text.includes(wer.nr) || !fr.frei.text.includes("03.12.2026") || zurueckfuehren(p, fr.frei.text, fr.map).text !== auf) merke("frei", `${fr.leck} ${fr.frei && fr.frei.text}`);
}
console.log(`${texte} verschiedene Texte · lesbar ${zahl.lesbar} · gesperrt ${zahl.gesperrt} · Rückweg nicht gleich ${zahl.rueckweg} · Sachwort oder Betrag verdeckt ${zahl.weg} · Vorname erlaubt, Name lesbar ${zahl.erlaubt} · eigener Auftrag ${zahl.frei}`);
if (process.env.ZEIGE) for (const [k, l] of Object.entries(bsp)) for (const x of l) console.log(k + ": " + x.slice(0, 500));
process.exitCode = zahl.lesbar || zahl.gesperrt || zahl.rueckweg || zahl.erlaubt || zahl.frei ? 1 : 0;
