// Pseudonymisierer (Klaus 14.11.2026): ein Auftrag = ein Stapel Dateien (Brief, AGB, Nutzungsvereinbarung …), die gemeinsam
// pseudonymisiert werden – gleiche Person = gleicher Platzhalter in allen Dateien. Reine Rechnung ohne DOM, ohne Netz, ohne
// Speicher (die Probe scripts/run-pseudo-tests.mjs prüft das am Quelltext). Die Maske selbst ist byte-gleich aus der Familienakte
// (lib/maske/, Pin HERKUNFT.json) – hier steht nur, was um sie herum gebraucht wird: Auftrag, Ordner, Rückweg.

import { maskieren, zurueckfuehren, MARKE, type MaskeProfil } from "../maske/maske.ts";
import { listeMitTrenner } from "../maske-liste/maske.ts"; // nur diese Funktion, eigener Pin (scripts/bausteine.mjs)
import type { Pseudonymisierer } from "../maske/ki-auftrag.ts";
import type { Flaeche } from "./flaechen.ts";

export const ORDNER = {
  originale: "1-Originale",
  ki: "2-Fuer-die-KI",
  antworten: "3-Antworten-der-KI",
  zurueck: "4-Zurueckgefuehrt",
} as const;

export type StueckArt = "text" | "pdf" | "scan" | "bild" | "mail" | "office" | "unbekannt";

/** Ein Stück des Auftrags. Der Klartext (`text`) bleibt nur im Speicher der Seite; gespeichert wird `fassung`. */
export type Stueck = {
  kennung: string;          // D01, D02 … – so heißt die Datei draußen (der echte Dateiname kann Namen tragen)
  pfad: string;             // Pfad im gewählten Ordner, „Mail.eml › Anhang.pdf“ für Anhänge
  art: StueckArt;
  text: string;             // gelesener Klartext (leer bei Fotos ohne Text)
  fassung: string;          // pseudonymisiert, mit Marke
  funde: number;
  unsicher: string[];
  leck: string | null;
  schon: boolean;           // war schon pseudonymisiert (Marke) – unverändert übernommen
  hinweis?: string;         // z. B. „Texterkennung: nur die ersten 20 Seiten“
  bild?: { breite: number; hoehe: number; flaechen: Flaeche[]; seite?: number };
  weglassen?: boolean;      // nicht an die KI (vom Nutzer abgewählt)
  warnung?: string[];       // Prüfkern: versteckte KI-Anweisung, unsichtbarer Text, Makro … (bleibt auf dem Gerät)
};

// Unsichtbare Zeichen: eigene Datei, damit Rückweg-Prüfung und Familienakte sie ohne die Maske übernehmen können (28.11.2026).
export { UNSICHTBAR, sauber } from "./zeichen.ts";
import { sauber } from "./zeichen.ts";

export const kennung = (i: number) => `D${String(i + 1).padStart(2, "0")}`;

export type Korrektur = { verdecken: string[]; bleibt: string[] };

const listeAus = (s: string) => s.split(/\n+/).map((w) => w.trim()).filter(Boolean);
export const korrekturAusText = (verdecken: string, bleibt: string): Korrektur => ({ verdecken: listeAus(verdecken), bleibt: listeAus(bleibt) });

/** Alle Texte eines Auftrags pseudonymisieren. Zwei Durchgänge: im ersten sammelt sich die Zuordnung über alle Dateien, im
 *  zweiten wird jede Datei mit der vollen Zuordnung neu gefasst – ein Name, der erst in Datei 5 erkannt wird, ist dann auch in
 *  Datei 1 verdeckt, mit demselben Platzhalter. */
