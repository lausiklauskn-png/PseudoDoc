// Zwei Fassungen der Maske zusammen (0.2.3): die neuere aus der Familienakte (lib/maske-liste/: Nummern und Geburtstage in Tabellen, Listen) und die bisherige
// (lib/maske/, verdeckt auch Namen in Firmen). Beide lesen den Originaltext, verdeckt wird jede Stelle, die eine von beiden verdeckt – nacheinander nähme die erste der
// zweiten den Halt („Hausverwaltung Brink“ → „Hausverwaltung ⟦NAME-1⟧“). Beide Dateien byte-gleich mit Pin.
// „Darf bleiben“ kennt hier niemand: es wird erst danach zurückgesetzt (bleibtGanz in auftrag.ts), sonst gäbe „Otto“ auch „Otto Quendelin“ frei.

import { maskieren as bisher, MARKE, istPseudonymisiert, icdGruppe } from "../maske/maske.ts";
import { maskieren as neuer, leckSuchen } from "../maske-liste/maske.ts";
import type { Pseudonymisierer } from "../maske/ki-auftrag.ts";

export type Doppelt = { text: string; map: Record<string, string>; unsicher: string[]; leck: string | null; schonPseudonymisiert: boolean };
export type Vorab = { stellen: Stelle[]; werte: string[] };
const TOKEN = /⟦[A-Z][A-Z0-9_]*-\d+⟧/g, PLATZ = /[\uE000-\uF8FF]/g, WEG = "(verdeckt)";

const naechster = (map: Record<string, string>, art: string) => {
  let nr = 0;
  for (const k of Object.keys(map)) { const m = /^⟦([A-Z][A-Z0-9_]*)-(\d+)⟧$/.exec(k); if (m && m[1] === art) nr = Math.max(nr, Number(m[2])); }
  return `⟦${art}-${nr + 1}⟧`;
};

/** Hinter „Familienstand:“ schreibt die neuere Maske nur „(verdeckt)“, das käme nie zurück: der Wert bekommt einen Platzhalter. Findet er sich nicht, null. */
function verdecktMerken(vorher: string, text: string, map: Record<string, string>): { text: string; map: Record<string, string> } | null {
  if (!text.includes(WEG)) return { text, map };
  const alt = vorher.split("\n"), neu = text.split("\n"), m = { ...map };
  if (alt.length !== neu.length) return null;
  for (let i = 0; i < neu.length; i++) {
    let z = neu[i], ab = 0;
    for (let n = 0, p = 0; n < 50 && (p = z.indexOf(WEG, ab)) >= 0; n++) {
      const feld = (/[^:|;\t]*[:|;\t][ \t]*$/.exec(z.slice(0, p)) || [""])[0], start = feld ? alt[i].indexOf(feld) : -1, danach = z.slice(p + WEG.length);
      const ende = danach ? alt[i].lastIndexOf(danach) : alt[i].length;
      if (start < 0 || ende < start + feld.length) return null;
      const wert = alt[i].slice(start + feld.length, ende);
      if (wert === WEG) { ab = p + WEG.length; continue; }
      const tok = Object.keys(m).find((k) => k.startsWith("⟦ANGABE-") && m[k] === wert) || naechster(m, "ANGABE");
      m[tok] = wert; z = z.slice(0, p) + tok + danach; ab = p + tok.length;
    }
    neu[i] = z;
  }
  return { text: neu.join("\n"), map: m };
}

/** „Kundennummer: 4711882, Antwort bis Freitag“: die neuere Maske nimmt die ganze Zeile als Nummer. Läuft hinter dem Komma ein Satz weiter, wird nur die Nummer
 *  verdeckt; den Rest liest danach die bisherige Maske. */
function nurNummer(text: string, map: Record<string, string>, vorher: Record<string, string>): { text: string; map: Record<string, string> } {
  const m = { ...map };
  for (const [tok, wert] of Object.entries(map)) {
    const t = tok in vorher || !/^⟦(?:NUMMER|KONTO)-/.test(tok) ? null : /^([\p{L}\d./ -]*\d[\p{L}\d./-]*)(,\s+\p{L}+\s+\p{Ll}[^]*)$/u.exec(wert);
    if (!t) continue;
    const da = Object.keys(m).find((k) => k !== tok && m[k] === t[1]);
    if (da) delete m[tok]; else m[tok] = t[1];
    text = text.split(tok).join((da || tok) + t[2]);
  }
  return { text, map: m };
}

/** Was die neuere Maske in einem Text findet, für sich allein gerechnet (sie braucht je bekanntem Namen eigene Muster und würde sonst mit jeder Datei langsamer).
 *  Derselbe Wert bekommt denselben Platzhalter wie in `map`. */