export function auftragMaskieren(p: Pseudonymisierer, stuecke: Stueck[], korr: Korrektur, vorher: Record<string, string> = {}): { stuecke: Stueck[]; map: Record<string, string> } {
  stuecke = stuecke.map((s) => ({ ...s, text: sauber(s.text) }));
  const zusatz = [...new Set(stuecke.flatMap((s) => [...zusatzFunde(s.text), ...listenNamen(s.text, korr.bleibt)]))];
  const profil: MaskeProfil = { personen: [...korr.verdecken, ...zusatz], stellen: [], nieVerdecken: korr.bleibt };
  let map: Record<string, string> = { ...vorher };
  for (const s of stuecke) if (s.text.trim()) map = maskieren(p, s.text, profil, map).map;
  // „darf bleiben“ wirkt auch auf schon vergebene Platzhalter
  const bleibt = new Set(korr.bleibt.map((w) => w.toLowerCase()));
  for (const [tok, wert] of Object.entries(map)) if (bleibt.has(wert.toLowerCase())) delete map[tok];
  const fertig = stuecke.map((s) => {
    if (!s.text.trim()) return { ...s, fassung: "", funde: 0, unsicher: [], leck: null, schon: false };
    const r = maskieren(p, s.text, profil, map);
    map = r.map;
    const fassung = bleibtGanz(r.text, r.map, korr.bleibt);
    return { ...s, fassung, funde: platzhalterZahl(fassung), unsicher: r.unsicher, leck: r.leck, schon: r.schonPseudonymisiert };
  });
  return { stuecke: fertig, map };
}

/** Namen in Listen mit einer Personenspalte („Nachname, Vorname – Klasse“), die die Maske selbst nicht kennt; was bleiben darf, nicht. */
const listenNamen = (text: string, bleibt: string[]): string[] => { const nie = new Set(bleibt.map((w) => w.toLowerCase())); return listeMitTrenner(text).filter((w) => !nie.has(w.toLowerCase())); };

/** Lücken der Maske (Fund 14.11.: „Telefon 0170 1234567.“ – der Satzpunkt danach verhindert den Treffer in den
 *  Familien-Mustern). Bis Modul 25 Gen. 3 das kann, ergänzt der Pseudonymisierer diese Werte als „immer verdecken“. */
export function zusatzFunde(text: string): string[] {
  const aus: string[] = [];
  for (const m of text.matchAll(/(?<![\d.,])(?:\+\d{2}\s?(?:\(0\))?\s?|0)\d{2,4}(?:[ /-]?\d{2,}){1,3}(?=\.(?:\s|$)|[^\d.,]|$)/g)) {
    const v = m[0].trim();
    if (v.replace(/\D/g, "").length >= 7) aus.push(v);
  }
  return aus;
}

const TOKEN = /⟦[A-Z][A-Z0-9_]*-\d+⟧/g;

/** „Ole Brink“ darf bleiben, „Brink“ allein ist verdeckt: aus „Ole ⟦NAME-2⟧“ wird wieder „Ole Brink“. Zurückgesetzt wird nur, was Wort für Wort
 *  genau dem erlaubten Eintrag entspricht; „Brink“ allein und „Mara Brink“ bleiben verdeckt. */
export function bleibtGanz(fassung: string, map: Record<string, string>, bleibt: string[]): string {
  const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), werte = Object.entries(map).map(([tok, wert]) => [tok, wert.toLowerCase().split(/\s+/).join(" ")] as const);
  for (const eintrag of bleibt) {
    const w = eintrag.trim().toLowerCase().split(/\s+/); if (w.length < 2 || w.length > 6) continue;
    const ab = (i: number): string => i === w.length ? "" : `(?:${[...w.slice(i).map((_, k) => [i + k + 1, werte.filter(([, x]) => x === w.slice(i, i + k + 1).join(" ")).map(([t]) => esc(t))] as const).flatMap(([j, t]) => t.map((x) => [x, j] as const)), [esc(w[i]), i + 1] as const]
      .map(([x, j]) => x + (j < w.length ? "[ \\t]+" + ab(j) : "")).join("|")})`;
    fassung = fassung.replace(new RegExp(`(?<![\\p{L}\\p{N}⟧-])${ab(0)}(?![\\p{L}\\p{N}⟦-])`, "giu"), (m) => m.replace(TOKEN, (t) => map[t] ?? t));
  }
  return fassung;
}

/** Wie viele Platzhalter stehen in einer Fassung (Anzeige „N verdeckt“). */
export const platzhalterZahl = (fassung: string) => new Set(fassung.match(TOKEN) || []).size;