export function vorab(p: Pseudonymisierer, text: string, personen: string[], map: Record<string, string>): { text: string; map: Record<string, string> } {
  const aus: string[] = [];
  for (const { kopf, zeilen } of abschnitte(text)) {
    const r = vorabStueck(p, [...kopf, ...zeilen].join("\n"), personen, map), z = r.text.split("\n");
    if (z.length !== kopf.length + zeilen.length) return vorabStueck(p, text, personen, map);   // nicht zuzuordnen: lieber langsam am Stück
    aus.push(...z.slice(kopf.length)); map = r.map;
  }
  return { text: aus.join("\n"), map };
}

const TRENNT = /[|\t;,]| [–-] |\S {2,}\S/, ZEILEN = 20;
/** Lange Texte in Abschnitten: die neuere Maske braucht für doppelt so viele Namen viermal so lange. Getrennt wird an Leerzeilen, sonst zwischen zwei Zeilen einer
 *  Tabelle; dann geht die Überschrift der Tabelle als `kopf` noch einmal mit. Die bisherige Maske liest danach den ganzen Text. */
export function abschnitte(text: string): Array<{ kopf: string[]; zeilen: string[] }> {
  const alle = text.split("\n"), aus: Array<{ kopf: string[]; zeilen: string[] }> = [];
  let ab = 0, kopf: string[] = [], tabelle = -1;   // tabelle = Zeile, in der die laufende Tabelle beginnt
  for (let i = 0; i < alle.length; i++) {
    if (!TRENNT.test(alle[i])) tabelle = -1; else if (tabelle < 0) tabelle = i;
    if (i + 1 - ab < ZEILEN || i + 1 >= alle.length) continue;
    const leer = !alle[i].trim(), mitten = tabelle >= 0 && i - tabelle > 2 && TRENNT.test(alle[i + 1]);
    if (!leer && !mitten) continue;
    aus.push({ kopf, zeilen: alle.slice(ab, i + 1) }); ab = i + 1; kopf = mitten ? alle.slice(Math.max(0, tabelle - 1), tabelle + 2) : [];
  }
  aus.push({ kopf, zeilen: alle.slice(ab) });
  return aus;
}

function vorabStueck(p: Pseudonymisierer, text: string, personen: string[], map: Record<string, string>): { text: string; map: Record<string, string> } {
  const n = neuer(p, text, { personen, stellen: [] }, Object.fromEntries(Object.keys(map).map((k) => [k, ""])));   // nur die Nummern der Platzhalter, keine Werte
  if (n.schonPseudonymisiert) return { text, map };
  const g = verdecktMerken(text, n.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ""), { ...n.map, ...map });
  if (!g) return { text, map };
  const r = nurNummer(g.text, g.map, map), da = new Map(Object.entries(map).map(([k, v]) => [v, k])), m = { ...map }, um = new Map<string, string>();
  for (const [k, v] of Object.entries(r.map)) if (!(k in map)) { const alt = da.get(v); if (alt) um.set(k, alt); else m[k] = v; }
  return { text: r.text.replace(TOKEN, (t) => um.get(t) ?? t), map: m };
}

/** Hinter einem Diagnose-Code nennt die bisherige Maske die Krankheitsgruppe („⟦ICD-1⟧ [Psyche]“). Die geht die KI nichts an und bliebe auf dem Rückweg im Text stehen: weg damit. */
const ohneGruppe = (t: string, map: Record<string, string>) => t.replace(/(⟦ICD-\d+⟧) \[([^\]\n]*)\]/g, (m, tok, g) => (map[tok] && icdGruppe(map[tok]) === g ? tok : m));

type Stelle = { ab: number; bis: number; art: string };
/** Welche Stellen des Originals eine Fassung verdeckt. null, wenn sie sich nicht Zeichen für Zeichen zurückführen lässt. */
function stellen(original: string, fassung: string, map: Record<string, string>): Stelle[] | null {
  const aus: Stelle[] = []; let pos = 0, letzte = 0;
  const fest = (t: string) => { const ok = original.startsWith(t, pos); pos += t.length; return ok; };
  for (const m of fassung.matchAll(TOKEN)) {
    const wert = map[m[0]];
    if (!fest(fassung.slice(letzte, m.index)) || wert === undefined || !original.startsWith(wert, pos)) return null;
    aus.push({ ab: pos, bis: pos + wert.length, art: m[0].slice(1, m[0].lastIndexOf("-")) }); pos += wert.length; letzte = m.index! + m[0].length;
  }
  return fest(fassung.slice(letzte)) && pos === original.length ? aus : null;
}

/** Beide Masken. `eigene` = von Hand Eingetragenes, `personen` = alles Bekannte. `fertig`: die Stellen aus dem ersten Durchgang. `teilweise`: der Text
 *  darf fertige Platzhalter enthalten und wird trotzdem verdeckt. */