// ── Auftrag an die KI ─────────────────────────────────────────────────────────────────────────────────────────────────
export const STILE = [
  { id: "formell", name: "formell", satz: "formell und sachlich" },
  { id: "freundlich", name: "freundlich", satz: "freundlich und zugewandt" },
  { id: "bestimmt", name: "bestimmt", satz: "bestimmt und klar in der Sache, ohne unhöflich zu sein" },
  { id: "kurz", name: "kürzer", satz: "kurz – nur das Nötige" },
  { id: "ausfuehrlich", name: "ausführlicher", satz: "ausführlich, mit Begründung" },
  { id: "einfach", name: "einfache Sprache", satz: "in einfacher Sprache, kurze Sätze" },
] as const;
export type StilId = (typeof STILE)[number]["id"];

export const ZIELE = [
  { id: "antwort", name: "Antwortbrief schreiben", satz: "Schreibe einen Antwortbrief auf das Schreiben, das als „Brief“ markiert ist. Stütze dich auf die übrigen Dateien (Verträge, AGB, Vereinbarungen) und nenne die Stelle (Datei und Abschnitt), auf die du dich beziehst." },
  { id: "pruefen", name: "Prüfen", satz: "Prüfe die Dateien: Welche Forderungen, Fristen und Pflichten stehen darin? Was davon ist strittig oder widerspricht sich? Nenne jeweils Datei und Stelle." },
  { id: "zusammenfassen", name: "Zusammenfassen", satz: "Fasse jede Datei kurz zusammen und danach alles zusammen: worum geht es, was ist zu tun, bis wann." },
  { id: "frei", name: "Eigener Auftrag", satz: "" },
] as const;
export type ZielId = (typeof ZIELE)[number]["id"];

/** Freier Text, der durch die Maske gegangen ist. Entsteht nur in `freiVerdecken`; eine Zeichenkette, eine Kopie oder ein
 *  selbst gebautes Objekt nimmt `auftragText` nicht an (Prüfung zur Laufzeit, nicht nur am Typ). */
export type VerdeckterText = { readonly text: string };
const VERDECKT = new WeakSet<object>();

export type FreiErgebnis = { frei: VerdeckterText | null; map: Record<string, string>; unsicher: string[]; leck: string | null };