export function doppeltMaskieren(p: Pseudonymisierer, text: string, eigene: string[], personen: string[], map: Record<string, string>, wahl: { fertig?: Vorab; teilweise?: boolean } = {}): Doppelt & { vorab: Vorab } {
  if (!wahl.teilweise && istPseudonymisiert(text)) return { text, map, unsicher: [], leck: null, schonPseudonymisiert: true, vorab: { stellen: [], werte: [] } };
  // Fertige Platzhalter gehen als je ein Zeichen durch, damit keine Maske sie für Text hält.
  const drin: string[] = [], wo = new Map<string, string>();
  const zu = (t: string) => t.replace(TOKEN, (x) => wo.get(x) ?? x), auf = (t: string) => t.replace(PLATZ, (c) => drin[c.charCodeAt(0) - 0xe000] ?? "");
  text = text.replace(PLATZ, "");
  if (wahl.teilweise) for (const [x] of text.matchAll(TOKEN)) if (!wo.has(x) && drin.length < 6000) wo.set(x, String.fromCharCode(0xe000 + drin.push(x) - 1));
  const o = zu(text);
  let vor = wahl.fertig;
  if (!vor) {
    const n = vorab(p, text, eigene, map), neu = Object.fromEntries(Object.entries(n.map).map(([k, v]) => [k, zu(v)])), st = stellen(o, zu(n.text), neu);
    // Die bisherige Maske einmal für sich, ohne alles schon Bekannte: „KN-AB 123“ ist sonst ein Name und eine Zahl statt eines Kennzeichens.
    const allein = bisher(p, o, { personen: eigene, stellen: [] }, {}), sa = stellen(o, ohneGruppe(allein.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ""), allein.map), allein.map);
    vor = { stellen: [...(st || []), ...(sa || [])], werte: st ? [] : Object.entries(neu).filter(([k, v]) => !(k in map) && v.length >= 3).map(([, v]) => v) };   // nicht zurückführbar: die Werte gehen als bekannte Namen in die bisherige Maske
  }
  let b = bisher(p, o, { personen: [...personen, ...vor.werte], stellen: [] }, map);
  const alt = stellen(o, ohneGruppe(b.text.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, ""), b.map), b.map);
  if (!alt) {   // nicht zurückführbar: dann allein die bisherige Maske, und was die neuere gefunden hat, geht als bekannter Wert hinein
    b = bisher(p, o, { personen: [...personen, ...vor.werte, ...vor.stellen.map((x) => o.slice(x.ab, x.bis)).filter((w) => w.trim().length >= 3)], stellen: [] }, map);
    const text1 = auf(ohneGruppe(b.text, b.map)), karte1 = Object.fromEntries(Object.entries(b.map).map(([k, v]) => [k, auf(v)]));
    return { text: text1, map: karte1, unsicher: b.unsicher.map(auf), leck: leckSuchen(text1, karte1), schonPseudonymisiert: false, vorab: vor };
  }
  const zusammen: Stelle[] = [];
  for (const x of [...alt, ...vor.stellen].sort((c, d) => c.ab - d.ab || d.bis - c.bis)) {
    const l = zusammen[zusammen.length - 1];
    if (l && x.ab < l.bis) { if (x.bis > l.bis) { if (x.bis - x.ab > l.bis - l.ab) l.art = x.art; l.bis = x.bis; } } else zusammen.push({ ...x });
  }
  const ganz = { ...b.map }, da = new Map(Object.entries(ganz).map(([k, v]) => [v, k])), hoch: Record<string, number> = {};
  for (const k of Object.keys(ganz)) { const m = /^⟦([A-Z][A-Z0-9_]*)-(\d+)⟧$/.exec(k); if (m) hoch[m[1]] = Math.max(hoch[m[1]] || 0, Number(m[2])); }
  let aus = "", letzte = 0;
  for (const x of zusammen) {
    const wert = o.slice(x.ab, x.bis); let tok = da.get(wert);
    if (!tok) { hoch[x.art] = (hoch[x.art] || 0) + 1; tok = `⟦${x.art}-${hoch[x.art]}⟧`; ganz[tok] = wert; da.set(wert, tok); }
    aus += o.slice(letzte, x.ab) + tok; letzte = x.bis;
  }
  const fertig = auf(aus + o.slice(letzte)), karte = Object.fromEntries(Object.entries(ganz).map(([k, v]) => [k, v.replace(PLATZ, (c) => map[auf(c)] ?? auf(c))]));   // nie ein Platzhalter im anderen
  // Modul 25 hält „Otto“ in „Ottomotor“ für ein Leck; gezählt wird nur, was als ganzes Wort dasteht.
  return { text: `${MARKE}\n${fertig}`, map: karte, unsicher: b.unsicher.map(auf), leck: leckSuchen(fertig, karte), schonPseudonymisiert: false, vorab: { stellen: zusammen, werte: vor.werte } };   // was hier verdeckt ist, bleibt es auch im zweiten Durchgang
}