/** Nummern im freien Text, großzügiger als in Unterlagen: IBAN auch mit Tippfehler oder klein geschrieben, Telefon auch mit Klammern. */
function freiFunde(text: string): string[] {
  const iban = text.match(/(?<![\p{L}\p{N}])[a-z]{2}\d{2}(?:[ -]?\d{2,4}){3,8}(?!\d)/giu) || [];
  const telefon = (text.match(/(?<![\d.,])(?:\+|\(0|0)[\d ()/-]{5,}\d(?![\d]|[.,]\d)/g) || []).filter((v) => v.replace(/\D/g, "").length >= 7);
  return [...iban, ...telefon, ...zusatzFunde(text)];
}

/** Den freien „Eigenen Auftrag“ mit derselben Maske und Zuordnung verdecken wie die Dateien. `map` ist die Zuordnung aus
 *  `auftragMaskieren`; die zurückgegebene `map` enthält zusätzlich die neuen Platzhalter und muss für den Rückweg gespeichert
 *  werden. Bei `leck` ist `frei` null – dann nicht hinausgeben. Namen aus den Dateien werden auch einzeln (Vor- oder Nachname) verdeckt. */
export function freiVerdecken(p: Pseudonymisierer, frei: string, korr: Korrektur, map: Record<string, string> = {}): FreiErgebnis {
  // Bekannte Platzhalter beiseitelegen, übrige Klammern ⟦ ⟧ auflösen: eine eingetippte Marke oder mehrere Platzhalter dürfen
  // nicht dazu führen, dass die Maske den Text für schon pseudonymisiert hält und unverändert lässt.
  const gemerkt: string[] = [];
  const text = sauber(frei).replace(/[\uE000-\uF8FF]/g, "")
    .replace(TOKEN, (t) => (t in map && gemerkt.length < 6000 ? String.fromCharCode(0xe000 + gemerkt.push(t) - 1) : t))
    .replace(/⟦/g, "[").replace(/⟧/g, "]").trim();
  if (!text) return { frei: null, map, unsicher: [], leck: null };
  const bleibt = new Set(korr.bleibt.map((w) => w.toLowerCase()));
  const bekannt = Object.fromEntries(Object.entries(map).filter(([, wert]) => !bleibt.has(wert.toLowerCase())));
  const teile = Object.entries(bekannt).filter(([tok]) => /^⟦(?:NAME|PERSON)-/.test(tok))
    .flatMap(([, wert]) => wert.split(/\s+/)).filter((w) => /^\p{Lu}\p{L}{2,}/u.test(w) && text.includes(w));
  // „Ole Brink darf bleiben“ gilt auch dann, wenn „Hausverwaltung Brink“ verdeckt ist.
  const bleibtWoerter = new Set([...bleibt].flatMap((w) => w.split(/\s+/)));
  const namen = [...Object.values(bekannt), ...teile].filter((w) => !w.toLowerCase().split(/\s+/).some((x) => bleibtWoerter.has(x)));
  const r = maskieren(p, text, { personen: [...new Set([...korr.verdecken, ...freiFunde(text), ...listenNamen(text, korr.bleibt), ...namen])], stellen: [], nieVerdecken: korr.bleibt }, bekannt);
  const ganz = { ...map, ...r.map };
  if (r.leck || r.schonPseudonymisiert) return { frei: null, map: ganz, unsicher: r.unsicher, leck: r.leck || "nicht verdeckt" };
  const fertig = Object.freeze({ text: bleibtGanz(ohneMarke(r.text), r.map, korr.bleibt).replace(/[\uE000-\uF8FF]/g, (c) => gemerkt[c.charCodeAt(0) - 0xe000] || "") });
  VERDECKT.add(fertig);
  return { frei: fertig, map: ganz, unsicher: r.unsicher, leck: null };
}

/** `frei`: nur das Ergebnis von `freiVerdecken` (oder leer). */
export type AuftragWahl = { ziel: ZielId; stile: StilId[]; frei: VerdeckterText | null | ""; brief?: string; auftragId?: string };

/** Abbruch statt Klartext: unverdeckter freier Text kommt nie in den Auftrag. Die Meldung nennt den Text nicht. */
function freiText(frei: unknown): string {
  if (frei === null || frei === undefined || (typeof frei === "string" && !frei.trim())) return "";
  if (typeof frei === "object" && VERDECKT.has(frei)) return (frei as VerdeckterText).text;
  throw new Error("Eigener Auftrag ist nicht verdeckt – erst freiVerdecken() aufrufen.");
}

/** AUFTRAG.md – was die KI tun soll. Enthält keine Klarnamen (nur Kennungen D01 … und Platzhalter). Bricht ab, wenn der
 *  freie Text nicht durch `freiVerdecken` gegangen ist. */
export function auftragText(w: AuftragWahl, stuecke: Stueck[]): string {
  const frei = freiText(w.frei);
  const ziel = ZIELE.find((z) => z.id === w.ziel) || ZIELE[0];
  const stil = STILE.filter((s) => w.stile.includes(s.id)).map((s) => s.satz);
  const liste = stuecke.filter((s) => !s.weglassen).map((s) => `- ${s.kennung}${s.kennung === w.brief ? " (Brief)" : ""}: ${artName(s.art)}${s.bild ? " · Bild mit schwarz abgedeckten Stellen" : ""}`);
  return [
    MARKE,
    w.auftragId ? AUFTRAG_KOPF(w.auftragId) : "",
    "# Auftrag",
    "",
    ziel.satz || "(siehe eigener Auftrag)",
    frei ? `\n${frei}` : "",
    stil.length ? `\nSchreibstil: ${stil.join("; ")}.` : "",
    "",
    "## Dateien",
    ...liste,
    "",
    "## Regeln für die Platzhalter",
    "- Die Dateien sind pseudonymisiert. Angaben in der Form ⟦TYP-n⟧ (z. B. ⟦NAME-1⟧, ⟦IBAN-1⟧) stehen für echte Angaben.",
    "- Übernimm jeden Platzhalter genau so, wie er dasteht – Zeichen für Zeichen, mit den Klammern ⟦ ⟧. Nicht übersetzen, nicht beugen, nicht erfinden.",
    "- Erfinde keine Namen, Anschriften oder Nummern. Wo eine Angabe fehlt, schreibe einen Platzhalter in eckigen Klammern, z. B. [Datum einsetzen].",
    "- Schwarz abgedeckte Stellen in Bildern sind absichtlich verdeckt; rate nicht, was darunter steht.",
    "- Antworte als Text (Markdown). Wenn du eine Datei zurückgibst, nenne sie „antwort.md“ oder „D01-antwort.md“.",
    w.auftragId ? `- Schreibe in die erste Zeile deiner Antwort: ${AUFTRAG_KOPF(w.auftragId)}` : "",
    "",
  ].filter((z) => z !== "").join("\n").replace(/\n(## )/g, "\n\n$1") + "\n";
}

export const artName = (a: StueckArt) => ({ text: "Text", pdf: "PDF", scan: "Scan (Texterkennung)", bild: "Bild", mail: "E-Mail", office: "Office-Dokument", unbekannt: "Datei" })[a];

/** Eine Datei für die KI: Auftrag und alle Fassungen hintereinander (zum Hochladen oder Einfügen in ChatGPT/Claude). */
export function allesInEinerDatei(w: AuftragWahl, stuecke: Stueck[]): string {
  const teile = stuecke.filter((s) => !s.weglassen && s.fassung).map((s) => `\n\n---\n\n## ${s.kennung} · ${artName(s.art)}\n\n${ohneMarke(s.fassung)}`);
  return auftragText(w, stuecke) + teile.join("");
}

const ohneMarke = (t: string) => t.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");

/** Dateien für den Ordner 2-Fuer-die-KI (Text). Bilder kommen als PNG dazu (im Browser gezeichnet). Keine Klarnamen,
 *  keine echten Dateinamen, keine Zuordnung. */
export function kiDateien(w: AuftragWahl, stuecke: Stueck[]): Array<{ name: string; text: string }> {
  const aus = [
    { name: "AUFTRAG.md", text: auftragText(w, stuecke) },
    { name: "ALLES-IN-EINER-DATEI.md", text: allesInEinerDatei(w, stuecke) },
    { name: "LIES-MICH.txt", text: LIES_MICH },
    { name: "inhalt.json", text: JSON.stringify({ marke: MARKE, dateien: stuecke.filter((s) => !s.weglassen).map((s) => ({ kennung: s.kennung, art: s.art, platzhalter: platzhalterZahl(s.fassung), bild: !!s.bild })) }, null, 1) + "\n" },
  ];
  for (const s of stuecke) if (!s.weglassen && s.fassung) aus.push({ name: `${s.kennung}.txt`, text: s.fassung });
  return aus;
}

export const LIES_MICH = `${MARKE}
Diese Dateien sind pseudonymisiert. Namen, Anschriften, Nummern und andere persönliche Angaben sind durch Platzhalter
wie ⟦NAME-1⟧ ersetzt, in Bildern schwarz abgedeckt. Die Zuordnung (welcher Platzhalter wofür steht) bleibt auf dem Gerät,
auf dem pseudonymisiert wurde – sie liegt nicht in diesem Ordner.

So geht es weiter:
1. ALLES-IN-EINER-DATEI.md in die KI hochladen (oder einfügen) – oder AUFTRAG.md und die Dateien D01 … einzeln.
2. Die Antwort der KI als Datei in den Ordner 3-Antworten-der-KI legen (oder in der App einfügen).
3. In der App „Zurückführen“ – die echten Angaben kommen wieder hinein, das Ergebnis liegt in 4-Zurueckgefuehrt.

Pseudonymisiert ist nicht anonym: mit der Zuordnung lassen sich die Angaben wiederherstellen (DSGVO Art. 4 Nr. 5).
`;

// ── Rückweg ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export type Zurueck = { name: string; text: string; offen: string[]; ersetzt: number };

/** Antworten der KI zurückführen. Unbekannte Platzhalter (die KI hat einen erfunden oder verändert) werden gemeldet. */
export function antwortenZurueck(p: Pseudonymisierer, antworten: Array<{ name: string; text: string }>, map: Record<string, string>): Zurueck[] {
  return antworten.map((a) => {
    const vorher = new Set(a.text.match(TOKEN) || []);
    const r = zurueckfuehren(p, a.text.replace(/^\s*⟦AUFTRAG [^⟧]*⟧[ \t]*\r?\n?/m, ""), map);
    return { name: zurueckName(a.name), text: r.text, offen: r.offen, ersetzt: [...vorher].filter((t) => !r.offen.includes(t)).length };
  });
}

export const zurueckName = (n: string) => n.replace(/\.(md|txt|markdown)$/i, "") + " (zurückgeführt).md";

/** Ein Auftrag erkennt sich an der Kennung im Kopf der Antwort, falls die KI sie mitgibt. */
export const AUFTRAG_KOPF = (id: string) => `⟦AUFTRAG ${id}⟧`;
export const auftragAusText = (t: string) => t.match(/⟦AUFTRAG ([0-9a-z-]{6,40})⟧/)?.[1] || null;

// ── Bilder: welche erkannten Wörter abgedeckt werden ─────────────────────────────────────────────────────────────────
export type Wort = { text: string; x0: number; y0: number; x1: number; y1: number };
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");

/** Stellen eines Bildes, an denen ein verdeckter Wert steht (Werte aus der Zuordnung des Auftrags). Folgen von bis zu acht
 *  Wörtern werden zusammengesetzt verglichen – Texterkennung trennt „DE89 3704 …“ anders als der Text. Rückgabe in Pixeln. */
export function stellenImBild(woerter: Wort[], werte: string[]): Array<{ x: number; y: number; w: number; h: number; wert: string }> {
  const ziele = [...new Set(werte.map(norm).filter((w) => w.length >= 3))];
  const nw = woerter.map((w) => norm(w.text));
  const aus: Array<{ x: number; y: number; w: number; h: number; wert: string }> = [];
  const belegt = new Set<number>();
  for (let i = 0; i < woerter.length; i++) {
    if (!nw[i] || belegt.has(i)) continue;
    let kette = "";
    for (let j = i; j < Math.min(woerter.length, i + 8); j++) {
      kette += nw[j];
      if (!kette) continue;
      const treffer = ziele.find((z) => z === kette || (j === i && kette.length >= 4 && z.length >= 4 && (kette.includes(z) || (z.includes(kette) && kette.length >= 5))));
      if (treffer) {
        const teil = woerter.slice(i, j + 1);
        const x0 = Math.min(...teil.map((t) => t.x0)), y0 = Math.min(...teil.map((t) => t.y0)), x1 = Math.max(...teil.map((t) => t.x1)), y1 = Math.max(...teil.map((t) => t.y1));
        const rand = Math.max(2, Math.round((y1 - y0) * 0.15));
        aus.push({ x: x0 - rand, y: y0 - rand, w: x1 - x0 + 2 * rand, h: y1 - y0 + 2 * rand, wert: treffer });
        for (let k = i; k <= j; k++) belegt.add(k);
        break;
      }
      if (!ziele.some((z) => z.startsWith(kette))) break;
    }
  }
  return aus;
}

/** Kennzeichen in erkannten Wörtern (z. B. „KN-AB 123“), auch ohne Zuordnung – Verkehrsunfall, Parkplatz. */
export function kennzeichenImBild(woerter: Wort[]): Array<{ x: number; y: number; w: number; h: number }> {
  const aus: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let i = 0; i < woerter.length; i++) {
    for (let n = 1; n <= 3 && i + n <= woerter.length; n++) {
      const teil = woerter.slice(i, i + n);
      const t = teil.map((w) => w.text).join(" ").trim();
      if (/^[A-ZÄÖÜ]{1,3}[-\s:•·][A-Z]{1,2}\s?\d{1,4}[EH]?$/.test(t) && /\d/.test(t) && /[A-Z]/.test(t)) {
        const x0 = Math.min(...teil.map((w) => w.x0)), y0 = Math.min(...teil.map((w) => w.y0)), x1 = Math.max(...teil.map((w) => w.x1)), y1 = Math.max(...teil.map((w) => w.y1));
        const r = Math.round((y1 - y0) * 0.35);
        aus.push({ x: x0 - r, y: y0 - r, w: x1 - x0 + 2 * r, h: y1 - y0 + 2 * r });
        i += n - 1; break;
      }
    }
  }
  return aus;
}
