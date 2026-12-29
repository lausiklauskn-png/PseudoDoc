// Maske (Plan Pseudonymisieren, Stufe B; Klaus 14.11.2026 „Pseudo“-Knopf): die verbesserte Erkennung AUF Modul 25.
// Modul 25 (public/native/25_pseudonym.js) bleibt byte-1:1 aus Sage; was hier neu ist (deutsche Nummern mit Prüfziffer,
// Geburtsdatum, ICD-Code mit Gruppe, Marke gegen doppeltes Pseudonymisieren, Stellen dürfen bleiben), geht später als
// Modul 25 Gen. 3 nach Sage zurück. Reine Rechnung: KEIN Netz, kein DOM, kein Speicher – die Probe prüft das am Quelltext.

import { FAMILIEN_MUSTER, bekannteEinsetzen, type Pseudonymisierer } from "./ki-auftrag.ts";
import { istStopp, namenImText } from "./namensmuster.ts";

export const MARKE = "⟦PSEUDONYMISIERT v1⟧";
const TOKEN_G = /⟦[A-Z][A-Z0-9_]*-\d+⟧/g;

/** Schon pseudonymisiert? Marke am Anfang oder mindestens drei Platzhalter → nie ein zweites Mal verarbeiten. */
export function istPseudonymisiert(text: string): boolean {
  return text.trimStart().startsWith("⟦PSEUDONYMISIERT") || (text.match(TOKEN_G) || []).length >= 3;
}

/** 2.28.136: Kopfzeile und Platzhalter sind kein Nachweis, dass ein Text verdeckt ist – beides kann in einer fremden Unterlage stehen.
 *  Eigene Platzhalter sind nur die aus der mitgegebenen Zuordnung. Gegenprobe-Schalter `__maskeFremdAus`: alter Stand. */
const FREMD_AUS = () => !!(globalThis as { __maskeFremdAus?: boolean }).__maskeFremdAus;
const FIRMEN_MARKE = /^⟦F\d{1,4}⟧$/;
const EIGENER_KOPF = /^\s*⟦PSEUDONYMISIERT v\d+⟧[ \t]*\n?/;
/** Eckige Doppelklammern, die nicht zu einem eigenen Platzhalter gehören, werden runde Klammern; der Inhalt bleibt Text und wird
 *  danach ganz normal verdeckt. `firmen`: Merker ⟦F1⟧ aus `firmenSchuetzen` behalten – nur, wenn der Text vorher schon einmal hier war. */
const M13_AUS = () => !!(globalThis as { __maske13Aus?: boolean }).__maske13Aus; // Gegenprobe: Stand ohne Maske Teil 3
const EBNEN_AUS = () => !!(globalThis as { __ebnenAus?: boolean }).__ebnenAus; // Gegenprobe: Stand bis 2.28.135
const ZIFFERN = [0x660, 0x6f0, 0x7c0, 0x966]; // Ziffernreihen anderer Schriften
/** Zahlengruppen einer IBAN oder Telefonnummer mit mehreren Leerzeichen oder Tabulator dazwischen (wie im Datei-Organizer) – nur dort, Tabellenspalten bleiben Spalten. */
const GRUPPEN = /(?<![\p{L}\p{N}])[A-Z]{2}\d{2}(?:[ \t]{1,4}[A-Z0-9]{4}){3,7}(?:[ \t]{1,4}\d{1,3})?(?![\p{L}\p{N}])|(?<![\p{L}\p{N}.,])(?:\+\d{2}[ \t]{1,4}\d{2,5}|0\d{2,4})(?:[ \t]{1,4}\d{2,8}){1,4}(?![\p{L}\p{N}]|[.,]\d)/gu;
/** Gleiche Zeichen gleich schreiben: zerlegte Umlaute („u“ + Trema), breite Zeichen, Ligaturen („ﬁ“), Ziffern anderer Schriften, jede Art Leerzeichen und
 *  Bindestrich, am Zeilenende getrennte Wörter („Flieder-⏎weg“, nicht „Haupt-⏎und Nebenkosten“) – und alles Unsichtbare heraus (weiche Trenner, Format- und
 *  Steuerzeichen, Variantenwähler). Word, PDF und Newsletter setzen solche Zeichen auch ohne Absicht; ohne das erkennt kein Muster den Namen oder die Nummer.
 *  Verdecken, Leck-Prüfung und Schleuse sehen denselben Text. Ein Gedankenstrich im Satz und arabische Verbinder bleiben. */
export const ebnen = (t: string): string => (EBNEN_AUS() ? t : kurzerLeerraum(gleichZeichen(ohneUnsichtbares(t)).replace(/\r\n/g, "\n"))
  .replace(/(?<=\p{L})-[ \t]*\n[ \t]*(?=\p{Ll})(?!(?:und|oder|bzw|sowie|bis|noch)(?!\p{L}))/gu, "").replace(GRUPPEN, (m) => m.replace(/[ \t]+/g, " ")));
/** Leerraum über 200 Zeichen sagt nichts, kostete aber je Muster ein Vielfaches („Kunde“ + 100 000 Leerzeichen: 7 s): Zeilen bleiben Zeilen, der Rest wird kurz. */
function kurzerLeerraum(t: string): string { return LECK_TEILE_AUS() || (globalThis as { __maske16Aus?: boolean }).__maske16Aus ? t : t.replace(/\s{200,}/g, (m) => (m.includes("\n") ? "\n\n\n" : m.slice(0, 60))); }
/** Schritt 1: Unsichtbares heraus, zerlegte Umlaute und Ligaturen zusammen. Das bleibt auch im Text, der hinausgeht. */
/** Eine Zeichenklasse, keine Auswahl: überlappende Zweige liefen sich bei langen Ketten fest. */
const UNSICHTBAR = "(?:(?![\\u0600-\\u0605\\u06dd])[\\p{Cf}\\p{Default_Ignorable_Code_Point}\\u0000-\\u0008\\u000e-\\u001f\\u007f-\\u0084\\u0086-\\u009f])+";
const LECK_TEILE_AUS = () => !!(globalThis as { __leckTeileAus?: boolean }).__leckTeileAus; // Gegenprobe: Stand 2.28.136
const KETTE_RE = new RegExp(UNSICHTBAR, "gu");
/** „Mara|Testfeld“, „Telefon|0170 …“, „2026|Testfeld“ – nie in einer Mail-Adresse, nie vor einem kleinen Wort („Winter|reifen“). Jede Kette wird genau
 *  einmal angesehen: ein Blick zurück im Muster griffe in jeder ihrer Stellen neu (U+034F ist selbst ein Kombinationszeichen – 8000 Zeichen, 3 s). */
function ketteTrennt(kette: string, ab: number, text: string): string {
  const vor = text.slice(Math.max(0, ab - 2), ab), nach = text.slice(ab + kette.length, ab + kette.length + 256);
  const grenze = /[\p{Ll}\p{M}]$/u.test(vor) ? /^(?:\p{Lu}\p{M}*[\p{Ll}.]|\p{Nd}{2})/u.test(nach) : /\p{Nd}$/u.test(vor) && /^\p{Lu}\p{M}*\p{Ll}/u.test(nach);
  return grenze && !/^[^\s@]*@/.test(nach) ? " " : kette; // was hier bleibt, fällt gleich danach weg
}
/** Weiches Trennzeichen oder ein anderes unsichtbares Zeichen neben einem Namen der Akte trennt zwei Wörter – fiele es nur weg, klebten sie zusammen („TestfeldProbewald“). */
function namenTrennen(text: string, werte: string[]): string {
  if (LECK_TEILE_AUS() || EBNEN_AUS() || !new RegExp(UNSICHTBAR, "u").test(text)) return text;
  const teile = new Set(werte.flatMap((w) => ebnen(w).split(/[\s,-]+/)).filter((w) => w.length >= 3 && /^\p{L}+$/u.test(w)).map((w) => w.toLocaleLowerCase("de")));
  // jede Kette einmal, nach ihren Nachbarn gefragt: manche unsichtbaren Zeichen (U+3164, U+115F …) zählen selbst als Buchstabe
  return text.replace(KETTE_RE, (kette, ab: number, ganz: string) => {
    const nach = ganz.slice(ab + kette.length, ab + kette.length + 256), danach = /^\p{L}{3,}/u.exec(nach)?.[0].replace(KETTE_RE, "") || "", davor = (/\p{L}{3,}$/u.exec(ganz.slice(Math.max(0, ab - 60), ab))?.[0] || "").split(KETTE_RE).pop() || "";
    const trennt = /^\p{Lu}/u.test(danach) && davor.length >= 3 && danach.length >= 3 && (teile.has(davor.toLocaleLowerCase("de")) || teile.has(danach.toLocaleLowerCase("de"))) && !/^[^\s@]*@/.test(nach); // „Winter­reifen“ ist nur getrennt
    return trennt ? " " : kette;
  });
}
const ohneUnsichtbares = (t: string) => (LECK_TEILE_AUS() ? t : t.replace(KETTE_RE, ketteTrennt)).normalize("NFC").replace(/[\ufb00-\ufb06\u{1d400}-\u{1d7ff}]/gu, (c) => c.normalize("NFKC"))
  .replace(/\u00ad[\p{Zs}\t]*(?:\r?\n|[\r\u0085\u2028\u2029])[\p{Zs}\t]*(?=[\p{Ll}\d])/gu, "")
  .replace(/(?![\u0600-\u0605\u06dd])(?:\p{Cf}|\p{Default_Ignorable_Code_Point}|[\u0000-\u0008\u000e-\u001f\u007f-\u0084\u0086-\u009f])(?!(?<=[\u200c\u200d])\p{Script=Arabic})/gu, "");
/** Schritt 2, nur für die Erkennung und Zeichen für Zeichen (gleiche Länge): jede Art Leerzeichen, Bindestrich, Zeilenwechsel, breite und fremde Ziffern. */
const gleichZeichen = (t: string) => t.replace(/[\uff01-\uff5e]/g, (c) => c.normalize("NFKC"))
  .replace(/[\u0660-\u0669\u06f0-\u06f9\u07c0-\u07c9\u0966-\u096f]/g, (c) => { const n = c.charCodeAt(0); return String(n - ZIFFERN.find((z) => n >= z && n < z + 10)!); })
  .replace(/\p{Zs}/gu, " ").replace(/\r(?!\n)|[\u000b\u0085\u2028\u2029]/g, "\n")
  .replace(/[\u2010\u2011\u2012\u2212\ufe63]|(?<=[\p{L}\d])[\u2013-\u2015](?=[\p{L}\d])|(?<=\d ?)\u2013(?= ?\d)/gu, "-");
export const werteEbnen = (map: Record<string, string>) => Object.fromEntries(Object.entries(map).map(([k, v]) => [k, typeof v === "string" ? ebnen(v) : v]));
const KETTE_GANZ = new RegExp(`^${UNSICHTBAR}$`, "u");
const STUECK_RE = new RegExp(`${UNSICHTBAR}|(?!${UNSICHTBAR})[^](?:(?!${UNSICHTBAR})\\p{M})*`, "gu");
const TRENN_ENDE = /^[\p{Zs}\t]*(?:\r?\n|[\r\u0085\u2028\u2029])[\p{Zs}\t]*(?=[\p{Ll}\d])/u;
/** Zu jedem Zeichen von `ohneUnsichtbares(roh)` sein Stück im Original – damit eine verdeckte Angabe samt unsichtbarer Zeichen darin zurückkommt. Geht die
 *  Zuordnung an einer Stelle nicht auf, null: dann gilt der bereinigte Text. */
function urStellen(roh: string, rein: string): { von: number[]; bis: number[] } | null {
  const von: number[] = [], bis: number[] = []; let q = 0, weg = 0, trenner = false;
  for (const m of roh.matchAll(STUECK_RE)) {
    const c = m[0], i = m.index!, kette = KETTE_GANZ.test(c);
    if (i < weg) continue;
    if (trenner && !kette) { trenner = false; const ende = TRENN_ENDE.exec(roh.slice(i, i + 200)); if (ende) { weg = i + ende[0].length; continue; } } // „Test<U+00AD>⏎feld“
    // eine Kette blieb stehen, wurde ein Leerzeichen (ketteTrennt, namenTrennen) oder fiel weg
    const danach = roh[i + c.length], neu = kette ? (rein.startsWith(c, q) ? c : rein[q] === " " && danach !== undefined && danach !== " " ? " " : "") : c.normalize("NFC").replace(/[\ufb00-\ufb06\u{1d400}-\u{1d7ff}]/gu, (x) => x.normalize("NFKC"));
    if (kette) trenner = neu === "" && c.endsWith("\u00ad");
    if (!rein.startsWith(neu, q)) return null;
    for (let k = 0; k < neu.length; k++) { von.push(i); bis.push(i + c.length); }
    q += neu.length;
  }
  return q === rein.length ? { von, bis } : null;
}
/** Verdeckt wird der geebnete Text – hinaus geht der übrige Text mit seinen eigenen Zeichen (geschützte Leerzeichen, Bindestriche, Zeilenwechsel), und die Zuordnung
 *  merkt sich jede neue Angabe, wie sie dastand, auch mit unsichtbaren Zeichen darin: der Rückweg ergibt den Ausgangstext. Unsichtbares AUSSERHALB verdeckter
 *  Angaben bleibt draußen (Schutz vor versteckten Anweisungen, gewollt). Lässt sich eine Stelle nicht sicher zuordnen, bleibt der geebnete Text stehen
 *  (nie umgekehrt). `verdeckt` ist das Ergebnis aus `ebnen(roh)`, `alt` die Zuordnung vorher. */
function wieImOriginal(roh: string, verdeckt: string, neu: Record<string, string>, alt: Record<string, string>, urtext = roh): { text: string; map: Record<string, string> } {
  const map = { ...neu, ...alt }, normal = { text: verdeckt, map };
  if (EBNEN_AUS() || (globalThis as { __originalAus?: boolean }).__originalAus) return normal;
  const rein = ohneUnsichtbares(roh), flach = gleichZeichen(rein);
  const anders = urtext !== rein && !LECK_TEILE_AUS();
  if (rein.length !== flach.length || (ebnen(roh) === rein && !anders)) return normal;
  const ur = anders ? urStellen(urtext, rein) : null, original = (a: number, b: number) => (ur && b > a ? urtext.slice(ur.von[a], ur.bis[b - 1]) : rein.slice(a, b));
  const kopf = verdeckt.startsWith(`${MARKE}\n`) ? `${MARKE}\n` : "", teile = verdeckt.slice(kopf.length).split(/(⟦[^⟦⟧\n]*⟧(?:(?<=⟦ICD-\d+⟧) \[[^\]\n]*\])?)/);
  const luecke = /[-\s]/, gleich = (a: string, b: string | undefined) => a === b || (b !== undefined && a.toLowerCase() === b.toLowerCase());
  const ohneNr = (t: string) => t.replace(/⟦([A-Z]+)-\d+⟧/g, "⟦$1⟧").replace(/\s/g, "");
  let aus = "", pos = 0; const gemerkt = new Set<string>();
  /** Passt `w` ab `ab` (Lücken im Original übersprungen)? Ende oder -1. */
  const passt = (w: string, ab: number) => { let q = ab; for (const c of w.split("")) { if (/\s/.test(c)) { if (!/\s/.test(flach[q] ?? "")) return -1; q++; continue; } while (!gleich(c, flach[q]) && q < flach.length && luecke.test(flach[q])) q++; if (!gleich(c, flach[q])) return -1; q++; } return q; };
  for (let n = 0; n < teile.length; n++) {
    const t = teile[n];
    if (n % 2) {
      if (flach.startsWith(t, pos)) { aus += t; pos += t.length; continue; } // stand schon so da
      const tok = t.replace(/ \[[^\]]*\]$/, ""), wert = neu[tok], folgt = teile[n + 1] || "", ende0 = n + 2 >= teile.length && !folgt;
      const beginnt = (q: number) => (folgt ? passt(folgt.slice(0, 12), q) >= 0 : ende0 ? q === flach.length : true);
      let ende = typeof wert === "string" ? passt(wert, pos) : -1; const ganz = ende >= 0;
      if (ganz && !beginnt(ende) && /^['’]?s/i.test(flach.slice(ende, ende + 2))) ende += /^['’]/.test(flach[ende]) ? 2 : 1;
      if (ende < 0 || !beginnt(ende)) { if (!folgt && !ende0) return normal; ende = -1; for (let q = pos + 1; q <= Math.min(flach.length, pos + 200); q++) if (beginnt(q)) { ende = q; break; } if (ende < 0) return normal; }
      let marke = tok; const bis = ganz ? passt(wert, pos) : -1, geebnet = bis >= 0 ? gleichZeichen(rein.slice(pos, bis)) : "", stueck = bis >= 0 ? original(pos, bis) : "";
      if (bis >= 0 && geebnet.replace(/[-\s]/g, "") === wert.replace(/[-\s]/g, "")) {
        if (!(tok in alt) && !gemerkt.has(tok)) map[tok] = stueck;
        // Dieselbe Nummer in zwei Schreibweisen: eigener Platzhalter, damit beide Stellen richtig zurückkommen. Namen behalten einen – sonst hielte die KI eine Person für zwei.
        else if (map[tok] !== stueck && !/^⟦(?:NAME|PERSON|ICH|FAMILIE|KONTAKT|STELLE)-/.test(tok)) {
          const art = tok.slice(1, tok.lastIndexOf("-"));
          marke = Object.keys(map).find((k) => k.startsWith(`⟦${art}-`) && map[k] === stueck) ?? naechsterToken(map, art); map[marke] = stueck; gemerkt.add(marke);
        }
      }
      gemerkt.add(tok); aus += t.replace(tok, () => marke); pos = ende; continue;
    }
    for (const c of t.split("")) {
      while (c !== flach[pos] && pos < flach.length && luecke.test(flach[pos]) && !gleich(c, flach[pos])) aus += rein[pos++];
      const da = flach[pos];
      if (gleich(c, da)) { aus += rein[pos++]; continue; }
      if ((c === "(" && da === "⟦") || (c === ")" && da === "⟧")) { aus += c; pos++; continue; }
      if ((c === "(" && flach.startsWith("[[", pos)) || (c === ")" && flach.startsWith("]]", pos))) { aus += c; pos += 2; continue; }
      return normal;
    }
  }
  while (pos < flach.length && luecke.test(flach[pos])) aus += rein[pos++];
  if (pos !== flach.length || ohneNr(ebnen(kopf + aus)) !== ohneNr(ebnen(verdeckt))) return normal;
  return { text: kopf + aus, map };
}
export function fremdeEntschaerfen(text: string, map: Record<string, string> = {}, firmen = false): { text: string; fremd: number; eigene: number } {
  text = ebnen(text);
  if (FREMD_AUS()) return { text, fremd: 0, eigene: 0 };
  let fremd = 0, eigene = 0;
  const neu = text.replace(EIGENER_KOPF, "")
    .replace(/⟦[^⟦⟧\n]*⟧|[⟦⟧]/g, (m) => {
      if (Object.prototype.hasOwnProperty.call(map, m)) { eigene++; return m; }
      if (firmen && FIRMEN_MARKE.test(m)) return m;
      fremd++;
      return m === "⟦" ? "(" : m === "⟧" ? ")" : `(${m.slice(1, -1)})`;
    })
    .replace(/\[\[([A-Z][A-Z0-9_]*_\d+)\]\]/g, (m, a) => { fremd++; return `(${a})`; }); // Schreibweise der ersten Generation (Modul 25 liest sie noch)
  return { text: neu, fremd, eigene };
}
/** Arten, die diese Maske, das Profil und Modul 25 vergeben. Alles andere in ⟦…⟧ ist für die Leck-Prüfung gewöhnlicher Text. */
const PLATZHALTER_ARTEN = "ADRESSE|AKTENZEICHEN|AUSWEIS|BETRAG|BLZ|DATUM|FAMILIE|FEST|FIRMA|GEBURT|GEBURTSDATUM|GEBURTSORT|IBAN|ICD|ICH|KARTE|KENNZEICHEN|KONTAKT|KONTO|KVNR|MAIL|NAME|NAMENSVORSCHLAG|NUMMER|ORT|PERSON|RECHNUNG|RVNR|SCHLUESSEL|STELLE|STEUERID|TELEFON|USTID";
const BEKANNT_G = new RegExp(`⟦(?:(?:${PLATZHALTER_ARTEN})-\\d{1,6}|FEST|F\\d{1,4}|PSEUDONYMISIERT v\\d+)⟧`, "g");
const FREMDE_ART = new RegExp(`⟦(?!(?:${PLATZHALTER_ARTEN})-)[A-Z][A-Z0-9_]*-\\d+⟧`);
/** Für Leck-Prüfungen: bekannte Platzhalter weg, übrige Klammern zählen als Text (sonst wäre alles in ⟦…⟧ unsichtbar). */
const ohnePlatzhalter = (text: string) => (FREMD_AUS() ? text : text.replace(BEKANNT_G, " ").replace(/[⟦⟧]/g, " "));
/** Letzte Sicherung vor dem Senden, ohne Profil und ohne Zuordnung: ein Platzhalter einer Art, die es hier nicht gibt, oder eine
 *  Nummer mit stimmender Prüfziffer (IBAN, Steuer-ID, Krankenversicherten-, Rentenversicherungsnummer) – beides verdeckt die Maske immer. */
export function unverdecktZeichen(text: string): string | null {
  if (FREMD_AUS()) return null;
  text = ebnen(text);
  const fremd = text.match(FREMDE_ART); if (fremd) return fremd[0];
  for (const m of text.matchAll(/(?<![A-Za-z0-9])[A-Z]{2}\d{2}(?:[ \t]?[A-Z0-9]){11,30}(?![A-Za-z0-9])/g)) if (istIban(m[0])) return m[0];
  for (const m of text.matchAll(KARTE_RE)) if (istKartenNr(m[0])) return m[0];
  for (const [re, test] of [[/(?<!\d)[1-9]\d(?:[ /]?\d{3}){3}(?!\d)/g, istSteuerId], [/(?<![A-Za-z0-9])[A-Z]\d{9}(?!\d)/g, istKvnr], [/(?<!\d)\d{8}[A-Z]\d{3}(?!\d)/g, istRvnr]] as Array<[RegExp, (v: string) => boolean]>)
    for (const m of text.matchAll(re)) if (test(m[0])) return m[0];
  return null;
}
/** IBAN mit stimmender Prüfsumme (Rest 1 nach ISO 7064). */
function istIban(roh: string): boolean {
  const w = roh.replace(/\s/g, ""); if (w.length < 15 || w.length > 34) return false;
  let rest = 0;
  for (const z of w.slice(4) + w.slice(0, 4)) for (const c of /\d/.test(z) ? z : String(z.charCodeAt(0) - 55)) rest = (rest * 10 + Number(c)) % 97;
  return rest === 1;
}

// ── Prüfziffern (Verfahren öffentlich beschrieben: BZSt, GKV-Spitzenverband, DRV, BSI TR-03127) ─────────────────
const ziff = (s: string) => s.split("").map(Number);
const quer = (n: number) => String(n).split("").reduce((a, c) => a + Number(c), 0);
const buchstabeZahl = (c: string) => String(c.toUpperCase().charCodeAt(0) - 64).padStart(2, "0");

/** Steuer-Identifikationsnummer: 11 Ziffern, erste ≠ 0, ISO 7064 MOD 11,10. */
export function istSteuerId(roh: string): boolean {
  const s = roh.replace(/[\s/]/g, "");
  if (!/^[1-9]\d{10}$/.test(s)) return false;
  let produkt = 10;
  for (const d of ziff(s.slice(0, 10))) { let summe = (d + produkt) % 10; if (summe === 0) summe = 10; produkt = (summe * 2) % 11; }
  const pruef = (11 - produkt) % 10;
  return pruef === Number(s[10]);
}

/** Krankenversichertennummer: Buchstabe + 8 Ziffern + Prüfziffer (Gewichte 1-2, Quersumme, mod 10). */
export function istKvnr(roh: string): boolean {
  const s = roh.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]\d{9}$/.test(s)) return false;
  const kette = buchstabeZahl(s[0]) + s.slice(1, 9);
  const summe = ziff(kette).reduce((a, d, i) => a + quer(d * (i % 2 === 0 ? 1 : 2)), 0);
  return summe % 10 === Number(s[9]);
}

/** Rentenversicherungsnummer: 2 Ziffern Bereich, 6 Geburtsdatum, Buchstabe, 2 Ziffern, Prüfziffer. */
export function istRvnr(roh: string): boolean {
  const s = roh.replace(/\s/g, "").toUpperCase();
  const m = s.match(/^(\d{2})(\d{6})([A-Z])(\d{2})(\d)$/);
  if (!m) return false;
  const tag = Number(m[2].slice(0, 2)), monat = Number(m[2].slice(2, 4));
  if (tag < 1 || tag > 31 || monat < 1 || monat > 12) return false;
  const kette = m[1] + m[2] + buchstabeZahl(m[3]) + m[4];
  const gew = [2, 1, 2, 5, 7, 1, 2, 1, 2, 1, 2, 1];
  const summe = ziff(kette).reduce((a, d, i) => a + quer(d * gew[i]), 0);
  return summe % 10 === Number(m[5]);
}

/** Personalausweis/Pass (ab 2010): 9 Zeichen + Prüfziffer, Gewichte 7-3-1, Buchstaben A=10 … Z=35. */
export function istAusweisNr(roh: string): boolean {
  const s = roh.replace(/\s/g, "").toUpperCase();
  if (!/^[CFGHJKLMNPRTVWXYZ0-9]{9}\d$/.test(s) || !/\d/.test(s.slice(0, 9))) return false;
  const wert = (c: string) => /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 55;
  const gew = [7, 3, 1];
  const summe = s.slice(0, 9).split("").reduce((a, c, i) => a + wert(c) * gew[i % 3], 0);
  return summe % 10 === Number(s[9]);
}

// ICD-10: Gruppe statt Code (Kapitel nach dem ersten Buchstaben, grob).
const ICD_GRUPPE: Record<string, string> = { A: "Infektion", B: "Infektion", C: "Neubildung", D: "Neubildung/Blut", E: "Stoffwechsel", F: "Psyche", G: "Nerven", H: "Auge/Ohr", I: "Kreislauf", J: "Atmung", K: "Verdauung", L: "Haut", M: "Muskel/Skelett", N: "Niere/Harnwege", O: "Schwangerschaft", P: "Neugeborene", Q: "Fehlbildung", R: "Symptom", S: "Verletzung", T: "Verletzung", Z: "Gesundheitsfaktor" };
export const icdGruppe = (code: string) => ICD_GRUPPE[code[0].toUpperCase()] || "Gesundheit";

export type Fund = { type: string; value: string };

// ── Texterkennung: Leerzeichen um Umlaute (Klaus 29.11.2026, Gerätetest: „M ä rchenweg 9b“ ging im Klartext hinaus) ──
/** Zieht Leerzeichen zusammen, die die Texterkennung um Umlaute setzt (beidseitig – „Haus über“ bleibt): „M ä rchenweg“ → „Märchenweg“, „Ä rmelweg“ → „Ärmelweg“.
 *  Nur einzelne Umlaute zwischen Buchstaben bzw. ein großer Umlaut vor einem kleingeschriebenen Wortrest – als eigenes Wort
 *  kommen sie im Deutschen nicht vor. */
export function ocrUmlauteZusammen(text: string): string {
  return text
    .replace(/(?<=\p{L}) ([äöüß]) (?=\p{Ll})/gu, "$1")
    .replace(/(?<![\p{L}\p{N}])([ÄÖÜ]) (?=\p{Ll}{2})/gu, "$1");
}

// Straße mit Hausnummer, tolerant: Hausnummer mit oder ohne Leerzeichen („Ärmelweg14“), Buchstabe dahinter („4b“, „4 b“),
// mehrere Wörter („Alte Gasse 3“), Umlaut am Wortanfang (\b in JavaScript kennt kein „Ä“).
const STRASSE_ALT_RE = /(?<![\p{L}\p{N}])(?:\p{Lu}[\p{L}.-]*[ -])*\p{Lu}[\p{Ll}.-]*(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)(?:\s?\d{1,4}(?:\s?[a-zA-Z](?![\p{L}]))?(?:\s?[-/]\s?\d{1,4}[a-zA-Z]?)?)(?![\p{L}\p{N}])/gu;
const STRASSE_RE = /(?<![\p{L}\p{N}])(?:\p{Lu}[\p{L}.]{0,30}[ -]){0,6}\p{Lu}[\p{Ll}.]{0,30}(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)(?:(?<!(?<!\p{L}|[AaIi]m )(?:Ein|Mehr)weg)|(?=[ \t]?\d{1,4}[ \t]?[a-zA-Z]?[^\p{L}\p{N}]{1,4}(?:D-)?\d{5}(?!\d)))(?:\s?\d{1,4}(?:\s?[a-zA-Z](?![\p{L}]))?(?:\s?[-/]\s?\d{1,4}[a-zA-Z]?|,(?!\d+[ \t]*(?:€|Euro|EUR|%|Prozent|Uhr|km|Kilometer|m|cm|Meter|qm|kg|Std|Stunden|Tage|Wochen|Monate|Jahre|Punkte)(?!\p{L})|00(?!\d)|(?<=(?:[Pp]ark|[Ss]tell|[Ss]itz|[Ll]iege|[Ss]teh|[Cc]amping)platz\s?\d{1,4},)\d{2}(?!\d))\d{1,3}[a-zA-Z]?(?!\d))?)(?![\p{L}\p{N}]|[.,](?!\d{5}[ \t]+\p{Lu})\d|[ \t]*(?:%|€|Euro|EUR|Uhr|Prozent|Stück|Tage|Wochen|Monate|Jahre)(?![\p{L}]))/gu; // „Stellplatz 20,00 EUR“, „Parkplatz 12 EUR“ sind Beträge „Fliederweg 17,24103 Kiel“ ist keiner · „Fliederweg 12,14“ sind zwei Hausnummern

// ── Kfz-Kennzeichen (Klaus 29.11.2026: „Kennzeichen: XY AB 1234 XY C 1932“ ging im Klartext hinaus) ──
// Deutsche Form: Ort 1–3 Buchstaben, 1–2 Buchstaben, 1–4 Ziffern, optional E (Elektro) oder H (Oldtimer).
const KZ = "[A-ZÄÖÜ]{1,3}[ -]?[A-Z]{1,2}[ -]?[1-9]\\d{0,3}[EH]?";
const KZ_KONTEXT_RE = new RegExp(`(?:Kfz-Kennzeichen|Kfz-Kennz\\.|amtl(?:iches|\\.)?\\s*Kennz(?:eichen|\\.)|Kennzeichen|Kennz\\.|Kfz)\\s*:?\\s*((?:${KZ}(?:\\s*(?:,|;|/|und|\\+)?\\s*)?)+)`, "gu");
// Ohne Feldwort nur mit deutlichem Trenner: „HH-SW 3065“ oder „HH SW 3065“ (beide Lücken).
const KZ_FREI_RE = /(?<![\p{L}\p{N}§.,-])([A-ZÄÖÜ]{1,3}(?:-\s?[A-Z]{1,2}\s?|\s[A-Z]{1,2}\s)[1-9]\d{0,3}[EH]?)(?![\p{L}\p{N}]|[.,]\d)/gu;
// Abkürzungen, die wie ein Kennzeichen-Ort aussehen („§ 37 SGB V 12“, „KW 12“, „DIN EN 1234“, „EUR AB 12“).
const KZ_NICHT = new Set("SGB BGB HGB ZPO STGB ESTG AO UWG GG VVG KW NR DIN EN ISO PLZ TEL FAX EUR USD CHF GBP MWST UST ABS ART NO IBAN BIC DE AT CH ST SEITE TOP".split(" "));
function istKennzeichen(v: string): boolean {
  const ort = v.match(/^[A-ZÄÖÜ]{1,3}/)?.[0] || "";
  return !KZ_NICHT.has(ort) && /\d/.test(v);
}
export function kennzeichenFunde(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(KZ_KONTEXT_RE)) {
    for (const k of m[1].match(new RegExp(KZ, "gu")) || []) if (istKennzeichen(k)) out.push(k.trim());
  }
  for (const m of text.matchAll(KZ_FREI_RE)) if (istKennzeichen(m[1])) out.push(m[1].trim());
  return [...new Set(out)];
}

/** Schalter nur für die Gegenprobe der Härtung 2.28.123 (alter Stand). */
const HAERTUNG_AUS = () => !!(globalThis as { __maskeHaertungAus?: boolean }).__maskeHaertungAus;
/** Schalter nur für die Gegenprobe der zweiten Härtung 2.28.123 (unabhängige Prüfung: Rückschritte 8/9, Lücken 7). */
const H2_AUS = () => HAERTUNG_AUS() || !!(globalThis as { __maske2Aus?: boolean }).__maske2Aus;

/** Schalter nur für die Gegenprobe der dritten Runde 2.28.123 (Prüfung Runde 2: zu viel verdeckt). */
const H3_AUS = () => H2_AUS() || !!(globalThis as { __maske3Aus?: boolean }).__maske3Aus;
/** Runde 3 der Prüfung (HS4 17.12.): nach der STELLE entscheiden – starker Zusammenhang verdeckt immer, ein Allerweltswort aber nur dort
 *  (nicht „im Winter“). Gegenprobe: Stand 65279e1. */
/** M6/DO (HS4 17.12. nachmittags): Gegenprobe Stand 52a7d71. */
/** Runde 4 der Prüfung (HS4 17.12.): im Zweifel verdecken – Gegenprobe Stand df5ce89. */
/** Runde 5 (Hinweise der Prüf-Sitzung zur Mechanik): Gegenprobe Stand 027b53c. */
/** Runde 6 (HS4): Gegenprobe Stand 97d399f. */
/** Runde 6 Nachtrag (G, H2-Rest): Gegenprobe Stand 566b22e. */
/** Runde 7 (letzte Bau-Runde, HS4): Gegenprobe Stand 0efcab7. */
const H8_AUS = () => H7C_AUS() || !!(globalThis as { __maske10Aus?: boolean }).__maske10Aus;
/** F1: feste Alltagsliste – Wörter, die auch nach Artikel gewöhnlich sind (Jahreszeiten, Eigenschaftswörter, Berufe/Tiere/Sachen). */
const ALLTAGS_FEST_ALT = new Set([..."sommer winter frühling herbst lange lang kurz klein groß gross alt neu jung stark schön sauer fröhlich still richter koch bauer schäfer fischer weber wagner schneider müller fuchs wolf hahn vogel fink engel kaiser könig berg stein".split(" ")]);
/** R1 (Runde 7 Ergebnis): nur Jahreszeiten und Eigenschaftswörter – Berufs-/Tier-/Familiennamen nicht („Die Müller aus dem zweiten Stock“). */
const ALLTAGS_FEST = new Set([..."sommer winter frühling herbst lange lang kurz klein groß gross alt neu jung stark schön sauer fröhlich still".split(" ")]);
const alltagsFest = (v: string) => ((globalThis as { __maske11Aus?: boolean }).__maske11Aus ? ALLTAGS_FEST_ALT : ALLTAGS_FEST).has(v.toLowerCase()) || KEIN_ORT.test(v);
const H7C_AUS = () => H7B_AUS() || !!(globalThis as { __maske9Aus?: boolean }).__maske9Aus;
const H7B_AUS = () => H7_AUS() || !!(globalThis as { __maske8Aus?: boolean }).__maske8Aus;
const H7_AUS = () => H6_AUS() || !!(globalThis as { __maske7Aus?: boolean }).__maske7Aus;
/** Stand/Beruf statt Ort („geb. am 03.04.1950, Rentner“). */
const KEIN_ORT = /^(?:Rentner(?:in)?|Pensionär(?:in)?|Witwer?|Witwe|ledig|verheiratet|geschieden|verwitwet|Student(?:in)?|Schüler(?:in)?|Hausfrau|Hausmann|Angestellte[r]?|Arbeiter(?:in)?|Beamte[r]?|Beamtin|Selbst(?:st)?ändig\p{L}*|Arbeitslos\p{L}*|Familienstand|Steuerklasse|Staatsangehörigkeit|Religion|Konfession|Beruf)$/iu;
const keinOrt = (v: string) => !H7_AUS() && (istFormwort(v) || istFeldwort(v) || KEIN_ORT.test(v.split(/[\s-]+/)[0]) || nurBeschriftung(v));
const H6_AUS = () => H5_AUS() || !!(globalThis as { __maske6Aus?: boolean }).__maske6Aus;
/** Runde 4: Feld-/Formwörter („Datum“, „Ort“, „Unterschrift“) sind nie ein Namens- oder Ortswert – auch nicht zusammen („Datum Ort“). */
const nurBeschriftung = (v: string) => { const w = v.trim().split(/[\s,/]+/).filter(Boolean); return w.length > 0 && w.every((x) => /^(?:Datum|Ort|Unterschrift|Name|Vorname|Nachname|Tag|und|der|Geburt|Stempel)$/i.test(x) || istFeldwort(x)); };
const H5_AUS = () => H4_AUS() || !!(globalThis as { __maske5Aus?: boolean }).__maske5Aus;
const H4_AUS = () => H3_AUS() || !!(globalThis as { __maske4Aus?: boolean }).__maske4Aus;
const ARTIKEL_VOR = "der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|ihr|ihre|ihren|ihrem|unser|unsere|im|am|vom|zum|zur|beim|ins";
/** M6: Nachnamen, die zugleich gewöhnliche Wörter sind – nur für sie gelten „vor Jahreszahl“ und „Satzanfang vor kleinem Wort“ als
 *  gewöhnliches Wort (sonst bliebe „Mara ruft an“ lesbar). */
const ALLTAGS_NAMEN = new Set("sommer winter frühling herbst lange lang kurz klein groß gross alt neu jung fröhlich freund kaiser könig bauer koch richter schäfer fuchs wolf hahn vogel fink berg stein engel weiss weiß schwarz braun roth roth grün brandt ernst frank fischer becker müller schmidt schneider weber wagner hoffmann krause neumann".split(" "));
/** N1 (Runde 4): die Ausnahme gilt NUR für Eigenschafts- und Zeitwörter – nie für Familien- und Berufsnamen (Müller, Richter, Koch …). */
const ALLTAGS_EIGENSCHAFT = new Set("lange lang kurz klein groß gross alt neu jung stark schön sauer fröhlich still sommer winter frühling herbst".split(" "));
const alltagsName = (w: string) => { const k = w.toLowerCase(); if (!H6_AUS()) return ALLTAGS_EIGENSCHAFT.has(k); return ALLTAGS_NAMEN.has(k.replace(/s$/, "")) || ALLTAGS_NAMEN.has(k) || istFormwort(w); };
/** Steht das Wort in DIESER Unterlage als Name (nach Herr/Frau, im Namensfeld)? Dann gibt es keine Ausnahme. */
const alsNameImText = (text: string, v: string) => new RegExp(`(?:Herrn?|Frau|Familie|(?:Familien|Nach|Vor|Geburts)?[Nn]ame)\\s*:?\\s+(?:\\p{Lu}[\\p{Ll}.]+\\s+){0,2}${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(text);
const ARTIKEL_GROSS = ARTIKEL_VOR.split("|").map((a) => a[0].toUpperCase() + a.slice(1)).join("|");
/** Formular- und Fachwörter: nie ein Name („Arbeitslohn“, „Personen“, „Kreditinstitut“, „Beruf“, „MONAT“ …). */
const FORMWORT_LISTE = new Set(`beruf arbeitgeber arbeitnehmer person personen angaben kreditinstitut geldinstitut erwerb monat jahr datum summe
  januar februar märz april mai juni juli august september oktober november dezember lohnsteuer anmeldung abmeldung kollegen partner partnerin
  söhne erben akte sachen kollege kollegin hausarzt hausärztin autohaus praxis apotheke kanzlei büro hof zeitraum`.split(/\s+/).filter(Boolean));
const FORMWORT_ENDE = /(?:lohn|löhne|geld|gelder|kasse|kassen|institut|datum|klasse|ung|ungen|heit|keit|schaft|nummer|betrag|beträge|stelle|amt|ämter|personen|angaben|erwerb|einkommen|steuer|steuern|versicherung|beitrag|beiträge|bescheinigung|zins|zinsen|rente|renten|konto|monat|summe|gebühr|kosten|leistung|zulage|zuschlag|abzug|freibetrag|arzt|ärztin|haus|akte)$/i;
export function istFormwort(w: string): boolean {
  const k = w.toLowerCase().replace(/[.,;:]+$/, "");
  if (FORMWORT_LISTE.has(k)) return true;
  const m = k.match(FORMWORT_ENDE); return !!m && k.length >= m[0].length + 3;
}
/** Der Text in Kleinschreibung, gemerkt für den zuletzt gefragten Text. */
let kleinVon = "", kleinDazu = "";
function kleinText(text: string): string { if (text !== kleinVon) { kleinVon = text; kleinDazu = text.toLowerCase(); } return kleinDazu; }
/** Je Text einmal gerechnet und gemerkt (2.28.148, Tempo): alle Wörter hinter einem Artikel · der Text ohne „._-“ · Wörter, an denen etwas klebt („BriefMara2026“). Sie sagen nur, wo sich das
 *  genaue Muster lohnt; entschieden wird weiter mit dem Muster selbst. */
const jeText = <T>(rechnen: (t: string) => T) => { let von: string | null = null, da: T; return (t: string): T => { if (von !== t) { da = rechnen(t); von = t; } return da; }; };
const hinterArtikel = jeText((t) => new Set([...t.matchAll(/(?<![\p{L}])(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|ihr|ihre|ihren|ihrem|unser|unsere|im|am|vom|zum|zur|beim|ins)\s+(?=(\p{L}+))/giu)].map((m) => m[1].toLowerCase())));
const ohneFuge = jeText((t) => t.toLowerCase().replace(/[._-]/g, ""));
const klebend = jeText((t) => (t.match(/[\p{L}\p{N}\p{M}'’-]+/gu) || []).filter((x) => /\p{Ll}\p{Lu}|\d\p{Lu}|(?<!\p{L})\p{Lu}{2}|\p{L}\d/u.test(x)).join("\n"));
/** Steht das Wort im Text mit Artikel davor, ist es ein Hauptwort („Der Bauer liefert“, „Die Steuerklasse“) – kein Name. Je Text gemerkt: derselbe Name steht in einer langen Unterlage oft
 *  tausendfach (2.28.139, Fund Workflow PDF Pro). */
let hauptVon: string | null = null; const hauptDazu = new Map<string, boolean>();
export function alsHauptwort(text: string, w: string): boolean {
  if (w.length > 200) return false; // überlanges „Wort“: kein Hauptwort, und als Muster zu groß
  if (hauptVon !== text) { hauptVon = text; hauptDazu.clear(); }
  let ja = hauptDazu.get(w);
  if (ja === undefined) {
    // kommt gar nicht vor: kein Muster nötig (viele Namen in einem langen Text)
    ja = kleinText(text).includes(w.toLowerCase()) && (!/^\p{L}+$/u.test(w) || hinterArtikel(text).has(w.toLowerCase())) && new RegExp(`(?<![\\p{L}])(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|ihr|ihre|ihren|ihrem|unser|unsere|im|am|vom|zum|zur|beim|ins)\\s+${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(text);
    hauptDazu.set(w, ja);
  }
  return ja;
}
/** Gleich bis auf TYPISCHE Lesefehler (rn/m, 0/o, 1/l/i, vv/w, c/e, c/o, fehlender Umlaut) – kein beliebiger Buchstabe Abstand
 *  (sonst würden „dieser“ zu „Dieter“, „Rente“ zu „Renate“, „Bäcker“ zu „Becker“). */
export function ocrGleich(a: string, b: string): boolean {
  const x = falten(a), y = falten(b);
  if (x === y) return true;
  // fehlender Umlaut nur in Leserichtung: der Name (a) hat ihn, das gelesene Wort (b) nicht („Mowenschreck“ zu „Möwenschreck“) –
  // nie umgekehrt („Länge“ ist nicht „Lange“)
  if (/[äöü]/i.test(a) && falten(a.replace(/[äÄ]/g, "a").replace(/[öÖ]/g, "o").replace(/[üÜ]/g, "u")) === y) return true;
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { const p = [x[i], y[i]].sort().join(""); if (p !== "ce" && p !== "co") return false; diff++; }
  return diff > 0 && diff <= 2;
}

/** Beschriftungen in Formularen – nie selbst ein Wert („Frühere Namen“, „Doktorgrad“, „Geschlecht“ …). */
const FELDWORT_RE = /^\s*(?:\d{1,2}[:.)](?!\d)\s*)?(?:(?:Familien|Nach|Geburts|Vor|Ruf)?namen?|Frühere[rn]?\s+Namen?|Namenszusatz|Ordensname(?:\/Künstlername)?|Künstlername|Zuständige\s+Finanzbehörden?|Gegenwärtige\s+oder\s+letzte\s+bekannte\s+Anschrift|Doktorgrad|Titel|Akademischer\s+Grad|Geschlecht|Geburtsdatum|Geburtstag|Geburtsort|Geburtsland|Tag\s+und\s+Ort\s+der\s+Geburt|Staatsangehörigkeit|Familienstand|Religion|Konfession|Steuerklasse|Kinderfreibeträge|Stra(?:ß|ss)e(?:\s*(?:,|und|u\.|\/)\s*Haus(?:nummer|nr\.?))?|Hausnummer|Hausnr\.?|Postleitzahl|PLZ|Wohnort|Ort|Anschrift|Identifikationsnummer|Steuer-?ID|Versicherungsnummer|Personalnummer|Pers\.-?Nr\.?|Datum|Unterschrift|Telefon|E-Mail|(?:Familien|Nach)?name,\s*Vorname|Vorname,\s*(?:Familien|Nach)?name|BLZ|Konto(?:nummer)?|IBAN|BIC|Beruf|Arbeitgeber|Angaben\s+zur\s+Person|Kreditinstitut|Geldinstitut|Bank)\s*:?\s*$/i;
export const istFeldwort = (z: string) => FELDWORT_RE.test(z);
/** Art des Werts unter einer Beschriftung (Tabellenkopf: Werte stehen der Reihe nach darunter); null = kein persönlicher Wert. */
function feldArt(z: string): string | null {
  const w = z.replace(/^\s*(?:\d{1,2}[:.)](?!\d)\s*)?/, "").replace(/\s*:\s*$/, "").trim().toLowerCase();
  if (/^(?:(?:familien|nach|geburts|vor|ruf)?namen?|frühere[rn]?\s+namen?|(?:familien|nach)?name,\s*vorname|vorname,\s*(?:familien|nach)?name|(?:haus|zahn|fach)?(?:arzt|ärztin))$/.test(w)) return "NAME";
  if (/^(?:geburtsdatum|geburtstag)$/.test(w)) return "GEBURTSDATUM";
  if (/^(?:geburtsort|geburtsland)$/.test(w)) return "GEBURTSORT";
  if (/^tag\s+und\s+ort\s+der\s+geburt$/.test(w)) return "GEBURT";
  if (/^(?:stra(?:ß|ss)e.*|anschrift|hausnummer|hausnr\.?)$/.test(w)) return "ADRESSE";
  if (/^(?:wohnort|ort|postleitzahl|plz)$/.test(w)) return "ORT";
  if (/^(?:identifikationsnummer|steuer-?id|versicherungsnummer|personalnummer|pers\.-?nr\.?|konto(?:nummer)?|blz|iban)$/.test(w)) return "NUMMER";
  return null;
}
/** Lesefehler angleichen, bevor verglichen wird: rn→m, 0→o, 1/l/i→l, vv→w, ä→ae …, ß→ss (nur zum Vergleich, nie im Text). */
const gefaltetDa = new Map<string, string>(); // dieselben Wörter werden tausendfach verglichen (2.28.148); nur im Speicher, höchstens 5000
export function falten(w: string): string {
  let f = gefaltetDa.get(w); if (f === undefined) { f = faltenRoh(w); if (w.length <= 60) { if (gefaltetDa.size > 5000) gefaltetDa.clear(); gefaltetDa.set(w, f); } } return f;
}
function faltenRoh(w: string): string {
  return w.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/[1i|]/g, "l");
}
/** Getrennte und gesperrte Schreibung zusammenziehen: „Sand-⏎moor“ → „Sandmoor“, „S a n d m o o r“ → „Sandmoor“. */
export function zusammenziehen(text: string): string {
  return text.replace(/(\p{L})-[ \t]*\n[ \t]*(\p{Ll})/gu, "$1$2").replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L}){3,}(?![\p{L}\p{N}])/gu, (m) => m.replace(/ /g, ""));
}
/** Amts- und Berufstitel nach „Herrn/Frau“ sind kein Name („Herrn Amtsrat“). */
const AMT_TITEL = /^(?:\p{Lu}\p{Ll}*(?:rat|rätin|meister|meisterin|inspektor|inspektorin|sekretär|sekretärin|direktor|direktorin)|Rechtsanwalt|Rechtsanwältin|Notar|Notarin|Pfarrer|Pfarrerin|Dr\.|Prof\.|Dres\.?|DR\.|PROF\.)$/u;

/** Ein Geburtsdatum liegt in der Vergangenheit („*01.01.2027 Änderung“ ist keins); zweistellige Jahre über dem heutigen = 19xx. */
function inVergangenheit(v: string): boolean {
  const m = v.replace(/\s/g, "").match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/); if (!m) return true;
  const heute = new Date(); let j = Number(m[3]);
  if (m[3].length === 2) j += j > heute.getFullYear() % 100 ? 1900 : 2000;
  return new Date(j, Number(m[2]) - 1, Number(m[1])) <= heute;
}

function ibanPruefsumme(roh: string): boolean {
  let s = roh.replace(/\s+/g, "").toUpperCase();
  // Lesefehler im Kontoteil (O statt 0, I/L statt 1) – 2.28.123 zweite Härtung
  if (!H2_AUS() && /^[A-Z]{2}\d{2}/.test(s)) s = s.slice(0, 4) + s.slice(4).replace(/O/g, "0").replace(/[IL]/g, "1");
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  const z = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let r = 0; for (const c of z) r = (r * 10 + Number(c)) % 97;
  return r === 1;
}

const STRASSE_GROSS_RE = /(?<![\p{L}\p{N}])[A-ZÄÖÜ][A-ZÄÖÜß-]{2,}(?:STRASSE|STRAßE|STR\.|WEG|ALLEE|PLATZ|GASSE|RING|DAMM|UFER)\s?\d{1,4}\s?[a-zA-Z]?(?![\p{L}\p{N}])/gu;
/** Straße mit Zusatz statt Hausnummer („Lindenweg E1“, „Birkenstraße App. 4“, „Am Hang Whg. 2“). */
const STRASSE_ZUSATZ_RE = /(?<![\p{L}\p{N}])\p{Lu}[\p{Ll}ß-]*(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)\s(?:[A-Z]\d{1,3}|(?:App|Whg|Wohnung|Haus)\.?\s?\d{1,3}[a-z]?)(?![\p{L}\p{N}])/gu;
const STRASSE_AM_RE = /(?<![\p{L}\p{N}])((?:Am|An der|An den|Im|In der|In den|Auf dem|Auf der|Zum|Zur|Hinter der|Hinter dem|Unter den|Vor dem)\s+\p{Lu}[\p{Ll}ß-]+\s(?:[1-9]\d{0,2})\s?[a-z]?)(?=\s*(?:,|\n|$|\d{5}\b))/gu;
/** 2.28.136 (HS5, Vorlage Workflow PDF Pro): Straße ohne Straßenwort auch mitten im Satz und mit bis zu drei Wörtern („Am Alten Markt 7 und …“,
 *  „In der Au 14b“). Kein Treffer, wenn ein Wort sagt, dass die Zahl etwas anderes zählt („In der Anlage 3“, „Im Mai 12“, „Zur Rechnung 12“).
 *  Gegenprobe-Schalter `__maske11Aus`: alter Stand für Straße, Kartennummer und Versichertennummer mit Leerzeichen. */
const M11_AUS = () => !!(globalThis as { __maske11Aus?: boolean }).__maske11Aus;
const STRASSE_SATZ_RE = /(?<![\p{L}\p{N}])(?:Am|An der|An den|An dem|Im|In der|In den|Auf dem|Auf der|Auf den|Zum|Zur|Hinter der|Hinter dem|Unter den|Vor dem|Bei der|Beim|Unterm|Überm)[ \t]+((?:\p{Lu}[\p{Ll}ß-]*[ \t]+){0,2}\p{Lu}[\p{Ll}ß-]+)[ \t]+[1-9]\d{0,2}(?:[ \t]?[a-z](?![\p{L}]))?(?![\p{L}\p{N}]|[.,](?!\d{5}[ \t]+\p{Lu})\d|[ \t]*(?:%|€|Euro|EUR|Uhr|Prozent|Tage|Wochen|Monate|Jahre)(?![\p{L}]))/gu;
const KEINE_STRASSE = new Set("anlage anlagen tabelle abbildung abb zeile spalte seite fassung klasse gruppe stufe woche kalenderwoche regel summe höhe jahr jahre monat monate tag tage quartal ziffer nummer nr punkt abschnitt absatz paragraf paragraph kapitel phase runde version folge etage stock reihe rang platz band heft ausgabe artikel position pos teil schritt fall alter umfang wert betrag jänner januar februar märz april mai juni juli august september oktober november dezember montag dienstag mittwoch donnerstag freitag samstag sonntag minute minuten stunde stunden prozent euro raum zimmer gleis halle tor bereich haus wohnung rechnung vertrag brief schreiben bescheid paket termin kurs saal bus linie zug tisch nächsten letzten ersten alter".split(" "));
// Straße mit eigenem Straßenwort (2.28.137, Fund Private Akte): „Karl-Marx-Straße 5“, „Von-der-Heydt-Straße 12“, „Lange Straße 7“, „Straße des 17. Juni 5“.
// Kein verschachteltes Muster: vom Straßenwort aus höchstens 120 Zeichen zurück, Teil für Teil; dahinter Hausnummer oder „des/der … + Hausnummer“.
const STRASSENWORT = /^(?:Stra(?:ß|ss)e|STRA(?:SS|ß|ẞ)E|stra(?:ß|ss)e|Str|STR|str|Weg|WEG|Allee|ALLEE|Platz|PLATZ|Gasse|GASSE|Ring|RING|Damm|DAMM|Ufer|UFER|Chaussee|CHAUSSEE)$/u;
// Weitere Endungen: angehängt („Kornmarkt 7“, „Lindenhof 3“), nach einem Namen mit Bindestrich („Willy-Brandt-Promenade 9“) oder nach einem Beiwort („Neuer Wall 10“)
const STRASSENENDE = /(?:markt|graben|wall|kamp|winkel|promenade|stieg|stiege|steig|pfad|hof|twiete|redder|hang|berg|feld|blick|wiese|aue|siedlung|koppel|eck)$/iu;
const NUR_VERBUNDEN = /^(?:Haus|Tor|Park|Garten|Brücke|Kai|Zeile|Passage|Tal|Höhe|Grund|See|Quartier|Hafen)$/iu;
// „Anstieg 5“, „Eingabefeld 3“, „Bahnhof 5“, „Supermarkt 3“, „Überblick 2“ sind keine Straßen (Ende des Worts, klein verglichen)
const KEIN_STRASSENENDE = /(?:(?:an|ab|auf|um|ein|aus|zu|über|kosten|preis|temperatur)stieg|(?:bahn|bus|geh|bürger|an|lauf)steig|(?:bahn|fried|innen|hinter|schul|pausen|gerichts|bau|betriebs|wertstoff|recycling|bauern|vor|werk)hof|(?:super|bau|arbeits|aktien|floh|wochen|weihnachts|getränke|verbraucher|fach|elektro|garten|wert|welt|binnen|finanz|kapital|immobilien|wohnungs|energie|strom|lebensmittel|drogerie|möbel|absatz|jahr|bio|groß|einzel)markt|(?:erd|schutz|grenz|fire|pay|ring)wall|(?:schützen|straßen|entwässerungs|abwasser)graben|(?:lehr|datei|lern|klick|trampel|such|verzeichnis|ordner|menü|karriere)pfad|(?:blick|neigungs|kurs|dreh|steigungs|öffnungs|anstell|knick|betrachtungs)winkel|(?:an|ab|zusammen|vor|über|aus|um)hang|(?:nürn|heidel|bam|witten|königs|frei|arn|vorarl|württem|branden|eis|schulden|müll)berg|(?:um|text|eingabe|ausgabe|formular|daten|datums|spiel|such|pflicht|ankreuz|namens?|adress|zahlen|auswahl|schrift|betreff|vor|biele|kre|magnet|zusatz|kontroll|options|status|themen|berufs|hand|markier|code|wahl|(?:ung|keit|heit|schaft|ion|tät|beit)s)feld|(?:über|rück|ein|aus|augen|durch|seiten|weit|an)blick)$/u;
const HAUSNUMMER = "(?!(?:19|20)\\d{2}(?!\\d))\\d{1,4}(?:[ \\t]?(?![mM](?![\\p{L}\\p{N}]))[a-zA-Z](?![\\p{L}\\p{N}]))?(?:[ \\t]?[-/][ \\t]?\\d{1,4}[a-zA-Z]?(?![\\p{L}\\p{N}])|,(?!\\d+[ \\t]*(?:€|Euro|EUR|%|Prozent|Uhr|km|Kilometer|m|cm|Meter|qm|kg|Std|Stunden|Tage|Wochen|Monate|Jahre|Punkte)(?!\\p{L})|00(?!\\d))\\d{1,3}[a-zA-Z]?(?![\\p{L}\\p{N}]))?(?![\\p{L}\\p{N}]|[.,:](?!\\d{5}[ \\t]+\\p{Lu})\\d|\\.[ \\t]*\\p{Ll}|[ \\t]*(?:%|€|Euro|EUR|Uhr|Prozent|Stück|Meter|Grad|km|m|cm|Tage?|Wochen?|Monate?|Jahre?|Stunden?|Minuten?|Personen|Plätze|von[ \\t]+\\d+)(?![\\p{L}]))";
const NUMMER_DANACH = new RegExp(`^[ \\t]{0,3}${HAUSNUMMER}`, "u"); // bis zu drei Leerzeichen (Text aus einer PDF)
const ZUSATZ_DANACH = new RegExp(`^[ \\t]+(?:der|des|dem|am|an der|an den|zum|zur|von)[ \\t]+(?:\\d{1,2}\\.[ \\t]+)?\\p{Lu}[\\p{L}-]{1,40}(?:[ \\t]+\\p{Lu}[\\p{L}-]{1,40})?[ \\t]+${HAUSNUMMER}`, "u");
const KEIN_VORWORT = new Set("der die das den dem des ein eine einen einem einer eines dieser diese dieses diesen diesem jeder jede jedes welcher welche welches alle viele mehrere beide im am in an auf auch ab aus bei beim zum zur vom von mit nach und oder auf unser unsere ihr ihre mein meine sein seine kein keine erster erste erstes zweiter zweite zweites dritter dritte drittes letzter letzte letztes nächster nächste nächstes weiterer weitere weiteres freier freie freies leeres neues herr herrn frau familie wohnhaft anschrift adresse straße strasse platz weg etage tel telefon".split(" "));
const KEIN_WEG = /^(?:Ein|Mehr)weg$/i; // „Handschuhe Mehrweg 12,50“ – mit „am“/„im“ davor oder einer Postleitzahl dahinter doch eine Anschrift
function strassenSuchen(text: string): string[] {
  const out: string[] = [];
  if (LECK_TEILE_AUS() || H8_AUS() || M11_AUS()) return out; // Gegenproben: ältere Stände kannten die Straßensuche nicht
  for (const m of text.matchAll(/\p{L}+/gu)) {
    const wort = m[0], i = m.index!, laut = wort.length <= 40 ? wort.slice(-14) : ""; if (!laut) continue;
    const eigen = STRASSENWORT.test(wort), endung = !eigen && STRASSENENDE.test(laut), haus = !eigen && !endung && NUR_VERBUNDEN.test(wort); if (!eigen && !endung && !haus) continue;
    if (i > 0 && /\p{N}/u.test(text[i - 1])) continue;
    if (KEIN_WEG.test(wort) && !/[AaIi]m[ \t]+$/.test(text.slice(Math.max(0, i - 6), i)) && !/^[ \t]*\d{1,4}[ \t]?[a-zA-Z]?[ \t]*[^\p{L}\p{N}]{1,4}(?:D-)?\d{5}(?!\d)/u.test(text.slice(i + wort.length, i + wort.length + 30)) && !(globalThis as { __maske17Aus?: boolean }).__maske17Aus) continue;
    const punkt = eigen && text[i + wort.length] === "." ? 1 : 0, ende = i + wort.length + punkt, nach = text.slice(ende, ende + 140);
    const nummer = NUMMER_DANACH.exec(nach) || (eigen && /^\p{Lu}/u.test(wort) ? ZUSATZ_DANACH.exec(nach) : null); if (!nummer) continue;
    const vor = text.slice(Math.max(0, i - 120), i);
    // „Karl-von-Ossietzky-“ direkt davor (auch mit dem Zeilenende hinter dem letzten Bindestrich)
    const rand = /-[ \t]*\n[ \t]*$/.exec(vor.slice(-12)); let ab = i, teile = 0;
    for (let q = rand ? vor.length - rand[0].length + 1 : vor.length; q > 0 && vor[q - 1] === "-" && teile < 8; teile++) { let k = q - 1; while (k > 0 && /[\p{L}.]/u.test(vor[k - 1])) k--; if (k === q - 1) break; ab = i - (vor.length - k); q = k; }
    const verbunden = ab < i, erstes = text.slice(ab, i).split("-")[0];
    // „Lange “, „Karl Marx “ davor: großgeschriebene Wörter derselben Zeile, höchstens drei (vor den weiteren Endungen nur ein Beiwort)
    const solo = endung && STRASSENENDE.exec(laut)![0].length === wort.length;
    let woerter = 0; for (let q = vor.length - (i - ab); q > 1 && /[ \t]/.test(vor[q - 1]) && woerter < (eigen ? 3 : solo && !verbunden ? 1 : 0); woerter++) { let e = q - 1; while (e > q - 3 && e > 0 && /[ \t]/.test(vor[e - 1])) e--; let k = e; while (k > 0 && /[\p{L}.-]/u.test(vor[k - 1])) k--; const w = vor.slice(k, e), klein = w.toLocaleLowerCase("de"); if (!/^\p{Lu}[\p{L}.-]*$/u.test(w) || /[.!?]$/.test(w) && w.length > 4 || KEIN_VORWORT.has(klein) || (KEINE_STRASSE.has(klein) && klein !== "alter") || (!eigen && !/^\p{Lu}\p{L}*(?:e|er|es|en)$/iu.test(w)) || (k > 0 && /[\p{N}@_/⟧]/u.test(vor[k - 1]))) break; ab = i - (vor.length - k); q = k; }
    // „Karl von Ossietzky Straße 5“: ein kleines „von/van/von der“ gehört dazu, wenn davor ein geläufiger Vorname steht („Umzug von Kieler Straße 5“ nicht)
    if (eigen && woerter > 0) { const v = /(?<![\p{L}\p{N}-])(\p{Lu}[\p{L}-]{1,30})[ \t]{1,3}(?:von|van|zu|de)(?:[ \t]{1,3}(?:der|den|dem|de))?[ \t]{1,3}$/u.exec(text.slice(Math.max(0, ab - 60), ab)); if (v && VORNAMEN.has(v[1].toLocaleLowerCase("de"))) ab -= v[0].length; }
    const zusatz = /\p{L}{2}/u.test(nummer[0]);
    if (/^\p{Ll}/u.test(wort) && !verbunden) continue; // „die straße 5“
    if (!zusatz && ab === i && (eigen || haus || solo)) continue; // „Die Straße 5“, „auf Platz 1“, „Hof 3“
    if (endung && !solo && (/^\p{Ll}/u.test(wort) || KEIN_STRASSENENDE.test(wort.toLocaleLowerCase("de")))) continue; // „Anstieg 5“, „Eingabefeld 3“
    if (solo && teile === 1 && KEIN_STRASSENENDE.test((erstes + wort).toLocaleLowerCase("de"))) continue; // „Pausen-Hof 2“, „Bau-Hof 2“
    if (haus && teile < 2) continue; // nur „Ernst-Reuter-Haus 4“
    if (!zusatz && verbunden && woerter === 0 && teile === 1 && ((keineStrasse(erstes) && !/(?:haus|amt|kasse)$/iu.test(erstes)) || /(?:ungs|eits|ions|täts|dienst|schul|rechts)$/iu.test(erstes) || (/^\p{Lu}{2,4}$/u.test(erstes) && /^(?:Platz|Weg|Hof)$/u.test(wort)))) continue; // „Zahlungs-Weg 3“, „Arbeits-Platz 3“, „VIP-Platz 3“ (aber „ABC-Straße 5“)
    const name = text.slice(ab, ende); out.push(name + nummer[0]);
    // derselbe Straßenname noch einmal ohne Hausnummer („Die Karl-Marx-Straße ist gesperrt.“)
    if (!zusatz && ab < i && !rand && text.indexOf(name) !== text.lastIndexOf(name)) out.push(name);
  }
  return out;
}
const keineStrasse = (name: string) => name.split(/\s+/).some((w) => KEINE_STRASSE.has(w.toLocaleLowerCase("de")) || istFormwort(w) || /(?:nummer|datum|zeichen|seite|jahr|tag|woche)$/i.test(w));
/** Kartennummer: 16 Ziffern in Vierergruppen (oder am Stück) bzw. 15 als 4-6-5, nur mit stimmender Prüfziffer. */
const KARTE_RE = /(?<![\p{L}\p{N}.,/-])(?:\d{4}([ -]?)\d{4}\1\d{4}\1\d{4}|3[47]\d{2}([ -]?)\d{6}\2\d{5})(?![\p{L}\p{N}]|[.,]\d)/gu;
export function istKartenNr(roh: string): boolean {
  const z = [...roh.replace(/\D/g, "")].reverse(); if (z.length < 15 || new Set(z).size < 2) return false;
  return z.reduce((n, c, i) => { let d = Number(c); if (i % 2) { d *= 2; if (d > 9) d -= 9; } return n + d; }, 0) % 10 === 0;
}
/** „(0171) 9876543“ (Vorwahl ab drei Ziffern, danach mindestens fünf – „(05) 12 Stück“ bleibt) und „01719876543“ (nur Handy-Vorwahlen 015–017). */
const TELEFON_KLAMMER_RE = /(?<![\p{L}\p{N}])\(0\d{2,4}\)[ \t]?\d{2,}(?:[ \t/-]?\d{2,})*(?<=\)[ \t]?(?:\d[ \t/-]?){4,}\d)(?![\p{L}\p{N}]|[.,]\d)/gu;
/** „0171 - 5550123“, „0431 / 55 66 77“ ohne Stichwort und „0170⏎1234567“ über den Zeilenumbruch (Teil 3); mindestens neun Ziffern, „0123 - 456 Seiten“ bleibt. */
const TELEFON_STRICH_RE = /(?<![\p{L}\p{N}.,/-])(?<![\d/-] )0\d{2,4}(?: ?[-/] ?|[ \t]*\n[ \t]*(?=\d{6}))\d{2,}(?: \d{2,}){0,4}(?![\p{L}\p{N}]|[.,/-]\d)/gu;
const HANDY_RE = /(?<![\p{L}\p{N}.,/-])01[5-7]\d{8,9}(?![\p{L}\p{N}]|[.,]\d)/gu;
/** Form einer deutschen IBAN (DE + 20 Ziffern, am Stück oder in Vierergruppen) – die Form allein reicht zum Verdecken. */
const IBAN_DE_FORM_RE = /(?<![\p{L}\p{N}])DE[ \t]?\d{2}(?:[ \t]?\d{4}){4}[ \t]?\d{2}(?!\d)/gu;
/** Versichertennummer in Dreiergruppen („A 123 456 780“) – die Schreibweise der Karte reicht, die Prüfziffer wird nicht verlangt. */
/** Teil 3 (Vorlage Workflow PDF Pro): Nummern auch mit Punkt, Bindestrich, doppeltem Leerzeichen oder Zeilenumbruch zwischen den Gruppen. */
const G13 = "[ .\\t\\n-]{0,2}", NACH13 = "(?![\\p{L}\\p{N}]|[.,]\\d)";
const KVNR_WEIT_RE = new RegExp(`(?<![\\p{L}\\p{N}])[A-Za-z]${G13}\\d{3}[ .\\t\\n-]{1,2}\\d{3}[ .\\t\\n-]{1,2}\\d{3}${NACH13}`, "gu");
const KARTE_WEIT_RE = new RegExp(`(?<![\\p{L}\\p{N}]|\\d[.,/-])(?:\\d{4}${G13}\\d{4}${G13}\\d{4}${G13}\\d{4}|3[47]\\d{2}${G13}\\d{6}${G13}\\d{5})${NACH13}`, "gu");
const IBAN_WEIT_RE = new RegExp(`(?<![\\p{L}\\p{N}])DE${G13}\\d{2}(?:${G13}\\d{4}){4}${G13}\\d{2}(?!\\d)`, "gu");
const KVNR_GRUPPEN_RE = /(?<![\p{L}\p{N}])[A-Z][ \t]?\d{3}[ \t]\d{3}[ \t]\d{3}(?![\p{L}\p{N}]|[.,]\d)/gu;

/** Feldwort und Wert in Formularen: „Name: Muster“, „01: Name\nMUSTER“, „Geburtsort\nBeispielstadt“, „Straße 05:\nAm Markt 5“.
 *  Der Wert steht hinter dem Feldwort in derselben Zeile (nach Doppelpunkt oder zwei Leerzeichen) oder allein in der nächsten Zeile.
 *  Feldnummern („01:“, „5.“) davor sind erlaubt. */
const FELDER: Array<{ re: RegExp; art: string }> = [
  { re: /(?:Familien|Nach|Geburts|Vor)?name(?:n)?(?:,\s*Vorname(?:n)?)?|Vorname(?:n)?(?:,\s*(?:Familien|Nach)?name)?|Name\s+und\s+Vorname|Ehegatte|Ehegattin|Ehepartner(?:in)?|Kind|Arbeitnehmer(?:in)?|Versicherte[r]?|Kontoinhaber(?:in)?|Antragsteller(?:\/?-?in)?|Versicherungsnehmer(?:\/?-?in)?|Beitragszahler(?:in)?|Darlehensnehmer(?:in)?|Kreditnehmer(?:in)?|Erziehungsberechtigte[r]?|Steuerpflichtige[r]?|Pflegebedürftige[r]?|Hilfebedürftige[r]?|Leistungsberechtigte[r]?|Unterhaltsberechtigte[r]?|Betreute[r]?|Frühere[rn]?\s+Namen?|(?:Haus|Zahn|Fach)?(?:arzt|ärztin)|Behandelnde[rn]?\s+(?:Arzt|Ärztin)/iy, art: "NAME" },
  { re: /Tag\s+und\s+Ort\s+der\s+Geburt|Geburtsdatum\s+und\s+-?ort/iy, art: "GEBURT" },
  { re: /Geburtsort|Geburtsstadt|Geburtsland/iy, art: "GEBURTSORT" },
  { re: /Stra(?:ß|ss)e(?:\s*(?:,|und|u\.|\/)\s*Haus(?:nummer|nr\.?))?|Hausnummer|Hausnr\.?|Anschrift|Wohnanschrift|Wohnort|Wohnsitz|Adresse/iy, art: "ADRESSE" },
];
const TABELLENWORT = /^(?:.*(?:verbrauch|kosten|preis|menge|betrag|anteil|zeitraum|einheiten?|zähler)|anzahl|summe|einheit|stück|fläche|wert|stand|prozent|kwh|m²|qm)$/iu;
export function feldWerte(text: string): Array<{ art: string; wert: string }> {
  // Eingerücktes Formular („Geburtsort        : Husum“): die Lücke vor dem Doppelpunkt trennt keine Spalten; lange Lücken auch beim direkten Aufruf kurz
  if (!LECK_TEILE_AUS() && !(globalThis as { __maske16Aus?: boolean }).__maske16Aus) text = kurzerLeerraum(text).replace(/(?<=[\p{L}.)])[ \t]{2,200}:(?=[ \t])/gu, ":");
  const out: Array<{ art: string; wert: string }> = [];
  const zeilen = text.split(/\n/);
  // Bescheinigungs-Layout ohne Feldwort („01: MUSTERMANN“, „05: Erika“, BZSt): ab zwei nummerierten Zeilen gelten Werte aus
  // Buchstaben (bis drei Wörter, ohne Ziffern) als Name – lieber ein Wort zu viel verdeckt als ein Name hinaus.
  const nummeriert = zeilen.map((z) => z.match(/^\s*0\d\s*:\s*(.+?)\s*$/)).filter(Boolean) as RegExpMatchArray[];
  // Beschriftungs-Layout: die meisten „0n:“-Zeilen tragen eine Beschriftung, der Wert steht darunter – dann sind sie keine Namen;
  // Werte unter bekannten Beschriftungen nach deren Art, unter fremden („Zuständige Finanzbehörden“) nichts.
  const istNr = (z: string | undefined) => /^\s*0\d\s*:/.test(z || "");
  const mitWertDarunter = zeilen.filter((z, i) => istNr(z) && zeilen[i + 1]?.trim() && !istNr(zeilen[i + 1])).length;
  const beschriftungsLayout = !H2_AUS() && nummeriert.length >= 2 && mitWertDarunter * 2 >= nummeriert.length;
  if (beschriftungsLayout) zeilen.forEach((z, i) => {
    if (!istNr(z)) return; const n = zeilen[i + 1]; if (!n?.trim() || istNr(n) || istFeldwort(n)) return;
    const art = feldArt(z.replace(/^\s*0\d\s*:\s*/, "")); if (art) for (const e of feldEintraege(art, n.trim())) out.push(e);
  });
  if (nummeriert.length >= 2 && !beschriftungsLayout) for (const m of nummeriert) {
    const w = m[1].trim();
    if (/\d/.test(w) || w.split(/\s+/).length > 3 || !/^\p{Lu}/u.test(w) || FELDER.some((g) => { g.re.lastIndex = 0; return g.re.test(w); })) continue;
    if (!H2_AUS() && istFeldwort(w)) continue; // „02: Frühere Namen“, „03: Doktorgrad“ sind Beschriftungen
    if (w.split(/[\s,-]+/).some((x) => stelleWort(x) || istStopp(x)) || FIRMA_IN_ZEILE.test(w)) continue;
    out.push({ art: "NAME", wert: w.replace(/[,;]+$/, "") });
  }
  // Tabellenkopf: mehrere Beschriftungen untereinander, darunter die Werte der Reihe nach („Name⏎Vorname⏎Geburtsdatum⏎Sandmoor⏎Tore⏎12.03.1961“).
  const kopfZeilen = new Set<number>();
  if (!H2_AUS()) for (let i = 0; i < zeilen.length; i++) {
    let k = i; while (k < zeilen.length && zeilen[k].trim() && istFeldwort(zeilen[k])) k++;
    if (k - i < 2) continue;
    const koepfe = zeilen.slice(i, k); const werte: string[] = [];
    for (let j = k; j < zeilen.length && werte.length < koepfe.length; j++) { const w = zeilen[j].trim(); if (!w) continue; if (istFeldwort(w)) break; werte.push(w); }
    koepfe.forEach((kopf, n) => { const art = feldArt(kopf), w = werte[n]; if (!art || !w) return; for (const e of feldEintraege(art, w)) out.push(e); });
    for (let j = i; j < k; j++) kopfZeilen.add(j);
    i = k - 1;
  }
  for (let i = 0; i < zeilen.length; i++) {
    if (kopfZeilen.has(i)) continue;
    const roh = zeilen[i];
    // ein oder mehrere Felder je Zeile („Name: Muster  Vorname: Erika“)
    const abschnitte = (M14_AUS() ? roh : roh.replace(/^\s*\|\s*/, "")).split(M14_AUS() ? /\s{2,}|\t|;\s*|,\s+(?=[\p{L}.-]+\s*:)/u : /\s{2,}|\t|\s*\|\s*|;\s*|,\s+(?=[\p{L}.-]+\s*:)/u);
    for (let ai = 0; ai < abschnitte.length; ai++) {
      const teil = abschnitte[ai];
      const z = teil.replace(/^\s*(?:\d{1,2}[:.)](?!\d)\s*)?/, "");
      for (const f of FELDER) {
        f.re.lastIndex = 0;
        if (!f.re.test(z)) continue;
        const rest = z.slice(f.re.lastIndex).replace(/^\s*(?:\d{1,2}[:.)])?\s*/, "");
        let wert = "", schwach = false;
        if (/^[:]/.test(rest)) wert = rest.slice(1).trim();
        // „Name    Sandmoor“: steht hinter der Beschriftung in derselben Zeile noch etwas, ist das der Wert (nicht die Folgezeile)
        else if (!rest.trim() && !H3_AUS() && ai + 1 < abschnitte.length && abschnitte[ai + 1].trim()) { wert = abschnitte[ai + 1].trim(); ai++; }
        else if (!rest.trim()) { for (let j = i + 1; j < Math.min(zeilen.length, i + 3); j++) { const n = zeilen[j].replace(/^\s*(?:\d{1,2}[:.)](?!\d)\s*)?/, "").trim(); if (n) { if (!H6_AUS() && nurBeschriftung(n)) continue; if (!H2_AUS() && istFeldwort(zeilen[j])) break; wert = n; break; } } }
        // Feld ohne Doppelpunkt: „Name, Vorname Sandmoor, Tore“, „Arbeitnehmer Kalle Distelkamp“ – nur großgeschriebene Namenswörter
        else if (!H2_AUS() && f.art === "NAME" && (H3_AUS() ? /^\s+\p{Lu}[\p{L}'-]+(?:,?\s+\p{Lu}[\p{L}'-]+){0,2}\s*$/u : /^\s+\p{Lu}[\p{L}'-]+(?:,?\s+\p{Lu}[\p{L}'-]+){1,2}\s*$/u).test(z.slice(f.re.lastIndex))) { wert = rest.trim(); schwach = true; }
        // H2 (Runde 3): Beschriftung + EIN großes Wort ohne Doppelpunkt („Name Sandmoor“, „Kind Enno“, „Hausarzt Rabenhorst“) – wenn es kein
        // Feld-/Formwort ist und im Text nicht klein vorkommt
        else if (!H4_AUS() && f.art === "NAME" && /^\s+\p{Lu}\p{Ll}{2,}[\p{L}'-]*\s*$/u.test(z.slice(f.re.lastIndex)) && !istFeldwort(rest.trim()) && !istFormwort(rest.trim()) && !istStopp(rest.trim()) && !stelleWort(rest.trim()) && !new RegExp(`(?<![\\p{L}])${rest.trim().toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(text)) { wert = rest.trim(); schwach = true; }
        else if (!N124_AUS() && f.art === "GEBURTSORT" && /^\s+\p{Lu}\p{Ll}{2,}[\p{L}'-]*(?:[ ]\p{Lu}[\p{L}'-]+){0,2}\s*$/u.test(z.slice(f.re.lastIndex)) && !rest.trim().split(/\s+/).some((x) => istFeldwort(x) || istFormwort(x) || istStopp(x))) wert = rest.trim();
        else continue; // „Name des Arbeitgebers …“ – kein Feld mit Wert
        wert = wert.split(/\s{2,}|\t/)[0].replace(/[,;]+$/, "").trim();
        if (!wert || wert.length > 60 || !/\p{L}/u.test(wert) || FELDER.some((g) => { g.re.lastIndex = 0; return g.re.test(wert) && g.re.lastIndex >= wert.length - 1; })) break;
        if (f.art === "ADRESSE" && !/\d/.test(wert)) break;
        if (f.art !== "ADRESSE" && FIRMA_IN_ZEILE.test(wert)) break;
        // Namen und Orte beginnen groß; „wie oben“, „ja“, „siehe Anlage“ sind keine Werte
        if (!H2_AUS() && (f.art === "NAME" || f.art === "GEBURTSORT") && (!/^\p{Lu}/u.test(wert) || istStopp(wert.split(/[\s,]+/)[0]))) break;
        // Formwort/Hauptwort-Ausnahme nur im schwachen Zusammenhang (Feld ohne Doppelpunkt); mit Doppelpunkt/Folgezeile verdeckt das Feld immer (Runde 3 H1)
        if (!H3_AUS() && f.art === "NAME" && (istFeldwort(wert) || ((H4_AUS() || schwach) && wert.split(/[\s,]+/).filter(Boolean).some((x) => istFormwort(x) || alsHauptwort(text, x))))) break;
        if (!H2_AUS() && f.art === "GEBURT") { for (const e of feldEintraege("GEBURT", wert)) out.push(e); break; }
        out.push({ art: f.art, wert });
        break;
      }
    }
  }
  // „Name Verbrauch Kosten“ ist der Kopf einer Abrechnung, kein Name
  if (!M13_AUS()) for (let i = out.length - 1; i >= 0; i--) if (out[i].art === "NAME" && out[i].wert.split(/[\s,/]+/).some((x) => TABELLENWORT.test(x))) out.splice(i, 1);
  for (const e of [...tabellenWerte(text), ...tabelleOhneTrenner(text), ...tabellenLesen(text)]) if (!out.some((x) => x.art === e.art && x.wert === e.wert)) out.push(e);
  if (!N124_AUS()) for (const e of feldWerteInZeile(text)) if (!out.some((x) => x.art === e.art && x.wert === e.wert)) out.push(e);
  return out;
}

/** Tabelle mit Kopfzeile („Name⇥Vorname⇥Geburtsdatum“, auch mit | ; , oder Leerzeichen): die Werte stehen Zeile für Zeile unter ihrer Beschriftung.
 *  „Name“ allein zählt nur neben einer weiteren Personenspalte – „Name;Preis“ ist eine Warenliste. */
const SPALTE: Array<[RegExp, string]> = [
  [/^(?:(?:familien|nach|geburts|vor|ruf|zu)name|(?:familien|nach)?name(?:,| und|\/)\s*vorname|vorname(?:,| und|\/)\s*(?:familien|nach)?name|vor-\s?und\s+(?:nach|zu)name|mitarbeiter(?:in)?|mitglied|kund(?:e|in)|person|beschäftigte[r]?|bewerber(?:in)?|arbeitnehmer(?:in)?|versicherte[r]?|patient(?:in)?|teilnehmer(?:in)?|mieter(?:in)?|kontoinhaber(?:in)?|ansprechpartner(?:in)?|kind|schüler(?:in)?)$/i, "NAME"],
  [/^(?:geburtsdatum|geburtstag|geb\.?(?:\s?-?\s?(?:datum|dat\.?|am|tag))?)$/i, "GEBURTSDATUM"], [/^(?:geburtsort|geb\.?-?\s?ort)$/i, "GEBURTSORT"],
  [/^(?:stra(?:ß|ss)e(?:\s*(?:,|und|u\.|\/|\+)?\s*(?:haus-?)?(?:nummer|nr\.?))?|anschrift|adresse)$/i, "ADRESSE"], [/^(?:wohnort|ort|plz|postleitzahl|plz[\s,/]+(?:wohn)?ort)$/i, "ORT"],
  [/^(?:telefon(?:nummer|nr\.?)?|tel\.?|mobil(?:nummer)?|handy(?:nummer)?|rufnummer)$/i, "TELEFON"],
  [/^(?:steuer-?id|identifikationsnummer|versicherungs-?(?:nummer|nr\.?)|versicherten-?(?:nummer|nr\.?)|(?:sv|rv|kv)-?(?:nummer|nr\.?)|mitglieds-?(?:nummer|nr\.?)|personal-?(?:nummer|nr\.?)|pers\.-?nr\.?|konto(?:nummer)?|iban)$/i, "NUMMER"],
  // 29.12.2026 (Fund Workflow PDF Pro): „Name | Kundennummer“ – mit Doppelpunkt war die Nummer verdeckt, in der Spalte lesbar
  ...((globalThis as { __spalteNrAlt?: boolean }).__spalteNrAlt ? [] : [[/^(?:(?:kunden|vertrags?|policen?|versicherungsschein|patienten|fall|akten|steuer|ausweis|personalausweis|pass|reisepass|führerschein|matrikel|zähler|karten|kreditkarten|melde|kinder?geld|bg|bedarfsgemeinschafts?|teilnehmer|bewerber|mieter|debitoren?|depot|schüler)[- ]?(?:nummer|nr\.?|no\.?)|aktenzeichen|geschäftszeichen|az\.?|kd\.?-?nr\.?|vers\.?-?nr\.?|kvnr|steuer-?idnr\.?|idnr\.?|steueridentifikationsnummer|bic)$/i, "NUMMER"] as [RegExp, string], [/^(?:(?:kfz-?|auto|amtliches )?kennzeichen)$/i, "KENNZEICHEN"] as [RegExp, string], [/^(?:icd(?:[ -]?(?:9|10|11))?(?:[ -]?gm)?(?:-?(?:codes?|schlüssel|nr\.?))?|(?:\p{L}+-?)?diagnosen?(?:-?(?:codes?|schlüssel))?)$/iu, "ICD"] as [RegExp, string]]),
];
/** 2.28.139 (Fund Private Akte): Spalten auch mit „ · “, „ • “, „ – “ und „ / “ dazwischen. Schalter = alter Stand. */
const TAB_PUNKT_ALT = () => !!(globalThis as { __tabPunktAlt?: boolean }).__tabPunktAlt;
export function tabellenWerte(text: string): Array<{ art: string; wert: string }> {
  if (M14_AUS()) return [];
  const out: Array<{ art: string; wert: string }> = [], zeilen = text.split("\n");
  const art = (z: string) => { const w = z.replace(/\s*:\s*$/, "").trim(); return /^name$/i.test(w) ? "NAME?" : SPALTE.find(([re]) => re.test(w))?.[1] ?? null; };
  const zellen = (z: string, t: RegExp) => { const c = z.trim().split(t).map((x) => x.replace(/^["'„]+|["'“”]+$/g, "").trim()); if (t.source === "\\|") { if (c[0] === "") c.shift(); if (c[c.length - 1] === "") c.pop(); } return c; };
  for (let i = 0; i + 1 < zeilen.length; i++) {
    if (zeilen[i].length > 400 || !/name|geb|vers|mitarb|mitgl|kund|person|beschäft|bewerb|arbeitn|patient|teiln|mieter|inhaber|partner|kind|schüler/i.test(zeilen[i])) continue;
    for (const t of [/\t/, /\|/, /;/, ...(TAB_PUNKT_ALT() ? [] : [/[ \t]+[·•∙–—/-][ \t]+/]), /[ \t]{2,}/, /,/, /[ \t]+/]) {
      const kopf = zellen(zeilen[i], t); if (kopf.length < 2) continue;
      const arten = kopf.map(art), person = arten.filter(Boolean);
      if (person.length < 2 || !person.some((a) => a === "NAME" || a === "NAME?") || (t.source === "[ \\t]+" && person.length < kopf.length)) continue;
      let j = i + 1;
      for (; j < zeilen.length; j++) {
        const z = zeilen[j]; if (!z.trim() || z.length > 600) break; if (/^[\s|:+=-]+$/.test(z)) continue;
        const w = zellen(z, t); if (w.length !== kopf.length && !(t.source === "\\t" && w.length >= 2 && w.length < kopf.length)) break;
        w.forEach((wert, n) => {
          const a = arten[n]; if (!a || !wert || /⟦/.test(wert)) return;
          if (a === "NAME" || a === "NAME?") { if (/^\p{Lu}[\p{L}.'’-]*(?:,?\s+(?:(?:von|van|der|de|zu)\s+)*\p{Lu}[\p{L}.'’-]*){0,3}$/u.test(wert) && !FIRMA_IN_ZEILE.test(wert) && !istFeldwort(wert)) out.push({ art: "NAME", wert }); }
          else if (a === "GEBURTSORT" || a === "ORT" ? /\p{L}{2}|\d{5}/u.test(wert) && !nurBeschriftung(wert) : /\d/.test(wert)) out.push({ art: a, wert });
        });
      }
      if (j > i + 1) { i = j - 1; break; }
    }
  }
  return out;
}

/** Formular als eine Zeile gelesen („Vorname Jorin Nachname Distelkamp Geburtsort Husum“): der Wert steht zwischen zwei Beschriftungen,
 *  hinter der letzten bis zum Zeilenende. Nur Zeilen mit mindestens zwei Beschriftungen; reine Beschriftungen geben keinen Wert. */
const ZEILENFELD_RE = /(?<![\p{L}/-])(?:(?:Familien|Nach|Geburts|Vor|Ruf)namen?|Geburts(?:ort|stadt|datum|tag|land)|Staatsangehörigkeit|Familienstand|Geschlecht|Religion|Beruf|Stra(?:ß|ss)e(?:\s*(?:,|und|u\.|\/)\s*Haus(?:nummer|nr\.?))?|Haus(?:nummer|nr\.?)|Anschrift|Adresse|PLZ(?:\s*[/,]\s*(?:Wohno|O)rt)?|Postleitzahl|Wohnort|Ort|Telefon(?:nummer)?|Tel\.|Mobil|E-?Mail(?:-Adresse)?|(?:Versicherungs|Versicherten|Kranken(?:versicherten)?|Renten(?:versicherungs)?|Sozialversicherungs|Steuer|Personal|Kunden|Mitglieds)(?:nummer|nr\.?)|Steuer-ID|IBAN|Datum|Unterschrift)(?![\p{L}])/giu;
function feldWerteInZeile(text: string): Array<{ art: string; wert: string }> {
  const out: Array<{ art: string; wert: string }> = [];
  for (const z of text.split("\n")) {
    const m = [...z.matchAll(ZEILENFELD_RE)].filter((x) => /^\p{Lu}/u.test(x[0]));
    if (m.length < 2) continue;
    m.forEach((x, n) => {
      const art = /namen?$/i.test(x[0]) ? "NAME" : /^Geburts(?:ort|stadt)$/i.test(x[0]) ? "GEBURTSORT" : ""; if (!art) return;
      const w = z.slice((x.index || 0) + x[0].length, m[n + 1]?.index ?? z.length).replace(/^[\s:]+|[\s,;.]+$/g, "");
      if (!/^\p{Lu}[\p{L}'-]+(?:,?[ -]\p{Lu}[\p{L}'-]+){0,3}$/u.test(w)) return;
      const worte = w.split(/[\s,]+/);
      if (worte.some((y) => istFeldwort(y) || istFormwort(y) || istStopp(y) || KEIN_NAMENSTEIL.has(y.toLowerCase()) || (art === "NAME" && (stelleWort(y) || alsHauptwort(text, y))))) return;
      out.push({ art, wert: w });
    });
  }
  return out;
}

/** Namen nach einer Anrede, die das Namensmuster nicht fängt: in GROSS („Herrn TORE SANDMOOR“, „für KALLE DISTELKAMP“ – nach „für“
 *  nur zwei Wörter und mehr) und in der Zeile nach „Herrn“/„Frau“ mit oder ohne Titel („Herrn Amtsrat⏎Wendhaus“). */
export function namenNachAnrede(text: string): string[] {
  const out: string[] = [];
  const NICHT = new Set("GMBH AG KG OHG UG EV DIE DER DAS UND FÜR VON MIT IHRE IHREN IHR SIE".split(" "));
  for (const m of text.matchAll(/(?<![\p{L}])(Herrn?|Frau|für)[ \t]+([A-ZÄÖÜ]{2,}(?:-[A-ZÄÖÜ]{2,})?(?:[ \t]+[A-ZÄÖÜ]{2,}(?:-[A-ZÄÖÜ]{2,})?){0,2})(?![\p{L}])/gu)) {
    const w = m[2].trim(), teile = w.split(/[ \t]+/);
    if ((m[1] === "für" && teile.length < 2) || teile.some((x) => NICHT.has(x) || KZ_NICHT.has(x)) || FIRMA_IN_ZEILE.test(w)) continue;
    if (!H3_AUS() && teile.some((x) => ((H4_AUS() || m[1] === "für") && istFormwort(x)) || x.length < 2)) continue; // „für MONAT MÄRZ“; nach Herrn/Frau verdeckt immer („Herrn TORE NEUHAUS“)
    out.push(w);
  }
  // Titel in GROSS („DR. MED. ENNO DISTELKAMP“)
  for (const m of text.matchAll(/(?<![\p{L}])(?:DR|PROF)\.(?:\s*(?:MED|DENT|JUR|RER|NAT|PHIL|ING|HABIL|H\.\s?C)\.)*\s+([A-ZÄÖÜ]{2,}(?:[ -][A-ZÄÖÜ]{2,}){0,2})(?![\p{L}])/gu)) out.push(m[1]);
  // „Dres. Distelkamp und Rabenhorst“ – jeder Name einzeln
  for (const m of text.matchAll(/(?<![\p{L}])Dres\.\s+([^\n]{3,90})/gu)) for (const t of m[1].split(/\s*,\s*|\s+und\s+|\s+u\.\s+|\s*&\s*/)) {
    const w = t.trim().replace(/^(?:med\.|dent\.)\s+/, "").replace(/[.;:].*$/, "").trim();
    if (/^\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+)?$/u.test(w) && !stelleWort(w) && !istStopp(w) && (H3_AUS() || !istFormwort(w))) out.push(w); else break;
  }
  // „Dipl.-Med. Wiebke Sandmoor“, „Zahnarztpraxis Rabenhorst“, „Apotheke Quittenbach“ – der Name, nicht Praxis/Apotheke
  if (!H3_AUS()) {
    for (const m of text.matchAll(/(?<![\p{L}])Dipl\.-?\s?(?:Med|Psych|Ing|Kfm|Päd)\.\s+(\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+){0,2})/gu)) out.push(m[1]);
    for (const m of text.matchAll(/(?<![\p{L}])(?:\p{L}*praxis|Apotheke|Kanzlei)\s+(\p{Lu}\p{Ll}{2,}(?:[ -]\p{Lu}\p{Ll}+)?)(?![\p{L}.])/gu)) { const w = m[1]; if (!istFormwort(w) && !stelleWort(w) && !istStopp(w) && !/^(?:Dr|Prof|am|im|an)$/i.test(w)) out.push(w); }
  }
  // „verheiratet mit Tjark Wolkenstein“, „Enno, geb. 1982“
  for (const m of text.matchAll(/(?:verheiratet|verh\.|geschieden|verwitwet)\s+mit\s+(\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+){0,2})/gu)) out.push(m[1]);
  // Runde 3 H1: „Erika Sandmoor, geb. Neuhaus“ – der Name VOR dem Geburtsnamen
  if (!H4_AUS()) for (const m of text.matchAll(/(?<![\p{L}])(\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+){1,2}),?[ \t]+geb\.[ \t]+\p{Lu}\p{Ll}/gu)) {
    const w = m[1]; if (!w.split(/[ -]/).some((x) => istFormwort(x) || HAUPTWORT_ENDE.test(x) || stelleWort(x) || istStopp(x))) out.push(w);
  }
  for (const m of text.matchAll(/(?<![\p{L}])(\p{Lu}\p{Ll}{2,}(?:[ -]\p{Lu}\p{Ll}+)?),?\s+geb\.\s+(?:am\s+)?\d/gu)) {
    const w = m[1]; if (!stelleWort(w) && !istStopp(w) && !KEIN_VORNAME.has(w.toLowerCase()) && !KEIN_NAMENSTEIL.has(w.toLowerCase())) out.push(w);
  }
  const zz = text.split("\n");
  zz.forEach((z, i) => {
    const m = z.match(/^\s*(?:Herrn?|Frau)(?:\s+(\S+(?:\s+\S+)?))?\s*$/u);
    if (!m || (m[1] && !m[1].split(/\s+/).every((x) => AMT_TITEL.test(x)))) return;
    const n = (zz.slice(i + 1).find((x) => x.trim()) || "").trim();
    if (/^\p{Lu}[\p{L}'-]+(?:[ \t]+\p{Lu}[\p{L}'-]+){0,2}$/u.test(n) && !FIRMA_IN_ZEILE.test(n) && !n.split(/\s+/).some((x) => istStopp(x) || stelleWort(x))) out.push(n);
  });
  return [...new Set(out)];
}

/** Einträge zu einem Wert unter einer Beschriftung (Art aus `feldArt`). „Tag und Ort der Geburt“: Datum und Ort getrennt. */
function feldEintraege(art: string, wert: string): Array<{ art: string; wert: string }> {
  const w = wert.replace(/[,;]+$/, "").trim();
  if (art === "GEBURT") {
    const d = w.match(/\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}/)?.[0]; const ort = w.replace(d || "", "").replace(/^[\s,–-]+|[\s,]+$/g, "");
    return [...(d ? [{ art: "GEBURTSDATUM", wert: d }] : []), ...(ort && /^\p{Lu}/u.test(ort) && (H6_AUS() || !nurBeschriftung(ort)) ? [{ art: "GEBURTSORT", wert: ort }] : [])];
  }
  if (art === "NAME" || art === "GEBURTSORT" || art === "ORT") return /^\p{Lu}/u.test(w) && !istStopp(w.split(/[\s,]+/)[0]) && !FIRMA_IN_ZEILE.test(w) && (H6_AUS() || !nurBeschriftung(w)) ? [{ art, wert: w }] : [];
  if (art === "ADRESSE" || art === "NUMMER") return /\d/.test(w) ? [{ art, wert: w }] : [];
  if (art === "GEBURTSDATUM") return /\d/.test(w) ? [{ art, wert: w }] : [];
  return [];
}

/** „MUSTERMANN, Erika“ / „MUSTER-FRAU, Eva Maria“ am Zeilenanfang (Formulare, Bescheinigungen): Nachname in GROSS, Komma, Vorname. */
const GROSS_KOMMA_RE = /(?:^|\n)[ \t]*(?:\d{1,2}[:.)](?!\d)\s*)?([A-ZÄÖÜ]{3,}(?:-[A-ZÄÖÜ]{2,})?),[ \t]+(\p{Lu}[\p{Ll}]+(?:[ -]\p{Lu}[\p{Ll}]+)?)[ \t]*(?=\n|$|,)/gu;
const KEIN_VORNAME = new Set("den im am vom zum zur bis und der die das januar februar märz april mai juni juli august september oktober november dezember".split(" "));
export function namenGross(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(GROSS_KOMMA_RE)) {
    const nach = m[1], vor = m[2];
    if (KEIN_VORNAME.has(vor.toLowerCase()) || KZ_NICHT.has(nach) || istStopp(vor) || stelleWort(vor) || stelleWort(nach)) continue;
    out.push(`${nach}, ${vor}`, nach, ...vor.split(/[ -]/));
  }
  // HS4 17.12. (Übersicht): „NACHNAME VORNAME“ in GROSS allein in der Zeile – unter einem Formularkopf („LOHNSTEUERKARTE 1988“), unter
  // „Herrn/Frau/An“ oder über der Anschrift. Überschriften wie „LETZTE MAHNUNG“ fallen über Formwort/Stelle/Stoppwort heraus.
  if (!H3_AUS()) {
    const zeilen = text.split("\n").map((z) => z.trim()).filter(Boolean);
    const KOPF = /(?:LOHNSTEUER|KARTE|BESCHEINIGUNG|AUSWEIS|NACHWEIS|BESCHEID|ABRECHNUNG|ANTRAG|ERKLÄRUNG|VERTRAG|MITGLIED|FORMULAR)/;
    for (const [i, z] of zeilen.entries()) {
      if (!/^[A-ZÄÖÜ]{3,}(?:-[A-ZÄÖÜ]{2,})?(?:\s+[A-ZÄÖÜ]{3,}(?:-[A-ZÄÖÜ]{2,})?){1,2}$/.test(z)) continue;
      const w = z.split(/\s+/);
      if (w.some((x) => istFormwort(x) || stelleWort(x) || KZ_NICHT.has(x) || istStopp(x) || KEIN_VORNAME.has(x.toLowerCase()) || istFeldwort(x))) continue;
      const vor = zeilen[i - 1] || "", nach = zeilen[i + 1] || "";
      const passt = (KOPF.test(vor) && vor === vor.toUpperCase()) || /^(?:Herrn?|Frau|An:?)$/i.test(vor) || /^\d{5}\s+\p{Lu}/u.test(nach) || /\p{L}[\p{L}.-]*\s?\d{1,4}\s?[a-z]?$/u.test(nach);
      if (passt) out.push(z, ...w);
    }
  }
  return [...new Set(out)];
}

/** Lesefehler-Nähe: Wörter im Text, die sich von einem bekannten Namensteil (ab 6 Buchstaben) um höchstens einen Buchstaben
 *  unterscheiden („Mustermarn“ zu „Mustermann“) – gleicher Anfangsbuchstabe, ohne Groß-/Kleinschreibung. */
function eins(a: string, b: string): boolean {
  if (a === b) return true;
  // zwei vertauschte Nachbarbuchstaben („Wendhuas“) zählen wie ein Fehler
  if (a.length === b.length) { const d = [...a].map((c, i) => c !== b[i] ? i : -1).filter((i) => i >= 0); if (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]) return true; }
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, f = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++f > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return f + (a.length - i) + (b.length - j) <= 1;
}
export function namenNah(text: string, teile: string[]): string[] {
  const h2 = !H2_AUS(); const norm = (x: string) => h2 ? falten(x) : x.toLowerCase();
  const bekannt = [...new Set(teile.map(norm).filter((t) => t.length >= (h2 ? 5 : 6)))];
  if (!bekannt.length) return [];
  const out = new Set<string>(), gesehen = new Set<string>(); teile = [...new Set(teile)];
  // 2.28.148: nur Namen vergleichen, die überhaupt gleich sein können (`ocrGleich` lässt nur c/e und c/o verschieden sein) – sonst wuchs die Zeit im Quadrat
  const schluessel = (x: string) => falten(x).replace(/[eo]/g, "c"), ohneUmlaut = (x: string) => x.replace(/[äÄ]/g, "a").replace(/[öÖ]/g, "o").replace(/[üÜ]/g, "u"), fach = new Map<string, string[]>();
  for (const t of teile) if (t.length >= 5) for (const k of new Set([schluessel(t), schluessel(ohneUmlaut(t))])) { const da = fach.get(k); if (da) da.push(t); else fach.set(k, [t]); }
  // mit Faltung auch Wörter mit Ziffern-Lesefehlern („SANDM00R“)
  for (const m of text.matchAll(h2 ? /(?<![\p{L}\p{N}⟦])[\p{L}0-9|]{5,}(?![\p{L}\p{N}])(?![^⟦⟧]{0,40}⟧)/gu : /(?<![\p{L}\p{N}⟦])\p{L}{5,}(?![\p{L}\p{N}])(?![^⟦⟧]{0,40}⟧)/gu)) {
    const w = m[0]; if (gesehen.has(w)) continue; gesehen.add(w); const k = norm(w);
    if (h2 && !/\p{L}/u.test(w)) continue;
    if (!H3_AUS()) {
      // nur großgeschriebene Wörter; Genitiv-s zählt mit („BRINKHOLMS“, „Sandmoors“)
      const ohneS = w.replace(/['’]?[sS]$/u, "");
      if (/^\p{Lu}/u.test(w) && ((fach.get(schluessel(w)) || []).some((t) => t.toLowerCase() !== w.toLowerCase() && ocrGleich(t, w)) || (ohneS !== w && (fach.get(schluessel(ohneS)) || []).some((t) => ocrGleich(t, ohneS))))) out.add(w);
      continue;
    }
    if (bekannt.some((b) => b !== w.toLowerCase() && b[0] === k[0] && eins(b, k))) out.add(w);
  }
  return [...out];
}

/** Wächter aus der Akte: Namensteile (ab 4 Buchstaben) und Straßen der Personen dürfen nach dem Verdecken nirgends mehr stehen –
 *  ganze Werte (mit Leerzeichen/Ziffern) ohne Rücksicht auf Groß-/Kleinschreibung, einzelne Namenswörter nur großgeschrieben und nach
 *  Angleichen der Lesefehler. Steht einer noch da, ist das ein Leck und nichts geht hinaus. */
/** Ein einzelnes Wort, das auch ein gewöhnliches Wort ist: Formwort, Hauptwort-Endung, steht im Text mit Artikel oder klein. */
function allerweltsName(text: string, v: string): boolean {
  if (v.length > 200) return false;
  if (!v || /\s/.test(v) || !/^\p{Lu}/u.test(v) || /^⟦/.test(v)) return false;
  const e = v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // N2 (Runde 4): „kommt klein vor“ nur als ganzes Wort im Satz – nicht in Mail-Adresse, Dateiname, Webadresse („ilka.wolkenstein(at)…“)
  const klein = () => H6_AUS() ? new RegExp(`(?<![\\p{L}])${e.toLowerCase()}(?![\\p{L}])`, "u") : new RegExp(`(?<![\\p{L}\\p{N}_/@-]|[\\p{L}\\p{N}]\\.)${e.toLowerCase()}(?![\\p{L}\\p{N}_/@-]|\\.[\\p{L}\\p{N}]|\\(at\\))`, "u");
  // F1 (Runde 7): „steht mit Artikel im Text“ zählt nicht, wenn eine Zeile dieser Unterlage das Wort als Namen führt („Herrn Sandmoor ⏎ Der
  // Sandmoor aus dem dritten Stock“) – außer es steht auf der festen Alltagsliste
  const mitArtikel = alsHauptwort(text, v) && (H8_AUS() || alltagsFest(v) || !text.split("\n").some((z) => nameInZeile(z, v)));
  return istFormwort(v) || HAUPTWORT_ENDE.test(v) || mitArtikel || (text.includes(v.toLowerCase()) && klein().test(text))
    // M6 (HS4 17.12.): vor einer Jahreszahl („Sommer 2026“) oder am Satzanfang vor einem kleinen Wort („Kurz gesagt“, „Lange dauert es“)
    || (!H5_AUS() && alltagsName(v) && new RegExp(`(?<![\\p{L}\\p{N}])${e}\\s+(?:19|20)\\d{2}(?!\\d)|(?:^|[.!?:]\\s+|\\n\\s*)${e}\\s+\\p{Ll}`, "u").test(text));
}
/** Nur dort ersetzen, wo das Wort als Name steht: genau so geschrieben (auch in GROSS), ganzes Wort, nicht im Platzhalter, ohne Artikel davor. */
/** Runde 6 (HS4): Ausnahmen für Namen aus ANDEREN Unterlagen/dem Profil nur noch für die vier Jahreszeiten (nach Artikel, vor Jahreszahl) und
 *  feste Fügungen („Kurz gesagt“, „Lange Zeit“, „Groß und Klein“ …); für Namen aus DIESER Unterlage bleibt die Artikel-Ausnahme, außer das
 *  Wort steht in derselben Zeile nach Herr/Frau/Familie oder in einem Namensfeld mit Doppelpunkt. */
const JAHRESZEIT = /^(?:Sommer|Winter|Frühling|Herbst)$/;
const FUEGUNG: Record<string, RegExp> = {
  kurz: /^\s+(?:gesagt|vor|nach|darauf|zuvor|danach|und\s+(?:gut|bündig))(?![\p{L}])/u, lange: /^\s+(?:Zeit|haben|hatte|hatten|her|Wartezeit\p{L}*|nicht)(?![\p{L}])/u,
  klein: /^\s+(?:gedruckt|geschrieben)(?![\p{L}])/u, stark: /^\s+(?:gestiegen|gesunken|erhöht|beschädigt|verschmutzt)(?![\p{L}])/u, groß: /^\s+und\s+[Kk]lein(?![\p{L}])/u,
};
const fuegung = (v: string, vor: string, nach: string) => !!FUEGUNG[v.toLowerCase()]?.test(nach) || (/^klein$/i.test(v) && /(?:^|[^\p{L}])Groß\s+und\s+$/u.test(vor));
const ARTIKEL_DAVOR = new RegExp(`(?:^|[^\\p{L}])(?:${ARTIKEL_VOR}|${ARTIKEL_GROSS})\\s+$`, "u");
/** Steht das Wort in DERSELBEN Zeile nach Herr/Frau/Familie oder in einem Namensfeld mit Doppelpunkt? */
const nameInZeile = (zeile: string, v: string) => new RegExp(`(?:Herrn?|Frau|Familie|(?:Familien|Nach|Vor|Geburts)?[Nn]ame[^:\\n]{0,20}:)\\s*(?:\\p{Lu}[\\p{Ll}.]+\\s+){0,2}${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(zeile);
function ortsErsetzen(text: string, v: string, tok: string, ausAnderen = true): string {
  const e = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const formen = [...new Set([v, v.toUpperCase()])].map(e).join("|");
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${formen})(?:s(?=[\\s.,;:!?)]|$))?(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "gu");
  if (H7B_AUS()) { // Gegenprobe: Stand 97d399f
    const ausnahmen = H6_AUS() || (ausAnderen && alltagsName(v) && !alsNameImText(text, v));
    return text.replace(re, (m, i: number, s0: string) => {
      const vor = s0.slice(0, i), nach = s0.slice(i + m.length);
      if (ausnahmen && ARTIKEL_DAVOR.test(vor)) return m;
      if (!H5_AUS() && ausnahmen && alltagsName(v) && (/^\s+(?:19|20)\d{2}(?!\d)/.test(nach) || (/^\s+\p{Ll}/u.test(nach) && /(?:^|[.!?:]\s+|\n\s*)$/u.test(vor)))) return m;
      return tok;
    });
  }
  return text.replace(re, (m, i: number, s0: string) => {
    const vor = s0.slice(0, i), nach = s0.slice(i + m.length);
    const zeile = s0.slice(s0.lastIndexOf("\n", i - 1) + 1, (s0.indexOf("\n", i) + 1 || s0.length + 1) - 1);
    if (ausAnderen) {
      if (JAHRESZEIT.test(v) && (ARTIKEL_DAVOR.test(vor) || /^\s+(?:19|20)\d{2}(?!\d)/.test(nach)) && !nameInZeile(zeile, v)) return m;
      if (fuegung(v, vor, nach)) return m;
      return tok;
    }
    // aus DIESER Unterlage: nach Artikel ein Sachwort („Die Steuerklasse wurde geändert“) – außer in derselben Zeile steht es als Name
    if (ARTIKEL_DAVOR.test(vor) && !nameInZeile(zeile, v)) return m;
    return tok;
  });
}
/** Feste Begriffe, die einen häufigen Nachnamen enthalten, aber kein Name sind (HS4/Klaus 17.12.2026: „Frau Müller“ verdecken,
 *  den Wein „Müller-Thurgau“ nicht). Nur diese Liste – sonst gilt: im Zweifel verdecken („Müller-Lüdenscheidt“ wird zu „⟦NAME-1⟧-Lüdenscheidt“). */
const FESTE_BEGRIFFE = ["Müller-Thurgau", "Müller-Milch", "Weber-Grill", "Fischer-Dübel", "Meyer-Werft"];
const FEST_RE = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${FESTE_BEGRIFFE.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}-])`, "gu");
const festeAus = () => !!(globalThis as { __festeBegriffeAus?: boolean }).__festeBegriffeAus;
/** Für Leck-Prüfungen: feste Begriffe zählen nicht als Name. */
const ohneFeste = (text: string) => (festeAus() ? text : text.replace(FEST_RE, "⟦FEST⟧"));
/** Vor dem Verdecken: feste Begriffe durch Merker ersetzen, danach zurück. */
function festeSchuetzen(text: string, erlaubt: readonly string[] = []): { text: string; zurueck: (t: string) => string } {
  if (festeAus()) return { text, zurueck: (t) => t };
  const liste: string[] = [];
  // „darf bleiben“ gilt auch für eine Straße („Berliner Platz 3“ als Treffpunkt). Ohne Hausnummer erlaubt heißt nicht mit Hausnummer erlaubt.
  const strassen = LECK_TEILE_AUS() ? [] : erlaubt.map((x) => x.trim()).filter((x) => x.length >= 5 && x.length <= 120 && /(?:stra(?:ß|ss)e|str\.?|weg|allee|platz|gasse|ring|damm|ufer|chaussee|markt|hof|graben|wall|promenade|stieg|pfad)(?:[ \t]*\d{1,4}[ \t]?[a-z]?)?$/iu.test(x)).sort((a, b) => b.length - a.length);
  for (const s of strassen) { const nr = /\d[ \t]?[a-z]?$/iu.test(s); text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}⟦-])${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[ \\t]+")}(?![\\p{L}\\p{N}-])${nr ? "" : "(?![ \\t]{0,3}\\d)"}`, "gu"), (m) => { liste.push(m); return `⟦FEST-${liste.length}⟧`; }); }
  const neu = text.replace(FEST_RE, (m) => { liste.push(m); return `⟦FEST-${liste.length}⟧`; });
  return { text: neu, zurueck: (t) => (liste.length ? t.replace(/⟦FEST-(\d+)⟧/g, (m, n) => liste[Number(n) - 1] ?? m) : t) };
}

/** 2.28.138 (Fund HS-WPP): bricht die Maske ab, nennt der Fehler nie den Text, den sie verdecken sollte – die Meldung der Laufzeit enthält sonst das Muster samt Klartext. */
export const MASKE_FEHLER = "Die Angaben ließen sich nicht sicher verdecken – es wurde nichts weitergegeben.";
export function ohneKlartext<T>(fn: () => T): T { try { return fn(); } catch (e) { if ((globalThis as { __maskeFehlerAlt?: boolean }).__maskeFehlerAlt) throw e; throw new Error(MASKE_FEHLER); } }
/** Ein gespeicherter Wert ab dieser Länge ist für ein Muster zu groß: genau so ersetzt bzw. gesucht, nicht in Schreibweisen. */
const LANGER_WERT = 1000;
export const leckAusProfil = (text: string, profil: MaskeProfil): string | null => ohneKlartext(() => leckProfilKern(text, profil));
function leckProfilKern(text: string, profil: MaskeProfil): string | null {
  const wert = (v: string) => (LECK_TEILE_AUS() ? v : ebnen(v)).trim();
  text = ohnePlatzhalter(ohneFeste(ebnen(namenTrennen(text, profil.personen))));
  const nie = new Set([...(profil.nieVerdecken || []), ...profil.stellen].map((w) => wert(w).toLowerCase()));
  const werte = new Set<string>();
  for (const v of nummerStellen(text, [...profil.personen, ...(profil.zusatz || [])])) if (!nie.has(v.toLowerCase())) return v;
  for (const v of [...profil.personen, ...(profil.zusatz || [])]) {
    const w = wert(v); if (w.length < 4 || nie.has(w.toLowerCase())) continue;
    if (w.length > LANGER_WERT) { if (text.includes(w)) return w; continue; }
    werte.add(w);
    if (!/[@\d]/.test(w)) for (const t of w.split(/[\s,-]+/)) if (t.length >= 4 && /^\p{Lu}/u.test(t) && !istStopp(t) && !KEIN_NAMENSTEIL.has(t.toLowerCase()) && !nie.has(t.toLowerCase())) werte.add(t);
  }
  if (!H2_AUS()) {
    // 2.28.123 zweite Härtung: ein einzelnes Namenswort zählt nur großgeschrieben („Anliegen ernst“ ist kein Leck zu „Ernst Lange“);
    // vor dem Vergleich Lesefehler angleichen und getrennte/gesperrte Schreibung zusammenziehen.
    const t = zusammenziehen(text).replace(/⟦[^⟧]*⟧/g, " ");
    // 2.28.123 Runde 3: nur das Genitiv-s abschneiden („Kleines“ ist nicht „Klein“); mit Artikel davor ist es ein Hauptwort („Der Bauer“)
    const woerter = H3_AUS()
      ? [...t.matchAll(/(?<![\p{L}\p{N}])[\p{Lu}][\p{L}0-9|'’-]*(?![\p{L}\p{N}])/gu)].map((m) => m[0].replace(/(?:['’]s|s|es|n)$/u, (e, o, all) => all.length - e.length >= 4 ? "" : e))
      : [...t.matchAll(/(?<![\p{L}\p{N}])[\p{Lu}][\p{L}0-9|'’-]*(?![\p{L}\p{N}])/gu)].filter((m) => !/(?:^|[^\p{L}])(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|im|am|vom|zum|zur|beim|ins)\s+$/iu.test(t.slice(Math.max(0, (m.index || 0) - 12), m.index || 0))).flatMap((m) => [m[0], m[0].replace(/['’]?s$/u, "")]);
    // 2.28.137: jeder Teil zählt auch einzeln – „Testfeld-Probewald“, „Mail-Testfeld-Ordner“, „Testfeld|42“, „Testfeld2024“
    const einzeln = LECK_TEILE_AUS() ? [] : woerter.flatMap((w) => w.split(/[-'’|]+/).flatMap((x) => { const y = x.replace(/\d+$/, ""); return [x, y, y.replace(/s$/u, "")]; })).filter((x) => /^\p{Lu}/u.test(x));
    const gefaltet = new Set([...woerter, ...einzeln].map(falten));
    for (const w of werte) {
      if (/\s|\d|@/.test(w)) {
        // N3 (Runde 4): ganze Namen, Anschriften, Nummern in jeder Schreibung („tore sandmoor“, „DEICHWEG 12“, „vs-2024-ab1234“), ganze Namen auch mit . _ -
        const re = H6_AUS() ? new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "u")
          : new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, /\d/.test(w) ? "\\s+" : "[\\s._-]+")}(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "iu");
        if (re.test(text)) return w;
      } else if (gefaltet.has(falten(w))) return w;
    }
    return null;
  }
  for (const w of werte) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}(?:s|es|n|['’]s)?(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "iu");
    if (re.test(text)) return w;
  }
  return null;
}

/** Nummern und Angaben, die Modul 25 nicht kennt – nur mit stimmender Prüfziffer oder mit Feldwort davor. */
/** 2.28.138 (Fund Workflow PDF Pro): Rufnummern ohne „Tel.“ mit Klammern, Punkten oder gruppierter Vorwahl – „+49 (0) 4321 987654“, „0049 (0) 171 …“, „(0 43 21) 98 76 54“, „04321.987654“.
 *  Zeichen für Zeichen gelesen (höchstens 40), kein Muster über mehrere Gruppen. Schalter `__maske15Aus` = alter Stand. */
const M15_AUS = () => !!(globalThis as { __maske15Aus?: boolean }).__maske15Aus;
/** Direkt hinter einer Zahl beginnt eine Rufnummer nur nach einem Datum, einer Uhrzeit, „4711, “ oder einer alleinstehenden kurzen Zahl oder Jahreszahl („Nr. 5 0049 …“) – sonst ist es eine
 *  Gruppe aus IBAN oder Kontonummer („DE89 3704 0044 …“, „12 34 0049 …“). Mit „+“ immer. (Fund Private Akte) */
const RUF_DAVOR = /(?:(?<!\d)(?:(?:19|20)\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}-\d{1,2}-(?:19|20)?\d{2}|\d{1,2}\/\d{1,2}\/(?:19|20)?\d{2}|(?:19|20)\d{2}-\d{2}),?[ \t]{1,3}|(?<!\d)\d{1,2}\.[ ]?\d{1,2}\.(?:[ ]?(?:\d{4}|\d{2}))?,?[ \t]{1,3}|(?<!\d)\d{1,2}:\d{2},?[ \t]{1,3}|\p{N},[ \t]{1,3}|(?<!\p{N}[ .,/:-]{0,2})(?:(?:19|20)\d{2}|\d{1,2})[ \t]{1,3})$/u;
const RUF_ANFANG_RE = /(?<![\p{L}\p{N}_@/-])(?:\(?\+(?=\d)|\(?00(?=[ ]?[1-9])|\(?0(?=[ ]?\d))/gu;
const RUF_EINHEIT = /^[ \t]?(?:Euro|Tage?n?|Wochen?|Monate?n?|Jahre?n?|Stunden?|Minuten?|Stück|Stk\.?|Uhr|km|kg|kWh|cm|qm|m[²³]?|x|mal|Personen)(?![\p{L}])/u;
// ── 2.28.138 (Funde Private Akte, Familienbüro, Private Brain Pro): Rufnummern ohne Stichwort in jeder Schreibweise und Umgebung – am Satzende, hinter Komma, Strich, Schrägstrich, Datum oder
//    „Nr. 4711,“, in einem Stück („01712345678“), zwei hintereinander. Ein Durchgang: Gruppen von Ziffern sammeln, dann vom längsten Ende zurück, bis dahinter nichts mehr dazugehört.
//    Schalter `__rufAlt` = alter Stand. ──
const RUF_START = /(?:(?<![\p{L}\p{N}_@⟦])|(?<=(?<!\p{L})(?:[Tt]ele(?:fon|fax)|TELE(?:FON|FAX)|[Ff]ax|FAX|[Tt]el|TEL|[Ff]on|[Mm]obil|MOBIL|[Hh]andy|HANDY)))(?:\(?\+[ ]?(?=[1-9])|\(?00[ ]?(?=[1-9])|\(?0(?=[ ]?[1-9]))/gu;
/** Kein Anfang einer Rufnummer: Datum („03.01.2027“, „03-01-27“), Monat/Jahr („01/2026“) oder Zehnergruppen („01 02 03 04“). */
const RUF_KEIN_START = /^0\d(?:([./-])[ ]?(?:0?[1-9]|1[0-2])\1[ ]?(?:(?:19|20)\d{2}|\d{2})(?!\d)|[./-](?:19|20)\d{2}(?!\d)|(?:[ ]\d{2}){3,}(?!\d)|:\d{2})/;
/** Nummern mit eigenem Namen, die in einem Stück geschrieben sind, bleiben, was sie sind („Rechnung 0312345678“). */
const RUF_ANDERE = /(?:Rechnung|Beleg|Bestell|Auftrag|Artikel|Art\.|EAN|ISBN|Vorgang|Lieferschein|Seriennummer|Sendung|Paket)[\p{L}]*[ .:-]*(?:Nr\.?|Nummer)?[ .:#]*$/iu;
/** 2.28.139 (Funde Private Akte, Workflow PDF Pro): eindeutig als Rufnummer geschrieben – Vorwahl in Klammern, mit Schrägstrich oder abgesetzt vor mindestens fünf Ziffern, 0049 mit (0) oder Vorwahl.
 *  So gilt sie auch direkt hinter einer allein stehenden Zahl („Raum 312 04321 / 98 76 54“, „3. Januar 2027 …“) oder hinter „4711-“ und „4711.“. Schalter `__rufKlarAlt` = alter Stand. */
const RUF_KLAR = /^(?:\(0|0(?:0[ ]?4[139](?:[ ]?\(0\)|[ /-]?[1-9]\d{1,4}[ /-]{1,3}\d{5}|[ ]?[1-9]\d{8,10}(?!\d))|[1-9]\d{1,3}(?:[ ]?\/[ ]?\d{2}[ ]?\d{2}|[ ]?[-–][ ]?\d{5}|[ ]\d{5}|\.\d{5,}(?!\d))|[ ]\d{2}[ ]\d{2}[ ]?\/[ ]?\d{2}))/;
const RUF_ALLEIN = /(?<![\p{L}\p{N}]|\d[ \t./,:-]{1,2})\d{3,5}[ \t]{1,2}$/u;
/** „Version 0123.45678“, „Artikel 0431.12345“: hinter diesen Wörtern ist eine Zahl mit Punkt keine Rufnummer. */
const RUF_PUNKT_SACHE = /(?<!\p{L})(?:Version|Fassung|Modell|Typ|Teile?|Code|Charge|Zeichnung|Artikel|Art\.|Serien|Bestell|Rechnung|Material|Produkt)(?:s?-?(?:nummer|nr\.?))?[ .:-]*(?:(?:Nr\.?|Nummer)[ .:#]*)?$/iu;
const RUF_KLAR_ALT = () => !!(globalThis as { __rufKlarAlt?: boolean }).__rufKlarAlt;
export function rufNummern(text: string): string[] {
  const aus: string[] = []; if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __rufAlt?: boolean }).__rufAlt) return aus;
  let bis = 0;
  for (const m of text.matchAll(RUF_START)) {
    const ab = m.index!, plus = m[0].includes("+"), land = plus || m[0].includes("00"); if (ab < bis) continue;
    const vor = text.slice(Math.max(0, ab - 24), ab), ganz = text.slice(ab, ab + 48);
    const klar = !RUF_KLAR_ALT() && RUF_KLAR.test(ganz); if (RUF_KLAR_ALT() && /\p{L}$/u.test(vor)) continue;
    if (!plus && RUF_KEIN_START.test(ganz)) continue;
    if (!plus && /(?<!\d)\d{1,2}\.[ ]?$/.test(vor) && /^\d{1,2}\.[ ]?(?:\d{4}|\d{2})(?!\d)/.test(ganz)) continue; // der Monat in „03. 01. 2027“
    if (!klar && /(?<!\d)(?:19|20)\d{2}[-/.]$/.test(vor) && /^\d{1,2}(?:[-/.]\d{1,2})?(?!\d)/.test(ganz) || /(?<!\d)(?:19|20)\d{2}[-/.]\d{1,2}[-/.]$/.test(vor) && /^\d{1,2}(?!\d)/.test(ganz)) continue; // Monat und Tag in „2027/01/03“
    // Hinter einer Zahl nur, wo es keine Gruppe aus IBAN oder Kontonummer sein kann; ein Punkt oder Strich dazwischen gehört zur selben Nummer – außer vor Mobilnummer oder Landesvorwahl
    if (!RUF_KLAR_ALT() && /^0\d{1,4}\.\d/.test(ganz) && RUF_PUNKT_SACHE.test(vor)) continue;
    if (!plus && /\d[ \t]*$/.test(vor) && !RUF_DAVOR.test(vor) && !(klar && RUF_ALLEIN.test(vor))) continue;
    if (!plus && !klar && (/\d\.[ \t]?$/.test(vor) && !RUF_DAVOR.test(vor) || /\d-$/.test(vor) && !/^\(?0(?:0[ ]?4[139]|1[5-7])/.test(ganz))) continue;
    // Gruppen sammeln
    const gruppen: Array<{ ende: number; ziffern: number; laenge: number; trenner: string }> = []; let i = ab, ziffern = 0, trenner = "";
    while (i < text.length && i < ab + 44) {
      if (/\d/.test(text[i])) { let k = i; while (k < text.length && k < i + 20 && /\d/.test(text[k])) k++; ziffern += k - i; gruppen.push({ ende: k, ziffern, laenge: k - i, trenner }); i = k; trenner = ""; if (ziffern > 24) break; continue; }
      if (!/[ \t()/.–+-]/.test(text[i]) || trenner.length >= 3 || (text[i] === "+" && i > ab + 1) || (text[i] === "." && trenner.includes("."))) break;
      // eine zweite Nummer beginnt: „0171 9876543 / 04321 987654“
      if (gruppen.length && ziffern >= 9 && /[ \t/–-]/.test(text[i])) { const rest = text.slice(i, i + 26).replace(/^[ \t/–-]+/, ""); if (/^\(?(?:\+\d|0)/.test(rest) && ((rest.match(/^[\d ()+/-]+/)?.[0] || "").match(/\d/g) || []).length >= 9) break; }
      trenner += text[i]; i++;
    }
    if (!gruppen.length) continue;
    if (!plus && (land ? /^\(?00[ ](?!4[139])/.test(ganz) : gruppen[0].laenge === 2 && !m[0].startsWith("(")) || /(?:konto|kto)\p{L}*\.?(?:[- ]?(?:nr\.?|nummer))?[ ]?[:.]?[ ]*$/iu.test(vor)) continue; // „00 3404 …“ (Sendung), „01-07“, „06 -09“; Kontonummern haben ihre eigene Regel
    const stueck = gruppen[0].laenge === gruppen[0].ziffern && gruppen.length === 1, min = land ? (plus ? 9 : 11) : 9, max = land ? 15 : 13;
    if (stueck && !plus) { const n = gruppen[0].laenge, z = ganz.replace(/^\(/, ""); // in einem Stück: Mobilnummer, Vorwahl mit 10 bis 12 Ziffern, 0049 …
      if (!(land ? /^00(?:49|41|43)\d{9,11}(?!\d)/.test(z) : n >= 10 && n <= 12) || RUF_ANDERE.test(vor)) continue; }
    if (!land && gruppen.length >= 4 && gruppen.slice(0, 4).every((g) => g.laenge === 4)) continue; // Kassenzeichen, Kartennummer
    for (let g = gruppen.length - 1; g >= 0; g--) {
      const e = gruppen[g].ende, n = gruppen[g].ziffern, nach = text.slice(e, e + 14); let wert = text.slice(ab, e);
      if (n < min) break; if (n > max) continue;
      if (wert.startsWith("(") && !wert.includes(")")) wert = wert.slice(1);
      if (/^(?:[\p{L}\p{N}_@]|[.,:]\d)/u.test(nach)) continue; // hier geht die Zahl weiter („12,50“)
      if (/(?<!\d)\d{1,2}\.[ ]?\d{1,2}\.[ ]?(?:\d{2}|\d{4})(?!\d)|(?<!\d)(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}(?!\d)|[ (](?:19|20)\d{2}-\d{1,2}(?:-\d{1,2})?$/.test(wert)) continue; // Datum, Zeitraum
      const tausender = /^\+?\d{1,3}(?:[ .]\d{3})+$/.test(wert);
      if (/^[ ]?(?:€|EUR|%)/.test(nach) || RUF_EINHEIT.test(nach)) { if (tausender) break; // ein Betrag
        const davor = g > 0 ? gruppen[g - 1].ziffern : 0; if (davor >= min && gruppen[g].laenge <= 3) continue; if (stueck) break; } // „0171 9876543 7 Tage“
      if (plus && tausender && wert.includes(".")) break;
      if (/\./.test(wert) && !land && !/^\(?0\d{2,4}\)?[. ]{1,2}\d{3,}/.test(wert)) continue;
      aus.push(wert); bis = e; break;
    }
  }
  return aus;
}
export function telefonSuchen(text: string): string[] {
  const neu = rufNummern(text), aus: string[] = []; if (M15_AUS()) return neu;
  for (const m of text.matchAll(RUF_ANFANG_RE)) {
    const vor = text.slice(Math.max(0, m.index! - 20), m.index!); if (/\p{N}[ .,/:-]$/u.test(vor) && ((globalThis as { __rufDavorAlt?: boolean }).__rufDavorAlt || !(m[0].includes("+") || RUF_DAVOR.test(vor)))) continue;
    if (/(?<!\d)\d{1,2}\.[ ]?$/.test(vor) && /^\d{1,2}\.[ ]?(?:\d{4}|\d{2})(?!\d)/.test(text.slice(m.index!, m.index! + 12)) && !(globalThis as { __rufDavorAlt?: boolean }).__rufDavorAlt) continue; // der Monat in „03. 01. 2027“
    if (/^0\d([-/])(?:0?[1-9]|1[0-2])\1(?:19|20)\d{2}(?!\d)/.test(text.slice(m.index!, m.index! + 12)) && !(globalThis as { __rufDavorAlt?: boolean }).__rufDavorAlt) continue; // „03-01-2027“ ist ein Datum
    if (!RUF_KLAR_ALT() && /^0\d{1,4}\.\d/.test(text.slice(m.index!, m.index! + 8)) && RUF_PUNKT_SACHE.test(text.slice(Math.max(0, m.index! - 24), m.index!))) continue;
    const ab = m.index!, vorn = m[0].replace("(", ""), enden: number[] = []; let ziffern = 0, luecke = 0, leer = false, ende = -1;
    for (let i = ab; i < text.length && i < ab + 40; i++) {
      const c = text[i];
      if (c >= "0" && c <= "9") { if (leer && ende > 0) enden.push(ende); ziffern++; luecke = 0; leer = false; ende = i + 1; if (ziffern > 15) { ende = -1; break; } }
      else if (i === ab || (/[ \t()/.+–-]/.test(c) && ++luecke <= 3 && !(c === "+" && i > ab + 1))) { if (i > ab && /[ \t/–-]/.test(c)) leer = true; continue; } else break;
    }
    if (ende > 0) enden.push(ende);
    let ganz = ""; // „+49 (0) 4321 987654 €“: mit Klammer, Schrägstrich oder 0 vorn ist die ganze Zahl kein Betrag
    // Vom längsten Ende zur letzten vollen Gruppe zurück: „+49 (0) 4321 987654 12,00 EUR“, „… 7 Tage“, „… 12.03.2026“ – die letzte Zahl gehört nicht mehr zur Nummer (Fund Private Akte)
    for (let k = enden.length - 1; k >= 0; k--) {
      const e = enden[k], nach = text.slice(e, e + 14), gekuerzt = k < enden.length - 1 || ziffern > 15; let wert = text.slice(ab, e); if (wert.startsWith("(") && !wert.includes(")")) wert = wert.slice(1);
      const n = wert.replace(/\D/g, "").length; if (vorn === "0" ? n < 9 : vorn === "00" ? n < 11 : n < 9) break;
      if (/^(?:[\p{L}\p{N}]|[.,]\d|[ ]?(?:€|EUR|%))/u.test(nach) || RUF_EINHEIT.test(nach) || (/^\.[ \t]\p{Lu}\p{Ll}/u.test(nach) && /\d{6,}[ \t]\d{1,2}$/.test(wert))) { if (/^\+?\d{1,3}(?:[ .]\d{3})+$/.test(wert)) break; if (!gekuerzt && !/^(?:[\p{L}\p{N}]|[.,]\d)/u.test(nach) && !(globalThis as { __rufDavorAlt?: boolean }).__rufDavorAlt && (/[()/]/.test(wert) || /^0(?:\d{2,}|[ ]\d)/.test(wert) && !/\.\d{1,4}$/.test(wert)) && !/\d{5,}[ \t]\d{1,3}$/.test(wert) && !/\d{1,2}\.\d{1,2}\.\d{2}|\d\/(?:19|20)\d{2}(?!\d)/.test(wert)) ganz = wert; continue; } // „+12 000 000 000 Euro“ ist ein Betrag
      if (/(?<!\d)\d{1,2}\.[ ]?\d{1,2}\.[ ]?(?:\d{2}|\d{4})(?!\d)|(?<!\d)\d{1,2}\/(?:19|20)\d{2}(?!\d)/.test(wert)) continue; // Datum, Zeitraum
      if (gekuerzt && vorn === "00" && !/^\(?00[1-9]/.test(wert)) break; // lange Zahlenreihen mit 0 vorn sind keine Rufnummer
      if (vorn === "0" ? /[()/]/.test(wert) || /^0\d{2,4}\.\d{5,}$/.test(wert) : vorn === "00" ? /\D/.test(wert) : true) { aus.push(wert); ganz = ""; break; }
    }
    if (ganz) aus.push(ganz);
  }
  return [...neu, ...aus.filter((x) => !neu.some((n) => x !== n && x.includes(n)))]; // „0171 … / 0171“ über zwei Nummern hinweg gilt nicht
}
/** Eine gespeicherte Nummer (ab sieben Ziffern, höchstens zwei Buchstaben) in jeder Schreibweise: zwischen zwei Zeichen bis zu drei andere, bei Rufnummern Vorwahl national oder mit Land. */
export function nummerStellen(text: string, werte: readonly string[]): string[] {
  const aus: string[] = []; if (M15_AUS()) return aus;
  const L = "[^\\p{L}\\p{N}⟦⟧]{0,3}"; let flach: string | undefined;
  for (const w of werte) {
    const roh = w.trim(), dicht = roh.replace(/[^\p{L}\p{N}]/gu, ""), z = dicht.replace(/\D/g, ""); if (z.length < 7 || dicht.length - z.length > 2 || dicht.length > 40) continue;
    const ruf = /^\(?(?:\+|0)/.test(roh) && dicht === z, kern = ruf ? z.replace(/^(?:00)?49(?=\d{8})|^\+?0(?=[1-9])/, "").replace(/^0/, "") : dicht; if (kern.length < 6) continue;
    if (!(flach ??= text.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase()).includes(kern.toLowerCase())) continue; // kommt nicht vor: kein Muster bauen (viele Werte, lange Texte)
    const vorn = ruf ? `(?:\\(?(?:\\+|00)${L}4${L}9${L})?(?:\\(?0${L})?\\(?` : "";
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${vorn}${[...kern].join(L)}(?![\\p{L}\\p{N}])`, "giu");
    for (const m of text.matchAll(re)) aus.push(m[0]);
  }
  return aus;
}
/** 2.28.139: Mitglieder- und Adresslisten („Vorname Nachname, Birkenstieg 4, 25813 Husum“, mindestens drei verschiedene): vor Straße, Postleitzahl und Ort steht eine Person, auch wenn ihr Vorname
 *  nicht in der Liste ist. Eine einzelne solche Zeile kann ebenso gut ein Briefkopf sein („Discount Probe, Am Markt 3, …“) – dort entscheiden die übrigen Regeln. Schalter `__nameVorAnschriftAlt` = alter Stand. */
const NAME_VOR_ANSCHRIFT = /(?<![\p{L}\p{N}@._/-])(⟦[A-Z]{3,10}-\d{1,5}⟧|(?:\p{Lu}\p{Ll}{1,30}(?:-\p{Lu}\p{Ll}{1,30})?[ ]+){1,3}(?:(?:von|van|de|der|den|dem|zu|zum|zur)[ ]+){0,2}\p{Lu}\p{Ll}{1,30}(?:-\p{Lu}\p{Ll}{1,30})?)[ ]?[,;|\t][ ]*(?=\p{Lu}[\p{L}.' -]{2,50}[ ]\d{1,4}[ ]?[a-zA-Z]?[ ]?[,;|\t][ ]*(?:D[- ])?\d{5}[ ]+[\p{Lu}⟦])/gu;
export function namenVorAnschrift(text: string): string[] {
  const aus: string[] = [], alle = new Set<string>(); if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __nameVorAnschriftAlt?: boolean }).__nameVorAnschriftAlt) return aus;
  for (const m of text.matchAll(NAME_VOR_ANSCHRIFT)) {
    if (m[1].startsWith("⟦")) { alle.add(m[1]); continue; } // schon verdeckt, zählt als Eintrag
    let w = m[1].split(/[ ]+/); while (w.length > 2 && sachwort(w[0])) w = w.slice(1);
    if (w.length < 2 || sachwort(w[0]) || w.some((x) => istFeldwort(x) || FIRMA_IN_ZEILE.test(x))) continue; // „Wendhaus“, „Brookmoor“ sind hier Nachnamen
    aus.push(w.join(" ")); alle.add(w.join(" "));
  }
  return alle.size >= 3 ? [...new Set(aus)] : [];
}
/** Postleitzahl und Ort als eigene Zeile. Der Ort kann schon verdeckt sein, wenn er aus einer anderen Unterlage in der Zuordnung steht (Fund Datei-Organizer 23.12.2026: dann blieb die
 *  Straße darüber lesbar). Schalter `__ortVerdecktAlt` = alter Stand. */
const ortszeile = () => ((globalThis as { __ortVerdecktAlt?: boolean }).__ortVerdecktAlt ? /^\s*(?:D-)?\d{5}\s+\p{Lu}/u : /^\s*(?:D-)?\d{5}\s+[\p{Lu}⟦]/u);
// ── 2.28.148 (Fund BookLedgerPro): Diagnosen nach ICD-10. „Diagnose: I10.90 G, E11.9“ verdeckte nur den ersten Code – das Zusatzkennzeichen mit Leerzeichen davor beendete die Liste.
//    Hinter einer Beschriftung („Diagnosen“, „Dauerdiagnosen“, „ICD-10“ …) gilt jeder Code bis zur nächsten Leerzeile; ohne Beschriftung ein Code mit Punkt und Kennzeichen („F32.1 G“) immer,
//    ein Code mit Punkt allein nur, wenn der Text von Krankheit handelt („Schraube M10.5“ bleibt lesbar). Schalter `__icdAlt` = alter Stand. ──
const ICD_CODE = "[A-Z][ ]?\\d{2}(?:[ ]?\\.[ ]?(?:\\d{1,2}|-))?[+*†!]?", ICD_KENN = "[ ]?[GVAZ](?:[ ]?[RLB])?(?![\\p{L}\\p{N}])";
const ICD_LABEL = /(?<!\p{L})(?:ICD(?:[ -]?(?:9|10|11))?(?:[ -]?GM)?(?:-?(?:Codes?|Schlüssel|Nr\.?))?|(?:\p{L}+-?)?diagnosen?(?:-?(?:codes?|schlüssel|liste))?|DG\.|Diagn?\.|AU-?begründend\p{L}*|AU(?=[ ]?:)|Arbeitsunfähig\p{L}*)(?!\p{L})/giu;
const KRANK = /(?<!\p{L})(?:diagnos|erkrank|krank|patient|arzt|ärzt|praxis|klinik|befund|behandl|therap|attest|arbeitsunfähig|leidet|psych|medizin|rezept|reha|pflegegrad|überweisung an)/iu;
const ICD_MUSTER = () => new RegExp(`(?<![\\p{L}\\p{N}.⟦-])(${ICD_CODE})(${ICD_KENN})?(?![\\p{L}\\p{N}]|[.,]\\d)`, "gu");
/** Alle Codes einer Tabellenzelle unter „ICD-10“ oder „Diagnose“. */
const icdCodes = (zelle: string): string[] => [...zelle.matchAll(ICD_MUSTER())].map((m) => m[1] + (/^\p{L}+/u.exec(m[2] || "")?.[0] || ""));
export function diagnoseCodes(text: string): string[] {
  const aus = new Set<string>();
  if ((globalThis as { __icdAlt?: boolean }).__icdAlt) { for (const m of text.matchAll(/(?:ICD(?:-10)?(?:-GM)?|Diagnosen?|Dg\.)\s*:?\s*((?:[A-TV-Z]\d{2}(?:\.\d{1,2})?[GVAZRLB]?\s*[,;]?\s*)+)/g)) for (const c of m[1].match(/[A-TV-Z]\d{2}(?:\.\d{1,2})?[GVAZRLB]?/g) || []) aus.add(c); return [...aus]; }
  const code = ICD_MUSTER(), nimm = (t: string, gut: (c: string, kenn: boolean) => boolean) => { for (const m of t.matchAll(code)) if (gut(m[1], !!m[2])) aus.add(m[1] + (/^\p{L}+/u.exec(m[2] || "")?.[0] || "")); }; // „I10.90G“ ist ein Wort
  for (const m of text.matchAll(ICD_LABEL)) { const ab = (m.index || 0) + m[0].length, rest = text.slice(ab, ab + 1500), ende = rest.search(/\n[ \t]*\n(?![ \t]*[A-Z]\d{2})/); nimm(ende < 0 ? rest : rest.slice(0, ende), () => true); }
  const krank = KRANK.test(text); nimm(text, (c, kenn) => /\./.test(c) && (kenn || krank));
  return [...aus];
}
export function maskeFunde(text: string): Fund[] {
  const out: Fund[] = [];
  const nimm = (re: RegExp, type: string, pruef?: (v: string) => boolean, gruppe = 0) => {
    for (const m of text.matchAll(re)) { const v = (m[gruppe] || "").trim(); if (v && (!pruef || pruef(v))) out.push({ type, value: v }); }
  };
  nimm(/(?<![\d])[1-9]\d(?:[ /]?\d{3}){3}(?![\d])/g, "STEUERID", istSteuerId);
  // 2.28.123 (DO, Klaus' KI-Fund 17.12.: „Identifikationsnummer 12 345 678 901“ auf einer erfundenen Lohnsteuerbescheinigung blieb
  // stehen – die Prüfziffer stimmte nicht): mit Feldwort davor gilt jede 11-stellige Nummer als Steuer-ID (Lesefehler, Probe-Daten).
  if (!(globalThis as { __maskeSteuerIdAlt?: boolean }).__maskeSteuerIdAlt)
    nimm(/(?:Steuer-?\s?Id(?:entifikations(?:nummer|nr\.?))?|steuerliche[nr]?\s+Identifikationsnummer|Identifikations-?(?:nummer|nr\.?)|\bIdNr\.?|\bID-Nr\.?|\bTIN)\s*[:.]?\s*([1-9]\d(?:[ /.]?\d{3}){3})(?![\d])/gi, "STEUERID", undefined, 1);
  // DO 17.12.2026: Aktenzeichen/Geschäftszeichen/Ihr Zeichen nach dem Feldwort GANZ als ⟦AKTENZEICHEN-n⟧ (gleicher Wert = gleicher Platzhalter,
  // für das Ausschlussverfahren); bisher blieb „Az.: 3 C 1234/25“ lesbar oder nur ein Teil wurde verdeckt. Nur mit Ziffer.
  if (!H5_AUS()) {
    // HS4 A1: nur das Zeichen selbst – Teile mit Ziffer, Schrägstrich, Bindestrich oder kurze Großbuchstaben-Gruppen („3 C 1234/25“, „II-4 512/2026“,
    // „KD 2024 118833“); Ende am ersten gewöhnlichen Wort, Komma, Gedankenstrich, Doppelpunkt oder zwei Leerzeichen; direkt nach dem Feldwort
    // oder in der Folgezeile. Termin, Frist und Betrag dahinter bleiben lesbar.
    const MIT_ZIFFER = "[A-Za-zÄÖÜäöü0-9./-]*\\d[A-Za-z0-9ÄÖÜäöü./-]*";
    const KERN = `(?:${MIT_ZIFFER}|(?:[A-ZÄÖÜ]{1,3}|[A-ZÄÖÜ][a-zäöü])(?=[ \\t]+${MIT_ZIFFER}))(?![\\p{L}\\p{N}])`;
    // Runde 5: ein Datum gehört nur als SPÄTERER Teil nicht dazu und nur vor Leerzeichen/Zeilenende („Az.: 12.03.26-4471“ ist ganz das Zeichen);
    // eine Uhrzeit („10:30 Uhr“) nie
    const TEIL = H7_AUS() ? `(?!\\d{1,2}\\.\\d{1,2}\\.(?:\\d{4}|\\d{2})(?![\\d.]))${KERN}` : `(?!\\d{1,2}\\.\\d{1,2}\\.(?:\\d{4}|\\d{2})(?=[ \\t]|\\n|$))(?!\\d{1,2}:\\d{2})${KERN}`;
    const TEIL0 = H7_AUS() ? TEIL : `(?!\\d{1,2}:\\d{2})${KERN}`;
    const FELD = "(?:Aktenzeichen|(?<![\\p{L}])(?:Az|AZ|Gz)\\.?|Geschäftszeichen|Gesch\\.-?\\s?(?:Z|Zeichen)\\.?|(?:Ihr|Ihre|Unser|Unsere|Mein)\\s+Zeichen|Kassenzeichen)";
    for (const m of text.matchAll(new RegExp(`${FELD}[ \\t]*[:.]?(?:[ \\t]*|[ \\t]*\\n[ \\t]*)(${TEIL0}(?:[ \\t]${TEIL})*)`, "gu"))) {
      const v = m[1].replace(/[.:]+$/, "").trim();
      if (/\d/.test(v) && v.length <= 40) out.push({ type: "AKTENZEICHEN", value: v });
    }
  }
  nimm(/\b[A-Z]\d{9}\b/g, "KVNR", istKvnr);
  if (!M11_AUS()) {
    nimm(KVNR_GRUPPEN_RE, "KVNR");
    nimm(KARTE_RE, "KARTE", istKartenNr);
    // Datei-Organizer 22.12.2026: Vorwahl in Klammern oder Handynummer am Stück ohne Feldwort; deutsche IBAN mit Lesefehler (Prüfziffer passt nicht)
    nimm(TELEFON_KLAMMER_RE, "TELEFON");
    nimm(HANDY_RE, "TELEFON");
    for (const v of telefonSuchen(text)) out.push({ type: "TELEFON", value: v });
    for (const v of namenVorAnschrift(text)) out.push({ type: "NAME", value: v });
    if (!M13_AUS()) nimm(TELEFON_STRICH_RE, "TELEFON", (v) => v.replace(/\D/g, "").length >= 9);
    nimm(IBAN_DE_FORM_RE, "IBAN");
    if (!M13_AUS()) { nimm(KVNR_WEIT_RE, "KVNR"); nimm(KARTE_WEIT_RE, "KARTE", istKartenNr); nimm(IBAN_WEIT_RE, "IBAN"); }
    // „Am Hof 5“, „Hinter dem Hof 8“ sind Straßen, „Am Hof 5 Autos“ nicht
    for (const m of text.matchAll(STRASSE_SATZ_RE)) if (!keineStrasse(m[1]) || (!LECK_TEILE_AUS() && m[1] === "Hof" && !/^[ \t]+\p{Lu}/u.test(text.slice(m.index! + m[0].length, m.index! + m[0].length + 8)))) out.push({ type: "ADRESSE", value: m[0].trim() });
  }
  nimm(/\b\d{2}\s?\d{6}\s?[A-Z]\s?\d{3}\b/g, "RVNR", istRvnr);
  nimm(/(?:Ausweis|Personalausweis|Reisepass|Pass|Dokumentennummer)[^\n\dA-Z]{0,25}([CFGHJKLMNPRTVWXYZ0-9]{9}\d)\b/g, "AUSWEIS", istAusweisNr, 1);
  nimm(/\bDE\s?\d{3}\s?\d{3}\s?\d{3}\b/g, "USTID");
  nimm(/(?:geb\.(?:\s*am)?|geboren(?: am)?|Geburtsdatum|Geburtstag|Geb\.-?\s?(?:Datum|Dat\.)|Geb\.\s?dat\.?)\s*:?\s*(\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})/gi, "GEBURTSDATUM", undefined, 1);
  if (!M14_AUS()) nimm(/(?:Geburtsdatum|Geburtstag|Geb\.-?\s?(?:Datum|Dat\.))[ \t]*[|;][ \t]*(\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})/gi, "GEBURTSDATUM", undefined, 1);
  if (!H2_AUS()) {
    nimm(/(?:geb\.(?:\s*am)?|geboren(?: am)?|Geburtsdatum|Geburtstag)\s*:?\s*(\d{1,2}\.\s?(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s\d{4})/gi, "GEBURTSDATUM", undefined, 1);
    nimm(/(?:Geb\.?\s?-?Dat(?:um|\.)?|Geburtsdatum)\s*:?\s*(\d{6}(?:\d{2})?)(?!\d)/gi, "GEBURTSDATUM", undefined, 1);
    nimm(/(?<![\p{L}\p{N}*])\*\s?(\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})/gu, "GEBURTSDATUM", H3_AUS() ? undefined : inVergangenheit, 1);
    // Geburtsname „geb. Distelkamp“ (nicht „geb. am“, „geb. in“)
    nimm(/\bgeb\.\s+(?!am\b|in\b)(\p{Lu}[\p{Ll}]+(?:-\p{Lu}[\p{Ll}]+)?)(?![\p{L}])/gu, "NAME", H3_AUS() ? undefined : (v) => !istFormwort(v) && !stelleWort(v), 1);
    // Runde 3 H1: nach einem Namen, Komma oder am Zeilenanfang ist „geb.“ der Geburtsname – dann verdeckt es immer („Erika Muster, geb. Neuhaus“);
    // „Zinsbindung geb. Sollzins“ (gebunden) nicht
    if (!H4_AUS()) nimm(/(?:(?:^|\n)[ \t]*|,[ \t]*|(?<![\p{L}])\p{Lu}\p{Ll}+(?<!ung|heit|keit|schaft)[ \t]+)geb\.\s+(?!am\b|in\b)(\p{Lu}[\p{Ll}]+(?:-\p{Lu}[\p{Ll}]+)?)(?![\p{L}])/gu, "NAME", (v) => !stelleWort(v), 1);
  }
  // Telefonnummer nach Stichwort, auch am Satzende („Telefon 0170 1234567.“ – Lücke vom 14.11.2026, Modul 25 übersah sie vor dem Punkt).
  nimm(/(?:Telefon(?:nummer)?|Tel\.|Mobil(?:nummer)?|Handy(?:nummer)?|Fax|Rufnummer)\s*:?\s*(\(?\+?\d[\d ()/-]{5,18}\d)/gi, "TELEFON", (v) => v.replace(/\D/g, "").length >= 7, 1);
  // Rufnummer ohne Stichwort direkt vor dem Satzende („Rückruf 0170 1234567.“ – Lücke vom 01.12.2026, gefunden an einer Mail:
  // Modul 25 übersieht sie vor dem Punkt). Nur was wie eine Rufnummer beginnt (0… oder +Ländervorwahl) und mindestens neun
  // Ziffern hat; nicht mitten in einer längeren Zahlengruppe (IBAN, Aktenzeichen). Seit 2.28.138 zusätzlich zu `rufNummern`.
  nimm(/(?<![\d,/-] ?)(?<![\d.])(?<!(?:[Kk]onto|Kto\.?)[ .:]{0,3})((?:\+\d{2}|0)[\d ()/-]{6,18}\d)(?=[.!?](?:\s|$))/g, "TELEFON", (v) => v.replace(/\D/g, "").length >= 9, 1);
  nimm(/(?:Kunden|Vertrags|Versicherungs|Mitglieds|Policen|Zähler|Personal|Akten|Steuer)[-\s]?(?:nummer|nr\.?|schein-?nr\.?)\s*:?\s*([A-Z0-9][A-Z0-9 ./-]{3,24}[A-Z0-9])/gi, "NUMMER", (v) => /\d/.test(v), 1);
  // dieselben Nummern nur bis zum nächsten Leerzeichen – der lange Griff nahm die folgende Angabe mit („4711-22. IBAN DE…“) und fand dann nichts mehr
  if (!M14_AUS()) nimm(/(?:Kunden|Vertrags|Versicherungs|Mitglieds|Policen|Zähler|Personal|Akten|Steuer)[-\s]?(?:nummer|nr\.?|schein-?nr\.?)\s*:?\s*([A-Z0-9]+(?:[./-][A-Z0-9]+)*)(?![A-Za-z0-9])/gi, "NUMMER", (v) => /\d/.test(v) && v.length >= 4, 1);
  // Kurzformen „Pers.-Nr. 00417“, „Kd.-Nr.“, „Mitgl.-Nr.“ (A2: vorher nur zufällig über das alte PLZ-Muster „00417 Abt“ verdeckt)
  nimm(/(?<![\p{L}])(?:Pers|Kd|Mitgl|Vers|Vertr)\.?-?\s?Nr\.?\s*:?\s*([A-Z0-9][A-Z0-9./-]{2,24})(?![A-Za-z0-9])/giu, "NUMMER", (v) => /\d/.test(v), 1);
  // ── 2.28.123 Härtung (HS4/DO, Lecks aus einem echten Organizer-Auftrag; Proben nur mit erfundenen Angaben) ──
  if (!HAERTUNG_AUS()) {
    // Konto und Bankleitzahl (alte Überweisungen, Lohnabrechnungen) – immer mit Feldwort.
    nimm(/(?:Konto(?:-?\s?(?:nummer|nr\.?))?|Kto\.?(?:-?\s?nr\.?)?)\s*[:.]?\s*(\d(?:[ .]?\d){4,11})(?![\d])/gi, "KONTO", undefined, 1);
    if (!H2_AUS()) {
      nimm(/Bankverbindung\s*[:.]?\s*(\d(?:[ .]?\d){4,11})(?![\d])/gi, "KONTO", undefined, 1);
      // Tabellenzeile „BLZ Konto“ (ohne Ziffern), Werte in der nächsten Zeile
      const zz = text.split("\n");
      zz.forEach((z, i) => { if (/\b(?:BLZ|Bankleitzahl)\b/i.test(z) && /\bKonto/i.test(z) && !/\d/.test(z)) { const n = (zz.slice(i + 1).find((x) => x.trim()) || "").trim(); for (const m of n.matchAll(/\d(?:[ .]?\d){4,}/g)) out.push({ type: "KONTO", value: m[0] }); } });
    }
    nimm(/(?:BLZ|Bankleitzahl)\s*[:.]?\s*(\d{3}[ .]?\d{3}[ .]?\d{2})(?![\d])/gi, "BLZ", undefined, 1);
    // IBAN auch mit Leerzeichen/Lesefehlern: mit „IBAN“ davor immer, sonst nur mit stimmender Prüfsumme.
    nimm(/IBAN\s*[:.]?\s*([A-Z]{2}\s?\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?)/gi, "IBAN", undefined, 1);
    nimm(/(?<![A-Z0-9])([A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?)(?![A-Z0-9])/g, "IBAN", ibanPruefsumme, 1);
    // Geburtsort: „geboren (am …) in Kiel“, „geb. in Kiel“, „Geburtsort: Kiel“ (auch in der nächsten Zeile, siehe Felder).
    nimm(/(?:geboren|geb\.)(?:\s+(?:am\s+)?(?:\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}|\d{1,2}\.\s?(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s\d{4}))?\s+in\s+(\p{Lu}[\p{L}.-]+(?:[ -]\p{Lu}[\p{L}.-]+){0,2})/gu, "GEBURTSORT", undefined, 1);
    nimm(/(?:geb\.(?:\s*am)?|geboren(?: am)?|Geburtsdatum|Geburtstag|Geb\.-?\s?(?:Datum|Dat\.))\s*:?\s*\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4}[ \t]*[,/]?[ \t]*(\p{Lu}[\p{L}.-]{2,}(?:[ -]\p{Lu}[\p{L}.-]+){0,2})(?=[ \t]*(?:[,;\n]|$))/gu, "GEBURTSORT", (v) => !/^(?:in|am|und|Kiel,)$/i.test(v) && !keinOrt(v), 1);
    // Renten-/Sozialversicherungsnummer mit Feldwort, auch mit nicht stimmender Prüfziffer; dahinter oft Geburtsdatum und -ort
    // („Versicherungsnummer 00 120368 M 000 08.11.68 Beispielhausen“, Lohnabrechnung).
    for (const m of text.matchAll(H2_AUS() ? /(?:Renten)?(?:Sozial)?versicherungs-?(?:nummer|nr\.?)|\bRV-?Nr\.?|\bSV-?(?:Nr\.?|Nummer)/giu : /(?:Renten)?(?:Sozial)?versicherungs-?(?:nummer|nr\.?)|\bRV-?Nr\.?|\bSV-?(?:Nr\.?|Nummer)|\bVers\.?-?\s?Nr\.?/giu)) {
      const rest = text.slice((m.index || 0) + m[0].length);
      const r = rest.match(/^\s*[:.]?\s*(\d{2}\s?\d{6}\s?[A-Z]\s?\d{3})(?:[ \t]+(\d{1,2}\.\d{1,2}\.\d{2,4}))?(?:[ \t]+(\p{Lu}[\p{L}-]{2,}(?:[ -]\p{Lu}[\p{L}-]+)?))?/u);
      if (!r) continue;
      out.push({ type: "RVNR", value: r[1] });
      if (r[2]) out.push({ type: "GEBURTSDATUM", value: r[2] });
      // Runde 5: Geburtsort hinter der Nummer nur MIT Datum dazwischen, nie ein Form-/Feldwort, nie vor „:“ oder einer Zahl
      if (r[3] && (H7_AUS() || (r[2] && !keinOrt(r[3]) && !/^[ \t]*(?::|\d)/.test(rest.slice((r.index || 0) + r[0].length))))) out.push({ type: "GEBURTSORT", value: r[3] });
    }
    for (const f of feldWerte(text)) if (f.art !== "NAME") out.push({ type: f.art, value: f.wert });
    // Straßen in GROSS („HAUPTSTR. 12“, „LINDENSTRASSE 3“) und ohne Straßenwort („Am Markt 5“, „Im Winkel 3a“) – nur mit Hausnummer.
    for (const m of text.matchAll(STRASSE_GROSS_RE)) out.push({ type: "ADRESSE", value: m[0].trim() });
    for (const m of text.matchAll(STRASSE_ZUSATZ_RE)) out.push({ type: "ADRESSE", value: m[0].trim() });
    for (const m of text.matchAll(STRASSE_AM_RE)) if (M11_AUS() || !keineStrasse(m[1].replace(/^(?:Am|An der|An den|Im|In der|In den|Auf dem|Auf der|Zum|Zur|Hinter der|Hinter dem|Unter den|Vor dem)\s+|\s+\d.*$/gu, ""))) out.push({ type: "ADRESSE", value: m[1].trim() });
    // 2.28.139: „AM MARKT 81, 25813 HUSUM“, „ZUR MÜHLE 7“ in GROSS in einer Zeile
    if (!(globalThis as { __ortAlt?: boolean }).__ortAlt) for (const m of text.matchAll(/(?<![\p{L}\p{N}])(?:AM|AN DER|AN DEN|AN DEM|IM|IN DER|IN DEN|AUF DEM|AUF DER|ZUM|ZUR|HINTER DER|HINTER DEM|UNTER DEN|VOR DEM|BEI DER|BEIM|OP DE|BI DE)[ \t]+([A-ZÄÖÜ][A-ZÄÖÜß-]{2,}(?:[ \t]+[A-ZÄÖÜ][A-ZÄÖÜß-]{2,}){0,2})[ \t]{1,3}[1-9]\d{0,2}(?:[ \t]?[A-Za-z](?![\p{L}]))?(?=[ \t]*(?:,(?!\d)|,\d{5}(?!\d)|,\d{1,2}\.?[ \t]?(?:OG|Stock|Etage|Zimmer|Treppen?)(?!\p{L})|\n|$|(?:D-)?\d{5}(?!\d)))/gu)) if (!keineStrasse(m[1])) out.push({ type: "ADRESSE", value: m[0].trim() });
    // Anschriftblock: Zeile mit Hausnummer direkt über der Zeile „PLZ Ort“ = Straße, auch ohne Straßenwort („Lerchenstieg 14⏎24999 Beispielhausen“).
    if (!H2_AUS()) { const zz = text.split("\n"); zz.forEach((z, i) => {
      const n = zz.slice(i + 1).find((x) => x.trim()) || "";
      if (/^\s*\p{Lu}[\p{L}ß.']+(?:-[\p{L}ß.']+){0,4}(?: \p{L}[\p{L}ß.']+(?:-[\p{L}ß.']+){0,4}){0,3}\s+\d{1,4}\s?[a-zA-Z]?\s*$/u.test(z) && (ortszeile().test(n) || (!H5_AUS() && /^\s*(?:D-)?\d{5}\s*$/.test(n))) && !FIRMA_IN_ZEILE.test(z) && !/Postfach/i.test(z)) out.push({ type: "ADRESSE", value: z.trim() });
    }); }
    // Runde 5 (N4): steht DAVOR eine Anschrift (Straße/⟦ADRESSE⟧ in derselben Zeile oder darüber, „wohnhaft (in)“), ist PLZ + Ort ein Ort –
    // egal, welches Wort folgt („…, Deichweg 3, 24999 Beispielhausen wegen Forderung“, „z. Hd.“, „geb.“)
    if (!H7_AUS()) {
      const ORTW_ALT = "[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*(?:[ ](?:(?:am|an der|bei|im|ob der|a\\.[ ]?d\\.|v\\.[ ]?d\\.|i\\.|a\\.|b\\.)[ ])?[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*){0,2}";
      const ORTW = H7B_AUS() ? "[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*(?:[ \\t](?:(?:am|an der|bei|im|ob der)[ \\t])?[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*){0,2}"
        : (globalThis as { __ortAlt?: boolean }).__ortAlt ? ORTW_ALT : `(?:(?:St|Skt|Hl)\\.[ ]?)?${ORTW_ALT}(?:[ ]a\\.[ ]?[A-ZÄÖÜ]\\.|[ ]?\\((?:Saale|Oder|Main|Elbe|Donau|Neckar|Rhein|Mosel|Weser|Spree|Havel|Lahn|Ruhr|Lippe|Harz|Allgäu|Ostsee|Nordsee|Holst(?:ein|\\.)|Westf(?:alen|\\.)|Westfalen|Sachsen|Bayern|Hessen|Pfalz|Schwarzwald|Taunus|Eifel|Rügen|Usedom)\\)|/(?:Saale|Oder|Main|Elbe|Donau|Rhein|Ostsee|Nordsee|Holstein|Westfalen|Weser|Neckar)(?!\\p{L}))?`; // „66386 St. Ingbert“, „06108 Halle (Saale)“, „60311 Frankfurt a. M.“
      const STR = "(?:(?<!\\p{L})\\p{L}*(?:straße|strasse|str\\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee|stieg|pfad|hof|markt|berg|feld|garten|park|redder|twiete|kamp)[ \\t]+\\d{1,4}[ \\t]?[a-zA-Z]?|⟦ADRESSE-\\d+⟧|\\p{Lu}\\p{Ll}+[ \\t]+\\d{1,4}[ \\t]?[a-zA-Z]?(?=[ \\t]*(?:\\n|$)))";
      // Runde 6: auch nur Leerzeichen zwischen Straße und PLZ („Musterweg 1 24999 Beispielhausen info@…“, Fußzeile)
      for (const m of text.matchAll(new RegExp(`(?:${STR}[ \\t]*(?:[,;|•·–—*-][ \\t]*|\\n[ \\t]*${H7B_AUS() ? "" : "|(?<=\\d[a-zA-Z]?)[ \\t]+"})|wohnhaft(?:[ \\t]+in)?[ \\t]+${H7C_AUS() ? "" : "|(?<![\\\\p{L}])(?:aus|in|geboren\\\\s+in)[ \\\\t]+"})(?:D-)?(\\d{5}[ \\t]+${ORTW})`, "gmu"))) {
        const v = m[1].trim(); if (!v.split(/[ \t]+/).slice(1).some((x) => KEIN_ORT.test(x) || istFeldwort(x))) out.push({ type: "ORT", value: v });
      }
      // 2.28.137: PLZ und Ort hinter einer Straße mit eigenem Straßenwort („Karl-Marx-Straße 5, 24103 Kiel seit Mai“), auch ohne Leerzeichen nach dem Komma
      { const ORT_DANACH = new RegExp(`^(?:[ \\t]*[,;|•·–—*./-]?[ \\t]*)(?:D-)?(\\d{5}[ \\t]+${ORTW})`, "u");
        for (const s of LECK_TEILE_AUS() ? [] : new Set([...strassenSuchen(text), ...Array.from(text.matchAll(STRASSE_RE), (m) => m[0])])) for (let i = /\d/.test(s) ? text.indexOf(s) : -1; i >= 0; i = text.indexOf(s, i + s.length)) { const v = ORT_DANACH.exec(text.slice(i + s.length, i + s.length + 120))?.[1]; if (v && !v.trim().split(/[ \t]+/).slice(1).some((x) => KEIN_ORT.test(x) || istFeldwort(x))) out.push({ type: "ORT", value: v.trim() }); } }
    }
    // 2.28.139: eindeutige Ortsnamen mit Zusatz überall („66386 St. Ingbert“, „06108 Halle (Saale)“) – sonst bliebe die Hälfte stehen
    if (!(globalThis as { __ortAlt?: boolean }).__ortAlt) for (const m of text.matchAll(/(?<![\d.,/])\d{5}[ \t]+(?:(?:St|Skt|Hl)\.[ ]?[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*(?:[ ](?:im|am|an der|in)[ ][A-ZÄÖÜ][a-zäöüß]+)?|[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)*[ ]?(?:a\.[ ]?[A-ZÄÖÜ]\.|\((?:Saale|Oder|Main|Elbe|Donau|Neckar|Rhein|Mosel|Weser|Spree|Havel|Lahn|Ruhr|Lippe|Harz|Allgäu|Ostsee|Nordsee|Holst(?:ein|\.)|Westf(?:alen|\.)|Sachsen|Bayern|Hessen|Pfalz|Schwarzwald|Taunus|Eifel|Rügen|Usedom)\)))/gu)) out.push({ type: "ORT", value: m[0].trim() });
    // 2.28.138: PLZ und Ort in GROSS unter oder hinter einer Hausnummer („FLIEDERWEG 3⏎25813 HUSUM“, „Fliederstr. 4, 25813 BAD OLDESLOE“)
    if (!LECK_TEILE_AUS() && !(globalThis as { __maske16Aus?: boolean }).__maske16Aus) for (const m of text.matchAll(/(?:(?<=\p{L}[.]?[ \t]{1,3})\d{1,4}[ \t]?[a-zA-Z]?|⟧|Postfach[ \t]+[\d \t]{2,12})[ \t]*(?:[,;|•·–—*-][ \t]*|\n[ \t]*|[ \t]+)(?:D-)?(\d{5}[ \t]+(?:ST\.[ ]?|BAD[ ])?[A-ZÄÖÜ]{3,}(?:(?:[ -]|[ ](?:AM|AN DER|BEI|IM|OB DER)[ ])[A-ZÄÖÜ]{3,}){0,2}(?:[ ]?\((?:SAALE|ODER|MAIN|ELBE|DONAU|NECKAR|RHEIN|OSTSEE|HARZ)\))?)(?![\p{L}\p{N}])/gu)) { const v = m[1].trim(); if (!v.split(/[ \t-]+/).slice(1).some((x) => KEIN_ORT.test(x) || istFeldwort(x) || istFormwort(x) || KZ_NICHT.has(x) || G_ABK.has(x))) out.push({ type: "ORT", value: v }); }
    // Runde 6 (H2-Rest): Straße allgemein – großes Wort + Hausnummer + Trennzeichen/zwei Leerzeichen und danach PLZ + Ort in derselben Zeile
    // („Krähenwinkel 3  24999 …“, „Lerchenkoppel 12 • 24999 …“), auch ohne Straßen-Endung
    if (!H7C_AUS()) for (const m of text.matchAll(/(?<![\p{L}\p{N}])(\p{Lu}[\p{L}ß.']+(?:-[\p{L}ß.']+){0,4}(?: \p{L}[\p{L}ß.']+(?:-[\p{L}ß.']+){0,4}){0,2}[ \t]+\d{1,4}[ \t]?[a-zA-Z]?)(?:[ \t]*[,;|•·–—*][ \t]*|[ \t]{2,})(?:D-)?\d{5}[ \t]+[\p{Lu}⟦]/gu)) {
      const z = m[1], erstes = z.split(/[ \t-]+/)[0];
      if (FIRMA_IN_ZEILE.test(z) || /Postfach/i.test(z) || istFormwort(erstes) || istFeldwort(erstes) || istStopp(erstes) || /^(?:Seite|Nr|Tel|Fax|Zimmer|Raum|Haus|Gebäude|Block|Etage)/i.test(erstes)) continue;
      out.push({ type: "ADRESSE", value: z.trim() });
    }
    // HS4 A2: Anschriftblock über den Zeilenumbruch – Zeile nur PLZ, nächste Zeile 1–3 große Wörter, darüber Straße oder Name
    if (!H5_AUS()) { const zz = text.split("\n").map((z) => z.trim()); zz.forEach((z, i) => {
      const plz = z.match(/^(?:D-)?(\d{5})$/)?.[1]; if (!plz) return;
      const ort = zz[i + 1] || "", ober = zz[i - 1] || "";
      if (!/^\p{Lu}[\p{Ll}ß]+(?:[ -](?:(?:am|an der|bei|im|ob der)[ ])?\p{Lu}[\p{Ll}ß]+){0,2}$/u.test(ort)) return;
      if (!(/\d{1,4}\s?[a-zA-Z]?$/.test(ober) || /^\p{Lu}\p{Ll}+(?:[ -]\p{Lu}\p{Ll}+){1,2}$/u.test(ober) || /^⟦/.test(ober))) return;
      out.push({ type: "ORT", value: plz }, { type: "ORT", value: ort });
    }); }
    // Der Straßenname einer erkannten Anschrift gilt auch allein („Lindenweg E1“ → „Lindenweg“ in einer anderen Zeile).
    const namen = new Set<string>();
    for (const f of out) if (f.type === "ADRESSE") { const n = f.value.match(/^(?:(?:Am|An der|An den|Im|In der|Auf dem|Auf der|Zum|Zur)\s+)?(\p{L}[\p{L}ß.-]{4,})/u)?.[1]; if (n && /(?:straße|strasse|str\.|weg|allee|platz|gasse|ring|damm|ufer|chaussee)$/iu.test(n)) namen.add(n.replace(/\.$/, "")); }
    for (const n of namen) if (new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(text)) out.push({ type: "ADRESSE", value: n });
  }
  for (const v of kennzeichenFunde(text)) out.push({ type: "KENNZEICHEN", value: v });
  for (const v of strassenSuchen(text)) out.push({ type: "ADRESSE", value: v.trim() });
  for (const re of [LECK_TEILE_AUS() ? STRASSE_ALT_RE : STRASSE_RE]) for (const m of text.matchAll(re)) { const v = m[0].trim(); if (/\d/.test(v)) out.push({ type: "ADRESSE", value: v }); }
  for (const v of diagnoseCodes(text)) out.push({ type: "ICD", value: v });
  return out;
}

export type MaskeProfil = {
  personen: string[];     // immer verdecken (Personen der Akte, eigene Zusatzwörter)
  stellen: string[];      // dürfen stehen bleiben (Organisationen der Akte)
  nieVerdecken?: string[];
  zusatz?: string[];
  /** Feste Platzhalter aus den Profilen (Stufe C): alle Werte → derselbe Platzhalter, ohne Rücksicht auf Groß-/Kleinschreibung;
   *  Zurückführen setzt den ersten Wert (den Namen) ein. */
  feste?: Array<{ token: string; werte: string[] }>;
};

const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
/** Feste Platzhalter einsetzen (längster Wert zuerst, nur ganze Wörter). */
export function festeEinsetzen(text: string, feste: Array<{ token: string; werte: string[] }>, map: Record<string, string>): { text: string; map: Record<string, string> } {
  const paare = feste.flatMap((f) => f.werte.filter((w) => w.trim().length >= 2).map((w) => ({ token: f.token, wert: w.trim(), name: f.werte[0].trim() })))
    .sort((a, b) => b.wert.length - a.wert.length);
  let t = text; const m = { ...map };
  for (const { token, wert, name } of paare) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${esc(wert)}(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "giu");
    if (re.test(t)) { t = t.replace(re, token); m[token] = m[token] || name; }
  }
  return { text: t, map: m };
}

// Rollen- und Feldwörter, die vor einem Namen stehen und vom Namensmuster mitgenommen werden („Kontoinhaber Mara Testfeld“).
const KEIN_NAMENSTEIL = new Set(`kontoinhaber kontoinhaberin inhaber inhaberin versicherte versicherter versicherungsnehmer versicherungsnehmerin
antragsteller antragstellerin unterschrift name vorname nachname familienname geburtsname ehepartner ehepartnerin ehefrau ehemann
sohn tochter kind vater mutter eltern partner partnerin beteiligte beteiligter halter halterin fahrer fahrerin schuldner schuldnerin
gläubiger gläubigerin zahler zahlerin mitglied herrn frau familie eheleute
alle allen aller alles neue neuer neues weitere weiterer viele vielen einige beste bester liebe lieber werte wert werten
sonstige sonstiges gesamte gesamter erste erster zweite letzte letzter nächste nächster gute guter neu alt alte alter`.split(/\s+/).filter(Boolean));

/** Die einzelnen Wörter mehrteiliger Namen (ab 3 Buchstaben, großgeschrieben, keine Anrede, kein Feld- oder Firmenwort,
 *  nichts, was bleiben darf). */
// Endungen von Hauptwörtern („Werte“, „Rechnung“, „Gesundheit“) – solche Wörter sind als Namensteil zu riskant.
const HAUPTWORT_ENDE = /(?:ung|ungen|heit|keit|schaft|tion|ität|nis|tum|ment|ismus|werte|wert|ende|enden)$/i;

/** Wörter, die nie Teil eines Personennamens sind, aber im Namensfeld eines Briefs stehen können. */
const KEINE_PERSON = /^(?:Kfz|Pkw|Lkw)$|(?:verbund|versicherung(?:en)?|haftpflicht|service|team|vertriebs?|werke?|gesellschaft|verein|verband|kasse|zentrale?|abteilung|verwaltung|dienste?|gruppe|kreis|stelle|büro|schule|klinik(?:um)?)$/iu;
/** Steht eines dieser Wörter VOR einem Doppelwort, ist es ein Ort oder eine Stelle, keine Person („Bezirk Tempelhof-Schöneberg“) – nur als ganzes erstes Wort, denn „Mara Neustadt-Kammer“ ist eine Person. */
const GEBIET_WORT = /^(?:Bezirk|Kreis|Wahlkreis|Kreisverband|Standort|Filiale|Niederlassung|Geschäftsstelle|Dienststelle|Strecke|Linie|Rathaus|Raum|Region|Gebiet|Gemeinde|Stadt|Ortsteil|Stadtteil|Landkreis|Bahn|Flughafen|Kammer|Gericht|Amt)$/u;
/** `text`: ein Wort, das im Text auch kleingeschrieben steht („alle“), ist kein Name – Modul 25 verdeckt ohne Rücksicht auf
 *  Groß-/Kleinschreibung, so würde aus „auf alle Sofas“ ein Platzhalter. */
export function namensTeile(namen: string[], nie: Set<string> = new Set(), nieWoerter: Set<string> = new Set(), text = ""): string[] {
  const out = new Set<string>();
  for (const name of namen) {
    const ganz = name.replace(/⟦[^⟧]*⟧/g, " ").split(/[\s,]+/).filter(Boolean);
    // 2.28.137 (Fund Datei-Organizer): auch ohne Akte gilt jede Hälfte eines verdeckten Doppelnamens allein („Müller-Lüdtke“ → „Lüdtke zahlt morgen“) –
    // nur bei Personen: zwei Hälften, kein Sach- oder Firmenwort im Namen („Rhein-Main-Verkehrsverbund“, „Kfz-Haftpflicht Versicherung“ bleiben ganz)
    const person = !LECK_TEILE_AUS() && ganz.length <= 4 && !GEBIET_WORT.test(ganz[0] ?? "") && !ganz.some((t) => { const h = t.split("-"); return h.length > 2 || h.some((x) => KEINE_PERSON.test(x)); });
    const teile = ganz.flatMap((t) => (person && t.includes("-") ? [t, ...t.split("-")] : [t]));
    if (teile.length < 2) continue;
    for (const teil of teile) {
      const w = teil.replace(/[.,;:]+$/, "");
      const k = w.toLowerCase();
      if (w.length < 3 || !(/^\p{Lu}\p{Ll}/u.test(w) || (!HAERTUNG_AUS() && /^\p{Lu}{3,}(?:-\p{Lu}{2,})?$/u.test(w))) || istStopp(w) || KEIN_NAMENSTEIL.has(k) || (H4_AUS() && HAUPTWORT_ENDE.test(w)) || nie.has(k) || nieWoerter.has(k)) continue;
      // Satzzeichen am Wortende („… ist klein.“) zählt nicht als Teil einer Mail-Adresse – nur „.x“, „@“, „_“, „-“ davor/danach
      if (text && H4_AUS() && new RegExp(H3_AUS() ? `(?<![\\p{L}\\p{N}@._-])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}@._-])` : `(?<![\\p{L}\\p{N}@_-]|\\.)${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}@_-]|\\.[\\p{L}\\p{N}])`, "u").test(text)) continue;
      if ([...nie].some((n) => n.split(/\s+/).includes(k))) continue;
      if (text && !H3_AUS() && H4_AUS() && alsHauptwort(text, w)) continue; // ab Runde 3: Hauptwort wird nur an der Stelle verdeckt (ortsgebunden)
      out.add(w);
    }
  }
  return [...out];
}

/** Für die Leck-Prüfung: die Nachnamen (letztes Wort) der verdeckten Namen als eigene Einträge – ein Nachname in einer lesbaren
 *  Firma („Testfeld Bau GmbH“ zu „Mara Testfeld“) ist ein Leck. */
export function mitNamensTeilen(map: Record<string, string>): Record<string, string> {
  const nach = namenAusMap(map).map((v) => v.trim().split(/\s+/)).filter((t) => t.length > 1).map((t) => t.join(" "));
  const teile = namensTeile(nach).filter((t) => nach.some((v) => v.endsWith(" " + t)));
  return { ...map, ...Object.fromEntries(teile.map((t, i) => [`⟦TEIL-${i + 1}⟧`, t])) };
}

/** Namen aus früheren Texten (Platzhalter NAME/PERSON), damit ihre Teile auch in diesem Text verdeckt werden. */
function namenAusMap(map: Record<string, string>): string[] {
  return Object.entries(map).filter(([tok]) => /^⟦(?:NAME|PERSON)-\d+⟧$/.test(tok)).map(([, w]) => (/\p{L}[_.]+\p{L}/u.test(w) ? w.replace(/[_.()+]+/g, " ") : w)); // aus einem Dateinamen: „Mara_Testfeld“
}

/** Steht ein verdeckter Wert noch im Text? Wie `findLeak` von Modul 25, aber nur als Wort (auch gebeugt: „Testfelds“, „Testfeld's“)
 *  und nicht in einem Platzhalter – ein Namensteil „Anna“ in „Annahme“ ist kein Leck (seit den Namensteilen, 29.11.2026). */
export const leckSuchen = (text: string, map: Record<string, string>): string | null => ohneKlartext(() => leckMapKern(text, map));
function leckMapKern(text: string, map: Record<string, string>): string | null {
  text = ohnePlatzhalter(ohneFeste(ebnen(text)));
  for (const w of Object.values(werteEbnen(map))) {
    if (typeof w !== "string" || !w.trim()) continue;
    if (!text.includes(w.trim())) continue; // steht nirgends: kein Muster nötig
    if (w.length > 1000) return w.trim(); // zu groß für ein Muster
    const einzeln = !/\s/.test(w.trim());
    // „im Winter“ ist kein Leck des Namens „Winter“ – ab Runde 4 nur für Eigenschafts-/Zeitwörter, die hier nicht als Name stehen (N1)
    const gewoehnlich = einzeln && (H6_AUS() || (alltagsName(w.trim()) && !alsNameImText(text, w.trim())));
    const artikel = !H4_AUS() && gewoehnlich ? `(?<!(?:${ARTIKEL_VOR})\\s)(?<!(?:${ARTIKEL_GROSS})\\s)` : "";
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${artikel}${w.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es|n|['’]s)?(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)`, "gu");
    for (const m of text.matchAll(re)) {
      if (einzeln && !H7B_AUS()) { // Runde 6: dieselben Regeln wie beim Verdecken
        const i = m.index || 0, vor = text.slice(0, i), nach = text.slice(i + m[0].length), v = w.trim();
        const zeile = text.slice(text.lastIndexOf("\n", i - 1) + 1, (text.indexOf("\n", i) + 1 || text.length + 1) - 1);
        if (fuegung(v, vor, nach)) continue;
        if (JAHRESZEIT.test(v) && (ARTIKEL_DAVOR.test(vor) || /^\s+(?:19|20)\d{2}(?!\d)/.test(nach)) && !nameInZeile(zeile, v)) continue;
        // nach Artikel kein Leck, außer in derselben Zeile steht es als Name (wie beim Verdecken; Namen anderer Unterlagen sind dort schon verdeckt)
        // F1 (b): nach Artikel kein Leck nur für die feste Alltagsliste, Formwörter und Hauptwort-Endungen
        if (ARTIKEL_DAVOR.test(vor) && !nameInZeile(zeile, v) && (H8_AUS() || alltagsFest(v) || istFormwort(v) || HAUPTWORT_ENDE.test(v))) continue;
        return w;
      }
      // M6: ein Namenswort, das wie ein gewöhnliches Wort steht (vor Jahreszahl, am Satzanfang vor kleinem Wort), ist kein Leck
      if (gewoehnlich && !H5_AUS() && alltagsName(w.trim())) { const nach = text.slice((m.index || 0) + m[0].length), vor = text.slice(0, m.index || 0);
        if (/^\s+(?:19|20)\d{2}(?!\d)/.test(nach) || (/^\s+\p{Ll}/u.test(nach) && /(?:^|[.!?:]\s+|\n\s*)$/u.test(vor))) continue; }
      return w;
    }
  }
  return null;
}

/** `unsicher`: seit der engen Maske immer leer (es wird nichts mehr „im Zweifel“ verdeckt); `moeglich`: großgeschriebene Wortpaare,
 *  die ein Name sein könnten und lesbar geblieben sind. */
export type MaskeErgebnis = { text: string; map: Record<string, string>; funde: Fund[]; leck: string | null; unsicher: string[]; moeglich: string[]; schonPseudonymisiert: boolean;
  /** 2.28.136: eigene (aus der Zuordnung) und fremde Platzhalter im hereingegebenen Text. */
  eigene: number; fremd: number };
/** `eigenerDurchlauf`: der Aufrufer hat diesen Text selbst mit dieser Maske verdeckt – dann bleibt er Zeichen für Zeichen, wie er ist.
 *  `firmen`: der Text enthält Merker aus `firmenSchuetzen` (vorher durch `fremdeEntschaerfen` gegangen). */
export type MaskeWahl = { eigenerDurchlauf?: boolean; firmen?: boolean;
  /** 2.28.136: Firmen, die lesbar bleiben (`firmenSchuetzen`) – hier hineingereicht, damit sie den geebneten Text sehen und Mail-Adressen nicht zerreißen. */
  firmenRegel?: { schuetzen: (t: string) => string; zurueck: (t: string) => string };
  /** nur für den eigenen Durchgang über Dateinamen (`dateiNamenVerdecken`) */
  ohneDateinamen?: boolean };

// ── Enge Maske (Klaus 01.12.2026, Gerätetest „Direkt mit Claude“: in der Liste der Bereiche stand „⟦NAME-1⟧ / Befund“) ──
// Verdeckt wird nur, was zu einer Person gehört. Ein Name gilt als Name, wenn die Akte oder das Profil ihn kennt, wenn eine Anrede
// oder ein Feldwort davor steht (Namensmuster „anrede“/„kontext“), wenn ein Titel davor steht („Dr. Lena Vogel“) oder wenn er unter
// einer Grußformel steht. Zwei großgeschriebene Wörter allein („Arzt Befund“, „Nebenkosten Reparatur“) sind kein Name mehr, und eine
// Firma mit Rechtsform bleibt lesbar – außer es steckt ein so erkannter Name darin (dann wird nur der Name verdeckt).
const N_WORT = "\\p{Lu}\\p{Ll}+(?:[-']\\p{Lu}?\\p{Ll}+)*";
const N_ZU = "(?:(?:von der|von dem|van der|van den|von|van|vom|de|der|zu|zur|ten|ter|al|el)[ \\t]+)?"; // „Zora von Heydekamp“ unter dem Gruß oder über der Anschrift
const ARTIKEL_VORN = /^(?:Der|Die|Das|Den|Dem|Zur?)[ \t]/; // „Mit freundlichen Grüßen⏎Der Vorstand“ ist kein Name
const ADEL_ALT = (w: string) => !!(globalThis as { __adelAlt?: boolean }).__adelAlt && w.split(/\s+/).some((x) => /^\p{Ll}/u.test(x)); // Gegenprobe: ein Adelswort dazwischen beendete den Namen
const TITEL_NAME_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:Dr|Prof)\\.(?:[ \\t]*(?:Dr|Prof|med|dent|jur|rer|nat|phil|h\\.\\s?c|Ing|habil)\\.)*[ \\t]+(${N_WORT}(?:[ \\t]+${N_WORT}){0,2})`, "gu");
/** Name unter bzw. hinter der Grußformel – am Zeilenende oder vor Komma/Semikolon/Punkt („Mit freundlichen Grüßen Ole Brink,
 *  Hausverwaltung …“, Befund Datei-Organizer 10.12.2026: vorher nur am Zeilenende). */
const GRUSS_NAME_RE = new RegExp(`(?:Gr(?:ü|ue)(?:ß|ss)en?|Gru(?:ß|ss)|Hochachtungsvoll|gez\\.|i\\.\\s?A\\.|i\\.\\s?V\\.)[,!.]?\\s+(${N_WORT}(?:[ \\t]+${N_ZU}${N_WORT}){1,2})[ \\t]*(?=[,;]|\\.(?!\\p{L})|\\n|$)`, "gu");
/** Empfängerzeile eines Briefs: am Zeilenanfang „An“/„An:“, „z. Hd.“ oder „Empfänger:“ und danach zwei oder drei Namenswörter bis zum
 *  Komma oder Zeilenende („An Mara Testfeld, Lindenweg 12“). Firmen und Stellen fallen weg (FIRMA_IN_ZEILE). */
const ADRESS_NAME_RE = new RegExp(`(?:^|\n)[ \t]*(?:An:?|z\\.\\s?Hd\\.?:?|Empf(?:ä|ae)nger(?:in)?:)[ \t]+(${N_WORT}(?:[ \t]+${N_ZU}${N_WORT}){1,2})[ \t]*(?=,|\n|$)`, "gu");
/** Anschrift „Familie Erika Muster“ / „An Familie Muster“ (2.28.115, Probe „Mit KI einordnen“: der Name ging unverdeckt an die KI). */
const FAMILIE_NAME_RE = new RegExp(`(?:^|\n)[ \t]*(?:An[ \t]+)?Familie[ \t]+(${N_ZU}${N_WORT}(?:[ \t]+${N_ZU}${N_WORT}){0,2})[ \t]*(?=,|\n|$)`, "gu");
/** Vertragsparteien „zwischen Ole Brink und Mara Testfeld“ (auch mit „Herrn“/„Frau“ davor): je Seite Vorname und Nachname. Eine Seite,
 *  die eine Firma oder Stelle ist (FIRMA_IN_ZEILE, `stelleWort`) oder mit Rechtsform dasteht, bleibt lesbar. */
// Anrede mit vollem Namen (B10, 10.12.2026: „Liebe Hiltrud Beispielfrau,“ ging ohne Akte-Profil lesbar an die KI).
// Mindestens zwei groß geschriebene Wörter, dann Komma, Ausrufezeichen oder Zeilenende – „Sehr geehrte Damen und Herren“ passt nie.
const ANREDE_NAME_RE = new RegExp(`(?:^|\n)[ \t]*(?:Liebe[rs]?|Hallo|Guten[ \t]+Tag|Moin|Sehr[ \t]+geehrte[rs]?)[ \t]+(?:(?:Frau|Herrn?)[ \t]+)?(${N_WORT}(?:[ \t]+${N_WORT}){1,2})[ \t]*(?=[,!]|\n|$)`, "gu");
const PARTEI = `(?:(?:Herrn?|Frau)[ \\t]+)?(${N_WORT}[ \\t]+${N_WORT})`;
const ZWISCHEN_NAME_RE = new RegExp(`(?<![\\p{L}\\p{N}])zwischen[ \\t]+${PARTEI}[ \\t]+und(?![\\p{L}\\p{N}])`, "gdu");
/** Rechte Seite für sich: links darf auch eine Firma stehen („zwischen Kiel Holz GmbH und Tore Wiek“). */
const ZWISCHEN_RECHTS_RE = new RegExp(`(?<![\\p{L}\\p{N}])zwischen[ \\t]+[^\\n]{1,80}?[ \\t]+und[ \\t]+${PARTEI}(?![\\p{L}\\p{N}])`, "gdu");
/** Rechtsform direkt hinter dem Namen („Ole Brink GmbH“) – dann ist es eine Firma und bleibt lesbar. */
const RECHTSFORM_DANACH = /^[ \t]*(?:GmbH|AG|KG|OHG|UG|SE|mbH|e\.\s?K|e\.\s?V|GbR|&[ \t]*Co)(?![\p{L}])/u;
/** Wort einer Stelle, auch zusammengesetzt („Hausverwaltung“, „Stadtwerke“, „Krankenkasse“): kein Personenname. */
const stelleWort = (w: string) => !(!N124_AUS() && NACHNAME_WIE_STELLE(w)) && (HAUPTWORT_ENDE.test(w) || KEIN_NAMENSTEIL.has(w.toLowerCase()) || /(?:amt|kasse|bank|werke|praxis|klinik|gericht|schule|verein|gemeinde|beh(?:ö|oe)rde|versicherung|verwaltung)$/i.test(w));
/** Nachnamen, die wie eine Stelle oder ein Hauptwort enden („Sandbank“, „Hartung“, „Siewert“). Auf „-bank“ bleibt nur lesbar, was
 *  wirklich nach einer Bank heißt; alles andere gilt als Name (im Zweifel verdecken). */
const N124_AUS = () => (globalThis as { __maske12Aus?: boolean }).__maske12Aus === true; // Gegenprobe
const BANK_WORT = /^(?:volks|spar(?:da|kassen)?|landes|post|commerz|privat|direkt|netz|haus|kredit|hypo(?:theken)?|noten|zentral|bundes|welt|stadt|kreis|förde|foerde|nord|süd|sued|west|ost|norddeutsche|süddeutsche|handels|genossenschafts|raiffeisen|gewerbe|industrie|invest(?:itions|ment)?|förder|foerder|aufbau|umwelt|auto(?:mobil)?|ärzte|apotheker|kirchen|beamten|bau|geschäfts|depot|filial|groß|gross|regional|universal|partner|empfänger|absender|daten|online|noris|targo|consors|comdirect|ethik|triodos|team|merkur|santander|sutor|solaris|edeka|audi|volkswagen|bmw|mercedes|ikano|allianz|deutsche)?-?bank$/i;
const NACHNAME_WORT = new Set("hartung hornung adelung dennis denis yannis jannis janis giannis siewert ewert seiwert steinwert clement klement behrende freiheit hoffnung".split(" "));
const NACHNAME_WIE_STELLE = (w: string) => NACHNAME_WORT.has(w.toLowerCase()) || (/\p{L}bank$/iu.test(w) && !BANK_WORT.test(w));
const FIRMA_IN_ZEILE = /\b(?:GmbH|AG|KG|OHG|UG|e\.\s?V|mbH|Stadtwerke|Verwaltung|Versicherung|Kasse|Bank|Amt|Gericht|Beh(?:ö|oe)rde|Praxis|Klinik|Schule|Verein|Gemeinde|Stadt)\b/u;
/** Namen an Stellen, an denen nur ein Name stehen kann: nach einem Titel, unter einer Grußformel, in der Empfängerzeile. */
export function namenNachStelle(text: string): string[] {
  const out: string[] = [];
  for (const re of [TITEL_NAME_RE, GRUSS_NAME_RE, ANREDE_NAME_RE, ADRESS_NAME_RE, FAMILIE_NAME_RE, ZWISCHEN_NAME_RE, ZWISCHEN_RECHTS_RE]) for (const m of text.matchAll(re)) {
    // Jede Gruppe ist ein Name (die Muster haben je eine).
    for (let i = 1; i < m.length; i++) {
      const w = (m[i] || "").trim();
      if (!w) continue;
      if (re !== TITEL_NAME_RE && FIRMA_IN_ZEILE.test(w)) continue;
      if ((re === GRUSS_NAME_RE || re === ANREDE_NAME_RE || re === ZWISCHEN_NAME_RE || re === ZWISCHEN_RECHTS_RE) && w.split(/\s+/).some(stelleWort)) continue;
      // Firma mit Rechtsform bleibt lesbar („Ole Brink GmbH“).
      const ende = m.indices?.[i]?.[1] ?? ((m.index || 0) + m[0].length);
      if ((re === ZWISCHEN_NAME_RE || re === ZWISCHEN_RECHTS_RE) && RECHTSFORM_DANACH.test(text.slice(ende))) continue;
      const nurNamen = w.split(/\s+/).filter((x) => !N_PARTIKEL.test(x)); if (nurNamen.length && !ADEL_ALT(w) && !ARTIKEL_VORN.test(w) && !nurNamen.some((x) => istStopp(x))) out.push(w); // „Zora von Heydekamp“: „von“ zählt nicht
    }
  }
  if (!N124_AUS()) out.push(...namenUeberAnschrift(text));
  return [...new Set(out)];
}

/** Name im Anschriftblock ohne „Herrn/Frau“ („Tilda Sandbank⏎Fliederweg 7⏎24103 Kiel“): zwei oder drei Namenswörter allein in der Zeile
 *  direkt über Straße und Ort. Firmen, Stellen und Gewerbe („Autohaus Nordlicht“, „Kieler Volksbank“) bleiben lesbar. */
const GEWERBE = /(?:haus|häuser|werk|werkstatt|markt|zentrum|center|service|dienst|dienste|technik|logistik|handel|versand|shop|store|laden|studio|salon|verlag|hotel|gasthof|restaurant|café|cafe|apotheke|kanzlei|büro|verband|bund|stiftung|club|partei|labor|optik|reisen|mobile|motors|energie|telekom|mobilfunk|media|medien|systeme|solutions|immobilien|bau|garten|möbel|küchen|reifen|sanitär|heizung|elektro|druck|gruppe|group|kontor|genossenschaft|universität|akademie|museum|theater|kita|hort|heim|stift|pflege|team|agentur|spedition|post|bahn|partner|bäckerei|metzgerei|fleischerei|gärtnerei|druckerei|tischlerei|schreinerei|schlosserei|malerei|wäscherei|reinigung|steuerberater|rechtsanwälte|rechtsanwalt|notar|ärzte)$/i;
function namenUeberAnschrift(text: string): string[] {
  const z = text.split("\n").map((x) => x.trim()), out: string[] = [];
  for (let i = 0; i + 2 < z.length; i++) {
    if (!(new RegExp(`^${N_WORT}(?:[ \\t]+${N_ZU}${N_WORT}){1,2}$`, "u").test(z[i]) && !ADEL_ALT(z[i]) && !ARTIKEL_VORN.test(z[i])) && ((globalThis as { __grossBlockAlt?: boolean }).__grossBlockAlt || !new RegExp(`^${G_KETTE}(?:[ \\t]+(?:${G_ZUSATZ}[ \\t]+)?${G_KETTE}){1,2}$`, "u").test(z[i]) || z[i].split(/[ \t]+/).some((x) => !N_PARTIKEL.test(x) && keinGross(x, true)))) continue; // „JORIN MOOSKAMP⏎LINDENALLEE 12A⏎25813 HUSUM“
    if (!/^\p{Lu}[^\n]{1,40}?\s\d{1,4}\s?[a-zA-Z]?$/u.test(z[i + 1]) || !/^(?:D-)?\d{5}\s+[\p{Lu}⟦]/u.test(z[i + 2])) continue;
    const w = z[i].split(/[ \t]+/).filter((x) => !N_PARTIKEL.test(x));
    if (w.some((x) => GEWERBE.test(x) || stelleWort(x) || istFormwort(x) || istFeldwort(x) || istStopp(x)) || FIRMA_IN_ZEILE.test(z[i])) continue;
    out.push(z[i]);
  }
  return out;
}

/** Name in einem Dateinamen: hinter „Frau_“, „Herr-“, „Familie_“ mit Unterstrich oder Bindestrich. „KD_2026_15“ bleibt. */
const DATEINAME_RE = /(?<=(?:^|[^\p{L}])(?:Frau|Herrn?|Familie|Fam|Eheleute)[_-])\p{Lu}[\p{L}ß]+(?:[_-]\p{Lu}[\p{L}ß]+){0,2}/gu;
/** Teil 3: hinter einer persönlichen Beschriftung mit Doppelpunkt geht der ganze Wert nur verdeckt hinaus, auch wenn er ungewöhnlich aussieht
 *  („Telefon: 0 12 34“, „Versichertennummer: ZZ-9“, „E-Mail: xq at beispiel“). */
const FELD13: Array<[RegExp, string, RegExp]> = [
  [/(?:Telefon|Tel\.?|Mobil|Handy|Fax|Telefax)(?:nummer|nr\.?)?/, "TELEFON", /\d/],
  [/E-?Mail(?:-?Adresse)?/, "MAIL", /@|\s(?:at|ät)\s|\(at\)/i],
  [/(?:Steuer-?ID|Steuer(?:nummer|nr\.?)|IdNr\.?|(?:Steuerliche )?Identifikationsnummer|(?:Kranken|Renten|Sozial|Pflege)?(?:versicherten?|versicherungs?)-?(?:nummer|nr\.?)|(?:Personal|Ausweis|Pass|Führerschein|Konto|Mitglieds|Kunden|Patienten|Vertrags)-?(?:nummer|nr\.?)|KVNR|Konto)/i, "NUMMER", /\d/],
  [/(?:Wohn|Post|Privat)?anschrift|(?:Wohn|Privat)?adresse|Stra(?:ß|ss)e(?: und Hausnummer)?/i, "ADRESSE", /^\p{Lu}/u],
];
const FELD13_RE = (quelle: string) => new RegExp(`(?<![\\p{L}-])(?:${quelle})[ \\t]*:[ \\t]*([^\\n\\t;]{1,60}?)(?=[ \\t]{2,}|[\\n\\t;]|$)`, "giu");
function persoenlicheFelder(text: string): Array<{ type: string; value: string }> {
  const out: Array<{ type: string; value: string }> = [];
  for (const [label, type, muss] of FELD13) for (const m of text.matchAll(FELD13_RE(label.source))) {
    let v = m[1].trim(); // 2.28.148: „Kundennummer: 4711882, Antwort bis 03.12.2026.“ – hinter dem Komma beginnt der Satz, nicht die Nummer
    if ((type === "NUMMER" || type === "TELEFON") && !(globalThis as { __icdAlt?: boolean }).__icdAlt) { const k = v.match(/^([^,]*\d[^,]*),[ \t]*\p{L}{2}(.*)$/u); if (k && !/\d{4,}/.test(k[2].replace(/\d{1,2}\.\d{1,2}\.\d{2,4}/g, ""))) v = k[1].trim(); }
    if (!muss.test(v) || /[⟦⟧]/.test(v) || istGewoehnlich(v) || FIRMA_IN_ZEILE.test(v) || istStopp(v.split(/\s+/)[0]) || /^(?:siehe|wie|unbekannt|keine?)\b/i.test(v)) continue;
    out.push({ type, value: v });
  }
  return out;
}
/** Zu gewöhnlich, um überall gesucht zu werden („3“, „2026“, „ledig“): verdeckt nur im Feld selbst, ohne Platzhalter – sonst wäre „Seite 3“ überall
 *  verdeckt oder als Leck gemeldet. Der Rückweg setzt diese Werte nicht ein. */
const istGewoehnlich = (w: string) => { const k = w.replace(/[^\p{L}\p{N}]/gu, ""); return /^\d*$/.test(k) ? k.length <= 4 : k.length <= 3 || /^\p{Ll}+$/u.test(w.trim()); };
const FELD13_KURZ = FELD13_RE("Hausnummer|Hausnr\\.?|Familienstand|Geschlecht|Konfession|Religion|Staatsangehörigkeit|Alter|Steuerklasse|Kinderfreibeträge|" + FELD13.map(([l]) => l.source).join("|"));
const FELD13_GANZ = /^(?:Familienstand|Geschlecht|Konfession|Religion|Staatsangehörigkeit)/i;
const gewoehnlicheFelder = (text: string) => text.replace(FELD13_KURZ, (m, v: string) => (/[⟦⟧]/.test(v) || !v.trim() || !(istGewoehnlich(v) || (FELD13_GANZ.test(m) && /^\p{L}+$/u.test(v.trim()))) ? m : m.slice(0, m.length - v.length) + "(verdeckt)"));
// ── 2.28.136 (HS5, Fund Private Brain): Namen ohne Anrede und ohne Akte-Profil, Mail-Adresse als Ganzes, Tabellen mit Kopfzeile. Gegenprobe `__maske14Aus`. ──
const M14_AUS = () => !!(globalThis as { __maske14Aus?: boolean }).__maske14Aus;
/** Gebräuchliche Vornamen. Zwei große Wörter allein sind kein Name (enge Maske, Klaus 01.12.2026: Begriffe bleiben lesbar) – steht ein Vorname davor, schon.
 *  Nicht dabei, was auch ein gewöhnliches Wort ist (August, Mark, Rosa, Heide, Kiran …). */
const VORNAMEN = new Set(`aaron achim ada adam adelheid adem adrian adriana agathe agnes ahmed ahmet aida aileen alan albert albrecht alena alessia alessandro alex alexa alexander alexandra alexandru alexej alfons alfred ali alia alice alicia alina alisa allan alma alois alwin amalia amanda amelie amina amir amira ana anastasia andre andré andrea andreas andrej andrzej andy anette angela angelika angelina anika anita anja anna annabell anne annegret anneke anneliese annelie annemarie annett annette annika ansgar antje anton antonia antonio apollonia ariane arian arif arndt arne arno arnold arthur artur arved asad ashley astrid axel aylin ayse ayşe
balthasar barbara bärbel bartosz bastian beate beatrice beatrix ben benedikt benjamin bennet benno bent bernadette bernard bernd bernhard bert berta bertha bertold bertram bettina bianca bilal birgit birte birthe björn bodo boris brigitta brigitte britt britta bruno burkhard camilla carina carl carla carlo carlos carmen carola carolin carolina caroline carsten caspar catharina cathrin cecilia celina celine cem charlotte chiara chris christa christel christian christiane christina christine christof christoph christopher clara clarissa claudia claus clemens conny constantin constanze cora cordula corina corinna cornelia cornelius cosima
dagmar damian dana daniel daniela dariusz david davide deborah denise dennis denis derya detlef detlev diana dieter dietmar dietrich dilara dimitri dirk dominic dominik dominique dora doreen doris dorit dorothea dorothee ebru eckart eckhard edda edeltraud edgar edith eduard edwin egon ehsan eike ekkehard elena eleni eleonore elfriede elena elias elif elina elisa elisabeth elke ella ellen elli elmar elsa else elvira emanuel emil emilia emilie emily emine emma emre enno enrico erhard eric erich erik erika erkan erna erwin esra esther eugen eva eveline evelyn ewa ewald
fabian fabienne fatima fatma felicitas felix ferdinand fernando finja finn fiona florian folkert frank franz franziska frauke fred frederik frederike frieda friedel friedemann friederike friedhelm friedrich fritz gabi gabriel gabriela gabriele galina georg georgios gerald gerd gerda gerhard gerlinde germaine gernot gero gerrit gertraud gertrud gesa gesine gina giovanni gisela giuseppe gitta gottfried götz grażyna greta grete gudrun guido günter günther gunnar gustav hakan halina hanna hannah hannelore hannes hans hansjörg harald harry hartmut hasan hatice hauke hedda hedwig heidemarie heidi heidrun heike heiko heiner heino heinrich heinz helene helena helga hella helge hellmut helmut helmuth henning henri henriette henrik henry herbert heribert hermann hermine herta hertha hilde hildegard hiltrud holger horst hubert hubertus hugo hülya hussein
ibrahim ida igor ilona ilse ilka ilva imke ina ines inga inge ingeborg ingo ingrid insa irene irina irma irmgard irmtraud isabel isabell isabella isabelle ismail ivan ivana ivo iwan jaqueline jacqueline jakob jakub jan jana janina janine janna janne jannik jannis jannes jaroslaw jasmina jasper jean jeanette jella jennifer jenny jens jeremias jerzy jessica jessika jette joachim joana jochen joel johan johann johanna johannes jolanta jonas jonathan jonna jörg jörn josef josefa josefine josephine joseph joshua juan judith jule julia julian juliana juliane julius juri jürgen jurij jutta justin justus
kai karen karim karin karina karl karla karlheinz karola karolin karolina karoline karsten kaspar katarina katarzyna käte käthe katharina kathleen kathrin kati katja katrin kay kemal kerstin kevin kilian kim kirsten kjell klaas klara klaus knut konrad konstantin konstanze korbinian kornelia krystyna kristian kristin kristina krzysztof kurt lara larissa lars lasse laura laurenz laurin lea leah leander lena leni lennard lennart leo leon leona leonard leonhard leonie leonore leopold leyla liane lidia lilian liliana lilli lilly lina linda linnea linus lisa lisbeth liselotte lorena lorenz lotta lotte louis louisa louise luca lucas lucia lucie ludger ludmila ludwig luis luisa luise luka lukas lutz lydia
madeleine magda magdalena maik maike maja makbule malgorzata malte malwina mandy manfred manja manuel manuela mara marc marcel marcin marco marcus marek mareike maren margarete margaretha margit margitta margot margrit margret maria marian mariana marianne marie marieke mariele marija marika marina mario marion marisa marita marius mariusz marko markus marlen marlene marlies marlis marta martha marthe martin martina marvin mathias mathilda mathilde matteo matthias mattis maurice max maxi maximilian maximiliane maya mechthild mehmet meike melanie melina melissa meral merle merlin merve meta metin mia micha michael michaela michail michal michel michelle miguel mike mikhail milan milena mila minna mira miriam mirko mirjam mohamed mohammad mohammed mona monika moritz muhammed murat mustafa myriam
nadine nadja nancy natalia natalie natascha nele nelli nermin nick niclas nico nicola nicolas nicole niels nikita niklas niko nikola nikolai nikolaus nils nina nino noah noel nora norbert nuray nuri oktay olaf ole oleg olga oliver olivia omar onno orhan ortrud ortwin oskar osman oswald otmar ottilie otto özlem pablo pascal patricia patrick patrizia paul paula paulina pauline pavel pawel peer peter petra philine philip philipp phillip pia pierre piotr rabea rafael raik raimund rainer ralf ralph ramona raphael raphaela rasmus rebecca rebekka regina regine reiner reinhard reinhardt reinhold renate rené renee ricarda ricardo richard rita rieke robert roberto robin roderich roger roland rolf romina romy ronald ronja ronny rosalie rosemarie rosina roswitha rüdiger rudi rudolf rupert ruth
sabine sabrina salome salvatore samira samuel sandra sandro sara sarah sascha saskia sebastian selin selina selma semra serdar sergej sergio serkan sibylle siegbert siegfried sieglinde siegmund siegrid sigmund sigrid silas silja silke silvana silvia silvio simon simona simone sina sinan snežana sofia sofie solveig sönke sonja sophia sophie sören stefan stefanie steffen steffi stella stephan stephanie steve steven stjepan stine susan susann susanna susanne suse sven svenja svetlana swantje swen sybille sylke sylvia sylwia tabea tamara tanja tarek tatjana tessa thea theodor theo theresa therese theresia thies thilo thomas thore thorben thorge thorsten tilda till tillmann tilman tilo tim timm timo timon tina tino tjark tjorben tobias tom tomas tomasz toni tore torben torge torsten traute traudel trude
udo ulf uli ulla ulrich ulrike ursel ursula uschi uta ute utz uwe valentin valentina valerie vanessa vasile vera verena verona veronika vicky victor viktor viktoria vincent vinzenz viola vitali vivian vivien volker volkmar walburga waldemar walter waltraud waltraut wanda werner wiebke wieland wilfried wilhelm wilhelmine willi willy wilma winfried witold wladimir wojciech wolf wolfgang wolfram wulf xaver yannick yannik yannis yasemin yasmin yusuf yvonne zbigniew zeynep zoe zofia anke ernst lothar rosa`.split(/\s+/));
const V_WORT = "\\p{Lu}\\p{Ll}+(?:['’]\\p{Lu}\\p{Ll}+)?", V_KETTE = `${V_WORT}(?:-${V_WORT})*`;
const V_ZUSATZ = "(?:von der|von dem|van der|van den|von|van|de|zu|zur|al|el)";
const V_FOLGE_RE = new RegExp(`(?<![\\p{L}\\p{N}⟦@_/-]|[\\p{L}\\p{N}]\\.)${V_KETTE}(?:[ \\t]+(?:${V_ZUSATZ}[ \\t]+)?${V_KETTE}){1,7}(?![\\p{L}\\p{N}@-])`, "gu");
const LANDSCHAFT = /(?:württemberg|pfalz|westfalen|holstein|anhalt|vorpommern|lothringen|ungarn|herzegowina)$/iu;
/** Kein Namenswort: Beschriftung, Stelle, Gewerbe, Hauptwort, Landesteil. */
const sachwort = (w: string) => istStopp(w) || istFormwort(w) || istFeldwort(w) || stelleWort(w) || GEWERBE.test(w) || KEIN_NAMENSTEIL.has(w.toLowerCase()) || AMT_TITEL.test(w) || LANDSCHAFT.test(w) || FIRMA_IN_ZEILE.test(w);
const GEWERBE_WORT = new RegExp(`^${GEWERBE.source}$`, GEWERBE.flags);
/** Nach einem Vornamen gilt jedes große Wort als Nachname, außer es ist eindeutig keiner („Otto Versand“, „Erika Rechnung“). */
const keinNachname = (w: string) => istStopp(w) || /^(?:jan|feb|mrz|mär|apr|jun|jul|aug|sep|sept|okt|nov|dez)$/i.test(w) || istFeldwort(w) || KEIN_NAMENSTEIL.has(w.toLowerCase()) || AMT_TITEL.test(w) || stelleWort(w) || GEWERBE_WORT.test(w) || LANDSCHAFT.test(w);
/** Namen ohne Anrede: Vorname (Liste) + Nachname, und Vorname + Doppelname auch ohne Liste („Merit Müller-Lüdtke“). Firmen („Ole Brink GmbH“, „Ernst Klett Verlag“) bleiben. */
export function namenOhneAnrede(text: string): string[] {
  if (M14_AUS()) return [];
  const out = new Set<string>(), gross = (w: string) => /^\p{Lu}/u.test(w), vorname = (w: string) => { const t = w.split("-"); return t.some((x) => VORNAMEN.has(x.toLocaleLowerCase("de"))) && !t.some(keinNachname); }; // nicht „Marie-Curie-Schule“
  for (const m of text.matchAll(V_FOLGE_RE)) {
    const w = m[0].split(/[ \t]+/), spalten = m[0].includes("\t"), danach = text.slice((m.index || 0) + m[0].length);
    for (let i = 0; i < w.length - 1; i++) {
      let ende = i, grosse = 0;
      if (gross(w[i]) && vorname(w[i])) { // höchstens zwei große Wörter hinter dem Vornamen („Mara Lena Testfeld“)
        for (let k = i + 1; k < w.length && grosse < (spalten ? 1 : 2); k++) { if (!gross(w[k])) continue; if (w[k].split("-").some(keinNachname)) break; ende = k; grosse++; }
      } else if (gross(w[i]) && w[i + 1].includes("-") && gross(w[i + 1])) {
        const teile = [...w[i].split("-"), ...w[i + 1].split("-")];
        if (w[i] !== "Bad" && !/^(?:kein|mein|dein|sein|ihr|unser|eur|dies|jed|all|welch|manch|solch)(?:e|er|es|en|em)?$/i.test(w[i]) /* „Keine Live-Abfrage“ */ && (LECK_TEILE_AUS() || !GEBIET_WORT.test(w[i])) && teile.every((x) => x.length >= 3 && !sachwort(x) && !HAUPTWORT_ENDE.test(x)) && !/(?:isch|lich|ig|los|bar|sam|haft|sch|eut|ell|iv|al|när|end)(?:e|er|es|en|em)$/iu.test(w[i])) ende = i + 1;
      }
      if (ende === i) continue;
      const folgt = w[ende + 1] ?? "";
      if (!(ende === w.length - 1 && RECHTSFORM_DANACH.test(danach)) && !GEWERBE_WORT.test(folgt) && !/(?:versicherung|versand|verlag|bank|werke?|kasse)$/i.test(folgt)) for (const x of spalten ? w.slice(i, ende + 1) : [w.slice(i, ende + 1).join(" ")]) out.add(x); // Spalten bleiben Spalten
      i = ende;
    }
  }
  // Teil 3: der Name bricht am Zeilenende um („Frau Mara⏎Testfeld zahlt“, „Herrn Jorin⏎Distelkamp“) – beide Wörter einzeln, die Zeilen bleiben
  if (!M13_AUS()) for (const m of text.matchAll(NAME_UMBRUCH_RE)) if ((m[1] || vorname(m[2])) && !m[2].split("-").some(keinNachname) && !m[3].split("-").some((x) => keinNachname(x) || sachwort(x) || HAUPTWORT_ENDE.test(x))) { out.add(m[2]); out.add(m[3]); }
  return [...out];
}
const NAME_UMBRUCH_RE = new RegExp(`(?<![\\p{L}\\p{N}⟦@_/-])((?:Herrn?|Frau|Familie|Eheleute)[ \\t]+(?:(?:Dr|Prof)\\.[ \\t]*)*)?(${V_KETTE})[ \\t]*\\n[ \\t]*(${V_KETTE})(?=[ \\t]*(?:$|[\\n,.;:!?)]|\\p{Ll}))`, "gu");
// ── 2.28.138 (Fund Private Akte und Datei-Organizer): Nachname in GROSS hinter dem Vornamen („Frau Mara TESTFELD“, „Mara TESTFELD“, „MARA TESTFELD“, „TESTFELD Mara“ allein in der Zeile, „geb. PROBEWALD“) ──
const G_WORT = "\\p{Lu}[\\p{Lu}ß]{1,29}(?:['’]\\p{Lu}{2,})?", G_KETTE = `${G_WORT}(?:-${G_WORT})*`, G_ENDE = "(?![\\p{Lu}\\p{N}@_/-]|(?!s(?![\\p{L}]))\\p{L})", G_ZUSATZ = `(?:${V_ZUSATZ}|VON DER|VON DEM|VAN DER|VAN DEN|VON|VAN|DE|ZU|ZUR|AL|EL)`, G_ANFANG = "(?<![\\p{L}\\p{N}⟦@_/.-])";
const G_ANREDE_RE = new RegExp(`(?<![\\p{L}])(?:Herrn?|Frau|Familie|Fam\\.|Eheleute[n]?|Ehepaar)[ \\t]*\\n?[ \\t]*(?:(?:Dr|Prof|Dipl|med|Ing|jur|phil)\\.(?:-Ing\\.)?[ \\t]*){0,4}((?:${V_KETTE}[ \\t]+){0,3}(?:${G_ZUSATZ}[ \\t]+)?${G_KETTE})${G_ENDE}`, "gu");
const G_VORNAME_RE = new RegExp(`${G_ANFANG}(${V_KETTE}|${G_KETTE})((?:[ \\t]+${V_KETTE}){0,2})[ \\t]+(?:${G_ZUSATZ}[ \\t]+)?(${G_KETTE})${G_ENDE}`, "gu");
const G_ZEILE_RE = new RegExp(`^[ \\t]*(?:\\d{1,2}[:.)][ \\t]*)?(${G_KETTE})[ \\t]+(${V_KETTE})((?:[ \\t]+${V_KETTE}){0,2})[ \\t]*[,.;]?[ \\t]*$`, "gmu");
const G_UMBRUCH_RE = new RegExp(`(?<![\\p{L}\\p{N}⟦@_/-])(${V_KETTE}|${G_KETTE})[ \\t]*\\n[ \\t]*(${G_KETTE})(?=[ \\t]*[,.;]?[ \\t]*(?:\\n|$))`, "gu");
const G_GEB_RE = new RegExp(`(?<![\\p{L}])(?:[Gg]eb|GEB)(?:\\.|orener?|OREN[ER]*)[ \\t]+(${G_KETTE})${G_ENDE}`, "gu");
/** Abkürzungen und Marken, die wie ein Nachname in GROSS hinter einem Vornamen stehen können („Karl MAN Lkw“, „Mara AOK“). */
const G_ABK = new Set("AOK DAK BKK IKK TKK KKH HEK ADAC AVD TÜV DEKRA GTÜ BMW MAN VW KTM GEZ GEMA ZDF ARD NDR WDR MDR SWR HR RBB PDF ZIP CSV XML USB DVD CD TV PC EDV IT KI OCR SMS MMS WLAN LTE GPS PIN PUK TAN QR SEPA EC DHL DPD GLS UPS DB VBB HVV MVV RMV VRR EDEKA REWE ALDI LIDL IKEA OBI GMBH MBH KG AG SE UG OHG GBR EG EV EU USA UNO BRD DDR SPD CDU CSU FDP AFD DGB IG GEW DRK THW ASB DLRG LKW PKW KFZ HU AU BU PKV GKV BAFÖG ALG HARTZ OP MRT CT EKG ICD URL WWW HTTP HTTPS".split(" "));
/** Betonte gewöhnliche Wörter hinter einem Namen („Mara HAT bezahlt“, „Eva NICHT anrufen“). */
const G_WORTE = new Set("IST SIND WAR WAREN HAT HABEN HATTE WIRD WURDE WERDEN SOLL SOLLTE MUSS MUSSTE KANN KONNTE DARF WILL MÖCHTE BRAUCHT ZAHLT BEZAHLT KOMMT GEHT FEHLT MACHT NICHT NICHTS KEIN KEINE KEINEN NIE NIEMALS IMMER NUR AUCH NOCH SCHON SEHR HEUTE MORGEN GESTERN JETZT GLEICH SOFORT BALD WICHTIG DRINGEND EILT EILIG BITTE DANKE ACHTUNG JA NEIN OK ALLE ALLES NEU ALT HIER DORT ERST ZUERST DANN DANACH WIEDER SELBST ALLEIN BEIDE MEHR WENIGER GANZ GENAU".split(" "));
/** `anrede`: hinter „Frau Mara …“ steht auch ein Wort wie NEUHAUS oder BECKERBANK als Nachname. */
const keinGross = (w: string, anrede = false) => w.split("-").some((x) => KZ_NICHT.has(x) || G_ABK.has(x) || G_WORTE.has(x) || x.length < 2 || (anrede ? istStopp(x) || istFeldwort(x) || HAUPTWORT_ENDE.test(x) || KEIN_NAMENSTEIL.has(x.toLowerCase()) : keinNachname(x) || istFormwort(x))) || w.replace(/[^\p{L}]/gu, "").length < 3;
export function grossNamen(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __maske16Aus?: boolean }).__maske16Aus) return [];
  const out = new Set<string>(), vorname = (w: string) => { const t = w.split("-"); return t.some((x) => VORNAMEN.has(x.toLocaleLowerCase("de"))) && !t.some(keinNachname); };
  const rein = (w: string) => w.replace(/\s+/g, " ").trim();
  for (const m of text.matchAll(G_ANREDE_RE)) { const w = rein(m[1]).split(" "), nach = w[w.length - 1]; if (!keinGross(nach, true) && !w.slice(0, -1).some((x) => /^\p{Lu}/u.test(x) && !/^(?:VON|VAN|DER|DEN|DEM|DE|ZU|ZUR|AL|EL)$/.test(x) && keinNachname(x))) { out.add(w.join(" ")); out.add(nach); } }
  for (const m of text.matchAll(G_UMBRUCH_RE)) if (vorname(m[1]) && !keinGross(m[2])) { out.add(m[1]); out.add(m[2]); } // „Mara⏎TESTFELD“ – beide einzeln, die Zeilen bleiben
  for (const m of text.matchAll(G_GEB_RE)) if (!keinGross(m[1])) out.add(m[1]);
  for (const m of text.matchAll(G_ZEILE_RE)) if (vorname(m[2]) && !keinGross(m[1]) && !m[3].trim().split(/\s+/).some((x) => x && keinNachname(x))) { out.add(rein(m[0].replace(/^[ \t]*\d{1,2}[:.)]/, "").replace(/[,.;]?[ \t]*$/, ""))); out.add(m[1]); }
  G_VORNAME_RE.lastIndex = 0;
  for (let m = G_VORNAME_RE.exec(text); m; m = G_VORNAME_RE.exec(text)) {
    const [ganz, erst, mitte, nach] = m, danach = text.slice(m.index + ganz.length), zwischen = mitte.trim().split(/\s+/).filter(Boolean);
    const doppelt = /^\p{Lu}\p{Ll}/u.test(erst) && !zwischen.length && nach.includes("-") && nach.split("-").every((x) => x.length >= 3 && !sachwort(x)) && !sachwort(erst) && !GEBIET_WORT.test(erst) && erst !== "Bad" && !/(?:isch|lich|ig|los|bar|sam|haft|sch|eut|ell|iv|al|när|end)(?:e|er|es|en|em)$/iu.test(erst);
    if ((vorname(erst) || doppelt) && !keinGross(nach) && !zwischen.some(keinNachname) && !RECHTSFORM_DANACH.test(danach) && !/^[ \t]+(?:GMBH|AG|KG|OHG|UG|SE|E\.\s?V)(?!\p{L})/u.test(danach) && !GEWERBE_WORT.test(/^[ \t]+([\p{L}-]+)/u.exec(danach)?.[1] ?? "") && !/^[ \t]+[\p{L}-]*(?:versicherung|versand|verlag|bank|werke?|kasse|schule|stiftung|institut)(?!\p{L})/iu.test(danach)) { out.add(rein(ganz)); out.add(nach); }
    else G_VORNAME_RE.lastIndex = m.index + erst.length; // „Rechnung Mara TESTFELD“: beim nächsten Wort weitersuchen
  }
  return [...out];
}
// ── 2.28.138 (Fund Familienbüro, Co-Pilot): „Name: …“ auch in einer Aufzählung, fett, mitten im Satz oder klein („- Name: …“, „**Name:** …“, „Bitte prüfen. Name: …, danke“) ──
const IN = "(?:[/:*]?\\(?-?in(?:nen)?\\)?)?"; // „Mieter/in“, „Fahrer(in)“, „Kundinnen“
const NAMENSFELD = "(?:(?:(?:Nach|Familien)?name),[ ]?Vorname|Vorname,[ ]?(?:Nach|Familien)?name|Vor-?[ ]?(?:und|u\\.|&|/)[ ]?(?:Nach|Zu|Familien)name|(?:Vor|Nach|Zu|Familien|Geburts|Ruf|Mädchen|Ehe|Kunden|Patienten)?namen?(?:[ ](?:des|der|vom|von)[ ](?:Kindes|Mutter|Vaters|Ehegatten|Ehefrau|Ehemanns|Partners|Partnerin|Patienten|Patientin|Versicherten|Kunden|Kundin|Antragstellers|Antragstellerin|Mieters|Mieterin|Schülers|Schülerin|Kontoinhabers|Kontoinhaberin|Halters|Halterin|Fahrers|Fahrerin|Ansprechpartners|Person))?|(?:Full|First|Last|Family|Given|Middle|Maiden|Customer|Patient|Insured|Client|Member|Employee|Contact|Tenant|Applicant)(?:['’]s)?[ ]?names?|Surname)";
const PERSONENFELD = `(?:(?:Mit)?Versicherte[rn]?(?:[ ]Person)?|(?:Betreute|Verstorbene|Geschädigte|Bevollmächtigte|Erziehungsberechtigte|Sorgeberechtigte)[rn]?(?:[ ]Person)?|(?:Mit)?Fahrer${IN}|(?:Fahrzeug|Tier)?Halter${IN}|(?:Mit)?Schüler${IN}|Mitarbeiter${IN}|(?:Sach)?bearbeiter${IN}|Betreuer${IN}|Unterschrift|Unterzeichner${IN}|Zahler${IN}|(?:Unter|Haupt|Mit|Ver)?mieter${IN}|Patient${IN}|(?:Konto|Karten)inhaber${IN}|Antragsteller${IN}|Ehegatt(?:e|in)|Ehefrau|Ehemann|Ehepartner${IN}|Lebenspartner${IN}|Kind(?:er)?|Sohn|Tochter|Bruder|Schwester|(?:Groß|Schwieger|Pflege)?(?:eltern|mutter|vater)|Arbeitnehmer${IN}|(?:Mit|Widerbe|Be)?kläger${IN}|(?:Mit)?Beklagte[rn]?|(?:Gesamt)?Schuldner${IN}|Gläubiger${IN}|Erblasser${IN}|(?:Mit|Allein)?Erb(?:e|in|en)|(?:Ver)?Pächter${IN}|Mitglied|Bewohner${IN}|Auszubildende[rn]?|(?:Gesetzliche[rn]?[ ])?Vertreter${IN}|Teilnehmer${IN}|Zeug(?:e|in|en)|Vollmachtgeber${IN}|Nutzer${IN}|(?:Mit)?Reisende[rn]?|Gast|Gäste|Fluggast|Fluggäste|Passagiere?|Trauzeug(?:e|in)|Hebamme|(?:Haus|Zahn|Fach|Kinder)?(?:arzt|ärztin)|Lehrer${IN}|Bewerber${IN}|Beschäftigte[rn]?|Bearbeitet[ ]von|Unterschrieben[ ]von|Unterzeichnet[ ]von|Ansprech(?:partner${IN}|person)|Kontaktperson|Notfallkontakt|Passengers?|Guests?|Travell?ers?|Insured(?:[ ]Person)?|(?:Policy|Account|Card)[ ]?holder|Beneficiary|Driver|Employee|Tenant|Landlord|Applicant|Guardian|Spouse|Child(?:ren)?|Son|Daughter|Mother|Father|Signed[ ]by|Next[ ]of[ ]kin|Contact[ ]person)`;
const STELLENFELD = `(?:Kontakt|Kund(?:e|in)|(?:Rechnungs|Zahlungs|Leistungs|Waren|Brief|Mit)?empfänger${IN}|(?:Vertrags|Firmen)?inhaber${IN}|Absender${IN}|Auftrag(?:geber|nehmer)${IN}|(?:Ver)?Käufer${IN}|Eigentümer${IN}|Vertragspartner${IN}|(?:Rechnung|Lieferung|Zustellung|Versand)[ ]an|Contact|Customer|Client|Recipient|Sender|Payee|Payer|Claimant|Buyer|Seller)`; // hier steht auch eine Firma: erst ab zwei Wörtern
const WERT_WORT = "(?:[\\p{L}][\\p{L}'’-]{1,30}|\\p{L}\\.(?=[ \\t]?\\p{L}))";
const NAME_ZEILE_RE = new RegExp(`(?<![\\p{L}\\p{N}_/.-])(?:(${NAMENSFELD})|(${PERSONENFELD})|(${STELLENFELD})|Von|An|From|To)[*_]{0,3}[ \\t]{0,200}(?::|=|[-–](?=[ \\t]))[*_]{0,3}[ \\t]{0,200}(\\n[ \\t]{0,8})?(?:(?:Herrn?|Frau)[ \\t]+)?(${WERT_WORT}(?:(?:[ \\t]+(?:&[ \\t]+)?|(?<=\\.))${WERT_WORT}){0,7})(,[ \\t]?${WERT_WORT})?(?![\\p{L}\\p{N}@])`, "giu");
const FELD_KEIN_NAME = /^(?:wird|werden|wurden?|ist|sind|hat|haben|kann|soll|muss|darf|folgt|fehlt|bitte|siehe|wie|oben|unten|vorne?|hinten|hier|dort|dito|ebenso|selbst|gleich(?:e[rs]?)?|beschrieben|genannt|angegeben|vorhanden|bekannt|unbekannt|leer|eintragen|ausfüllen|angeben|noch|nicht|kein(?:e[rsn]?)?|ja|nein|und|oder|mit|ohne|für|bei|bis|nach|alle|info|kaution|aufnahme|entlassung|fahrzeug|aktenzeichen|zentrale|vollzeit|teilzeit|minijob|mädchen|junge|team|support|corp|office|see|none|below|above|kunden(?:service|dienst|center)|.*(?:service|center|zeichen|zeug|abteilung|team|zentrale))$/i;
const N_PARTIKEL = /^(?:von|van|der|den|dem|de|zu|zur|al|el)$/i;
export function namenAusFeldern(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __maske16Aus?: boolean }).__maske16Aus) return [];
  const out = new Set<string>();
  for (const m of text.matchAll(NAME_ZEILE_RE)) {
    const [ganz, name, person, stelle, zeile, wert, danach] = m, ende = /^[ \t]*(?:$|[\n,;.()|*_!?])/.test(text.slice(m.index + ganz.length, m.index + ganz.length + 40)) || !!danach;
    // „Tilda und Jorin Mooskamp“ sind zwei Namen, „Mooskamp, Jorin“ hinter einem Namensfeld auch
    let doppelt = false; const stuecke = wert.trim().split(/[ \t]+(?:und|and|sowie|&)[ \t]+/iu); const nach = danach ? danach.slice(1).trim() : ""; if (nach && stuecke.length === 1 && /^\p{Lu}\S*$/u.test(stuecke[0]) && /^\p{Lu}/u.test(nach) && (name || person || VORNAMEN.has(nach.toLocaleLowerCase("de")))) { stuecke.push(nach); doppelt = !name && !person; }
    const zwei = doppelt || stuecke.length > 1 && stuecke.some((x) => /[ \t]/.test(x)); // „Kunde: Tilda und Jorin Mooskamp“: auch der Vorname allein
    for (const stueck of stuecke) {
      let w = stueck.replace(/\.(?=\p{L})/gu, ". ").split(/[ \t]+/); const gross = /^\p{Lu}/u.test(w[0]), kein = (x: string) => FELD_KEIN_NAME.test(x) || sachwort(x) || HAUPTWORT_ENDE.test(x) || KZ_NICHT.has(x) || (gross ? G_WORTE.has(x) : alltagsFest(x));
      if (FIRMA_IN_ZEILE.test(stueck) || RECHTSFORM_DANACH.test(text.slice(m.index + ganz.length, m.index + ganz.length + 30))) continue;
      if (gross) { let n = 1; while (n < w.length && ((/^\p{Lu}/u.test(w[n]) && !kein(w[n])) || (N_PARTIKEL.test(w[n]) && n + 1 < w.length))) n++; w = w.slice(0, n); while (w.length > 1 && N_PARTIKEL.test(w[w.length - 1])) w.pop(); } // „Jorin Mooskamp bitte melden“, „Jorin Mooskamp Rechnung vom …“
      const teile = w.filter((x) => !N_PARTIKEL.test(x)), voll = w.join(" ");
      if (!gross && (!(name || ((person || stelle) && !zeile)) || !ende || teile.length < 2 || teile.length > 3)) continue; // klein nie hinter „von“/„an“, und nur zwei oder drei Wörter
      if (!teile.length || teile.length > 5 || (teile.length < 2 && !(name || person || zwei))) continue;
      if (voll.length < 3 || teile.some(kein)) continue;
      out.add(voll);
    }
  }
  return [...out];
}
// ── 2.28.139 (Fund Datei-Organizer): hinter einem Personenfeld stehen oft mehrere Personen – „Gast: Lenz Henrik, Jaworski Ewa“, „Mieter: Lenz / Okafor-Lenz“, untereinander –,
//    im Flugschein auch als „TIEDEMANN/MAREN MRS“. Jede Person der Liste ganz, nicht nur die erste. ──
const LISTENFELD = `(?:(?:Mit)?Reisende[rn]?|Gast|Gäste|Gästeliste|Fluggast|Fluggäste|Passagiere?|(?:Unter|Haupt|Mit)?mieter${IN}|Teilnehmer${IN}|Teilnehmerliste|Kinder|Bewohner${IN}|(?:Mit)?Versicherte[rn]?|Schüler${IN}|Mitarbeiter${IN}|Nutzer${IN}|Erben|Eltern|Zeugen|Mitglieder|Passengers?|Guests?|Travell?ers?|Children|Tenants?)`;
const LISTE_RE = new RegExp(`(?<![\\p{L}\\p{N}_/.-])(${LISTENFELD})?(${PERSONENFELD})?[*_]{0,3}[ \\t]{0,20}:[*_]{0,3}[ \\t]{0,20}([^\\n:]{0,600})`, "giu");
const FLUG_RE = /(?<![\p{L}\p{N}/])(\p{Lu}[\p{L}'’-]{1,30}(?:[ \t]\p{Lu}[\p{L}'’-]{1,30})?)\/(\p{Lu}[\p{L}'’-]{1,30}(?:[ \t]\p{Lu}[\p{L}'’-]{1,30})?)[ \t]?(MRS|MR|MS|MISS|MSTR|CHD|INF|DR|Mrs|Mr|Ms|Miss)(?![\p{L}\p{N}])/gu;
const LISTE_STUECK = new RegExp(`^(?:(?:Herrn?|Frau)[ \\t]+)?(\\p{Lu}[\\p{L}'’-]{1,30}(?:[ \\t]+(?:(?:von|van|de|der|den|zu|al|el)[ \\t]+){0,2}\\p{Lu}[\\p{L}'’-]{1,30}){0,3})$`, "u");
export function namenInListen(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __maske17Aus?: boolean }).__maske17Aus) return [];
  const out = new Set<string>(), kein = (x: string) => FELD_KEIN_NAME.test(x) || sachwort(x) || istFeldwort(x) || HAUPTWORT_ENDE.test(x) || KZ_NICHT.has(x) || G_WORTE.has(x) || GEBIET_WORT.test(x) || /^(?:Bad|Sankt|St|Insel|Fach|Klasse|Kurs|Gruppe|Stufe|Station|Raum|Haus|Platz|Sitz|Etage|Anreise|Abreise|Beginn|Ende|Thema|Modul|Lehrgang|Stand|Lektion)$/.test(x);
  const vorname = (x: string) => x.split("-").some((y) => VORNAMEN.has(y.toLocaleLowerCase("de")));
  const personVorn = new RegExp(`(?:${LISTENFELD}|${PERSONENFELD}|${NAMENSFELD})[ \\t]*:[^\\n]*$`, "iu");
  // „KOPF/HALS MR“ ist eine Untersuchung: „MR“ allein zählt nur mit Vorname oder Personenfeld davor
  for (const m of text.matchAll(FLUG_RE)) if ((!/^(?:MR|MS|DR|INF)$/.test(m[3]) || m[2].split(/[ \t]/).some(vorname) || personVorn.test(text.slice(Math.max(0, m.index - 200), m.index))) && ![m[1], m[2]].some((x) => x.split(/[ \t]/).some(kein))) { out.add(m[1]); out.add(m[2]); out.add(`${m[1]}/${m[2]}`); }
  /** `liste`: das Feld nennt üblicherweise mehrere Personen – dann genügen zwei Namenwörter, sonst muss ein Vorname dabei sein */
  const nimm = (stueck: string, liste: boolean, einzeln: boolean) => {
    const w = LISTE_STUECK.exec(stueck.replace(/^[ \t]*(?:[-*•]|\d{1,2}[.)])[ \t]+/u, "").replace(/[ \t]*\([^()]{0,40}\)[ \t]*$/u, "").trim())?.[1]; if (!w) return false;
    const teile = w.split(/[ \t]+/).filter((x) => !N_PARTIKEL.test(x)); if (teile.some(kein) || FIRMA_IN_ZEILE.test(w)) return false;
    if (teile.length < 2 ? !einzeln : !(liste || teile.some(vorname))) return false;
    out.add(w.replace(/[ \t]+/g, " ")); return true;
  };
  for (const m of text.matchAll(LISTE_RE)) {
    const liste = !!m[1]; if (!liste && !m[2]) continue; const wert = m[3];
    if (wert.trim()) { const schraeg = /^[^,;]*[ \t]\/[ \t]/.test(wert); for (const s of wert.split(/[,;]|[ \t]\/[ \t]|[ \t](?:und|and|sowie|&)[ \t]/u).slice(0, 30)) nimm(s.replace(/[.!?|*_]+[ \t]*$/, ""), liste, schraeg); continue; }
    if (liste) for (const z of text.slice(m.index + m[0].length + 1, m.index + m[0].length + 1500).split("\n").slice(0, 30)) if (!z.trim() || !nimm(z.replace(/[,;][ \t]*$/, ""), true, false)) break;
  }
  return [...out];
}
// ── 2.28.138 (Fund Workflow PDF Pro): Anrede mit Adelswort („Herr von Heydekamp“, „Frau de Vries“) und alles in GROSS („SEHR GEEHRTE FRAU OSTERLOH“, „HERR KRUTHOFF ZAHLT“) ──
const A_TITEL = "(?:(?:Dr|Prof|Dipl|med|Ing|jur|phil|DR|PROF|MED|JUR)\\.(?:-Ing\\.)?[ \\t]*){0,4}(?:(?:Baron(?:in|esse)?|Freiherr|Freifrau|Freiin|Graf|Gräfin|Fürst(?:in)?|Prinz(?:essin)?|Ritter|Edler|Edle)[ \\t]+)?";
const A_ADEL_RE = new RegExp(`(?<![\\p{L}])(?:Herrn?|Frau|Familie|Fam\\.|Eheleuten?|Ehepaar|Geschwister|HERRN?|FRAU|FAMILIE|EHELEUTEN?)(?:[ \\t]+|[ \\t]*\\n[ \\t]*)${A_TITEL}((?:von|van|vom|de|del|della|di|da|du|dos|le|la|af|zu|zum|zur|ten|ter|al|el|VON|VAN|VOM|DE|ZU|ZUR|TEN|TER)(?:[ \\t]+(?:und[ \\t]+zu|der|den|dem|de|la|DER|DEN|DEM)){0,2}[ \\t]+(${V_KETTE}|${G_KETTE}))(?![\\p{L}\\p{N}@_/])`, "gu");
const A_GROSS_RE = new RegExp(`(?<![\\p{L}])(?:HERRN?|FRAU|FAMILIE|FAM\\.|EHELEUTEN?|EHEPAAR|GESCHWISTER)(?:[ \\t]+|[ \\t]*\\n[ \\t]*)${A_TITEL}(${G_KETTE}(?:[ \\t]+(?:&[ \\t]+)?${G_KETTE}){0,6})${G_ENDE}`, "gu");
const A_KEIN = /^(?:hause|haus|beginn|recht|unrecht|gast|besuch|fuß|polizei|post|feuerwehr|presse|zeitung|heizung|firma|bahn|kirche|gemeinde|nebenan|gegenüber|pflege|küche|aufsicht|technik|agentur|messe|reise)$/i;
export function namenHinterAnrede(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __maske16Aus?: boolean }).__maske16Aus) return [];
  const out = new Set<string>(), kein = (x: string) => (sachwort(x) && !LANDSCHAFT.test(x)) || alltagsFest(x) || HAUPTWORT_ENDE.test(x) || KZ_NICHT.has(x) || A_KEIN.test(x); // „Frau zu Anhalt“ ist ein Name
  for (const m of text.matchAll(A_ADEL_RE)) if (!m[2].split("-").every(kein)) { out.add(m[1].replace(/\s+/g, " ")); out.add(m[2]); }
  for (const m of text.matchAll(A_GROSS_RE)) for (const stueck of m[1].split(/[ \t]+(?:UND|&)[ \t]+/u)) {
    const w = stueck.trim().split(/[ \t]+/), n: string[] = [];
    for (const x of w) { if (/^(?:VON|VAN|DER|DEN|DEM|DE|ZU|ZUR|TEN|TER)$/.test(x)) { n.push(x); continue; } if (keinGross(x, true) || alltagsFest(x) || n.filter((y) => !N_PARTIKEL.test(y)).length > 3) break; n.push(x); }
    while (n.length && N_PARTIKEL.test(n[n.length - 1])) n.pop(); if (!n.length) continue;
    out.add(n.join(" ")); out.add(n[n.length - 1]); if (n.length > 2) out.add(n.slice(0, 2).join(" "));
  }
  return [...out];
}
// ── 2.28.138 (Fund Workflow PDF Pro): Tabelle, deren Spalten nur ein oder zwei Leerzeichen trennen („Name Geburtsdatum Ort⏎Jorin Mooskamp 03.04.1980 Kiel“) ──
const T_PERSON = new RegExp(`^(?:${NAMENSFELD}|${PERSONENFELD}|Kund(?:e|in)|Kontakt|Empfänger${IN}|Absender${IN}|Käufer${IN}|Eigentümer${IN}|Person|Beschäftigte[rn]?)$`, "iu"), T_WARE = /^(?:preis|einzelpreis|gesamtpreis|stückpreis|artikel|artikelnummer|menge|stück|anzahl|einheit|produkt|marke|ware|größe|gewicht|farbe)$/i;
const T_ZAHL = /^(?:nr\.?|lfd\.?|pos\.?|position|betrag|summe|miete|nebenkosten|kaution|saldo|gesamt|netto|brutto|datum|beginn|ende|von|bis|zeit|uhrzeit|stunden|tage|alter|jahr|wohnung|whg\.?|zimmer|raum|station|etage|bett|preis|menge|anzahl|zählerstand|verbrauch|kosten|beitrag|fällig|monat)$/i, T_TEXT = /^(?:art|status|bemerkung(?:en)?|notiz|unterschrift|abteilung|funktion|rolle|klasse|gruppe|kurs|beruf|artikel|leistung|thema|grund|stand|kategorie|kasse|krankenkasse|typ|tarif|land|staatsangehörigkeit)$/i;
type TSpalte = "N" | "V" | "G" | "O" | "A" | "T" | "Z" | "0" | "x";
function kopfSpalten(z: string): TSpalte[] | null {
  const w = z.trim().split(/[ \t]+/), aus: TSpalte[] = []; if (w.length < 2 || w.length > 14 || /\d/.test(z)) return null;
  for (let i = 0; i < w.length;) { let art: TSpalte | null = null, n = Math.min(4, w.length - i);
    for (; n > 0; n--) { const k = w.slice(i, i + n).join(" ").replace(/[:*]+$/, ""), s = SPALTE.find(([re]) => re.test(k))?.[1];
      art = /^name$/i.test(k) ? "N" : T_PERSON.test(k) || s === "NAME" ? "V" : s === "GEBURTSDATUM" ? "G" : s === "ORT" || s === "GEBURTSORT" ? "O" : s === "ADRESSE" ? "A" : s === "TELEFON" ? "T" : s === "NUMMER" ? "Z" : T_WARE.test(k) && !T_ZAHL.test(k) ? "x" : T_ZAHL.test(k) ? "0" : T_TEXT.test(k) ? "x" : null; if (art) break; }
    if (!art) return null; aus.push(art); i += n; }
  return aus;
}
export function tabelleOhneTrenner(text: string): Array<{ art: string; wert: string }> {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __maske16Aus?: boolean }).__maske16Aus) return [];
  const alle = new Map<string, { art: string; wert: string }>(), out = { push: (x: { art: string; wert: string }) => alle.set(`${x.art} ${x.wert}`, x) }, zeilen = text.split("\n");
  for (let i = 0; i + 1 < zeilen.length; i++) {
    if (zeilen[i].length > 200) continue; const kopf = kopfSpalten(zeilen[i]); if (!kopf) continue;
    const erste = kopf.findIndex((x) => x === "N" || x === "V"); if (erste < 0) continue;
    const ware = zeilen[i].trim().split(/[ \t]+/).some((x) => T_WARE.test(x)), nurName = !kopf.some((x) => "VGOATZ".includes(x)); if (ware && nurName) continue; // „Name Preis“ ist eine Warenliste
    if (kopf.slice(0, erste).some((x) => x !== "0" && x !== "G" && x !== "Z")) continue;
    let letzte = erste; while (kopf[letzte + 1] === "N" || kopf[letzte + 1] === "V") letzte++;
    const zahlDanach = letzte + 1 >= kopf.length || "0GTZ".includes(kopf[letzte + 1]);
    for (let j = i + 1, leer = 0, schon = false; j < zeilen.length; j++) {
      const z = zeilen[j]; if (z === zeilen[i]) break; /* derselbe Tabellenkopf noch einmal: ab dort liest der nächste Durchgang */ if (!z.trim()) { if (++leer > 1 || schon) break; continue; } if (/^[\s|:+=-]+$/.test(z)) continue; if (z.length > 400) break; // nach der ersten Zeile endet die Tabelle mit einer Leerzeile
      const m = new RegExp(`^[ \\t]*((?:[^\\s\\p{L}]*\\d[^\\s\\p{L}]*[ \\t]+){0,${erste ? 4 : 1}})(\\p{Lu}[\\p{L}.'’-]*(?:,?[ \\t]+(?:(?:von|van|de|der|den|zu)[ \\t]+){0,2}\\p{Lu}[\\p{L}.'’-]*){0,6})(?=[ \\t]|$)`, "u").exec(z); if (!m || /⟦/.test(z)) break;
      if (!/\d/.test(z) && !kopf.every((x) => "NVOx".includes(x))) break; // Fließtext unter der Tabelle
      let w = m[2].split(/[ \t]+/); const hoechstens = zahlDanach ? 6 : Math.max(2, letzte - erste + 1); let grosse = 0; w = w.filter((x) => (/^\p{Lu}/u.test(x) ? ++grosse <= hoechstens : grosse < hoechstens));
      const n = w.findIndex((x) => /^\p{Lu}/u.test(x) && (sachwort(x.replace(/[.,]$/, "")) || FELD_KEIN_NAME.test(x))); if (n >= 0) w = w.slice(0, n);
      if (w.length && !FIRMA_IN_ZEILE.test(m[2]) && !(nurName && w.length < 2)) { const rein = w.map((x) => x.replace(/,$/, "")); if (w.some((x) => /,$/.test(x)) || letzte > erste) rein.filter((x) => !N_PARTIKEL.test(x) && x.length > 1).forEach((x) => out.push({ art: "NAME", wert: x })); out.push({ art: "NAME", wert: rein.join(" ") }); if (rein.length > 1) out.push({ art: "NAME", wert: rein[rein.length - 1] }); }
      schon = true; if (n < 0 || w.length) { const rest = z.slice(m[0].length);
        if (kopf.includes("G")) { const d = [...z.matchAll(/(?<!\d)(?:\d{1,2}[./-]\d{1,2}[./-](?:\d{4}|\d{2})|\d{4}-\d{2}-\d{2})(?!\d)/g)], nr = kopf.filter((x, k) => x === "G" || (x === "0" && /^(?:datum|beginn|ende|von|bis|fällig)$/i.test(zeilen[i].trim().split(/[ \t]+/)[k] || ""))).indexOf("G"); if (d[nr]) out.push({ art: "GEBURTSDATUM", wert: d[nr][0] }); else if (d.length === 1) out.push({ art: "GEBURTSDATUM", wert: d[0][0] }); }
        if (kopf.includes("T")) { const f = /(?<![\d.,])(?:\+\d{2}[ \t]?\d{2,5}|0\d{2,5})(?:[ \t/-]{1,2}\d{2,9}){1,4}(?![\d.,])|(?<![\d.,])0\d{6,14}(?![\d.,])/.exec(rest); if (f) out.push({ art: "TELEFON", wert: f[0] }); }
        if (kopf.includes("Z")) for (const f of z.matchAll(/(?<![\p{L}\d.,/-])[A-Z]{0,3}\d{4,14}[A-Z]?\d{0,4}(?![\p{L}\d.,/-])/gu)) out.push({ art: "NUMMER", wert: f[0] });
        if (kopf[kopf.length - 1] === "O") { const f = /(?:^|[ \t])((?:\d{5}[ \t]+)?\p{Lu}[\p{L}-]{2,}(?:[ \t]+(?:(?:am|an der|bei|im)[ \t]+)?\p{Lu}[\p{L}-]{2,}){0,2})[ \t]*$/u.exec(rest); if (f && !f[1].split(/[ \t]+/).some((x) => /\p{L}/u.test(x) && (KEIN_ORT.test(x) || istFeldwort(x) || KZ_NICHT.has(x)))) out.push({ art: "ORT", wert: f[1] }); } }
    }
  }
  return [...alle.values()];
}
// ── 2.28.147 (Fund Workflow PDF Pro): Liste mit Überschrift und Trennzeichen („Name – Klasse⏎Mara Testfeld – 3a“, auch „ - “, „ / “, „|“, „;“, „:“, Tabulator und Leerzeilen dazwischen).
//    `tabellenWerte` verlangt zwei Personenspalten; ein Name ohne bekannten Vornamen neben „Klasse“, „Alter“, „Gruppe“ oder „Betrag“ blieb darum lesbar. Schalter `__strichListeAlt` = alter Stand. ──
const S_TRENNER = [/\t+/, /[ \t]*\|[ \t]*/, /[ \t]*;[ \t]*/, /[ \t]+(?:[·•∙–—/=→-]|--?>|--)[ \t]+/, /[ \t]*(?:\.{3,}|…+|_{3,})[ \t]*/, /[ \t]*:[ \t]+/, /[ \t]{2,}/, /[ \t]*,[ \t]*/, /[/–-]/];
/** Spalten, die nur bei Personen stehen: dann ist auch ein einzelnes Wort darunter ein Name. */
const S_PERSOENLICH = /^(?:alter|klasse|class|age|gruppe|kurs|station|zimmer|bett|beruf|funktion|rolle|unterschrift|abteilung|(?:kranken)?kasse|telefon.*|phone|tel\.?|handy.*|mobil.*|geb.*|wohnort|anschrift|adresse|e-?mail(?:-?adresse)?|note|allergien?|anwesend|mannschaft|schule)$/i;
const S_ROLLE = `(?:Kind(?:er)?|Schüler${IN}|Teilnehmende[rn]?|Teilnehmer${IN}|Mitglied(?:er)?|Spieler${IN}|(?:Übungs)?Leiter${IN}|Trainer${IN}|Betreuer${IN}|Lehrer${IN}|Erzieher${IN}|Fahrer${IN}|Bewohner${IN}|Bewerber${IN}|Mitarbeiter${IN}|Patient(?:in|en|innen)?|Gast|Gäste|Anwesende[rn]?|Helfer${IN}|Ansprechpartner${IN}|Ansprechperson(?:en)?|Bezugsperson(?:en)?|Eltern(?:teil)?|Mutter|Vater|Person(?:en)?)`;
const S_NAME = new RegExp(`^(?:namen?(?:[ ](?:des|der|vom)[ ]\\p{L}+)?|(?:nach|familien|vor|ruf|zu)name|(?:vor-?[ ]?(?:und|u\\.|\\/|&)[ ]?(?:nach|zu)name)|(?:nach|familien)?name[ ]?(?:,|\\/|und)[ ]?vorname|vorname[ ]?(?:,|\\/|und)[ ]?(?:nach|familien)?name|(?:first|last|full|family|given)[ ]?name|surname|${S_ROLLE})$`, "iu");
const S_DING = /^(?:beschreibung|bezeichnung|wirkstoff|dosis|dosierung|hersteller|modell|version|datei|zinssatz|öffnungszeiten|fahrzeug|material|inhalt|stückzahl|laufzeit|tarif)$/i;
/** Eine Überschrift ohne Spalten: „Klassenliste 3a“, „Anwesenheitsliste“, „Teilnehmer:“ – die Zeilen darunter nennen Personen. */
const S_TITEL = new RegExp(`^[ \\t]*(?:\\p{L}*(?:klassen|schüler|teilnehmer|anwesenheits|mitglieder|gäste|namens|telefon|geburtstags|anmelde|besetzungs|spieler|helfer|kinder)-?liste(?![\\p{L}]).{0,40}|(?:unsere |alle |die )?${S_ROLLE}[ \\t]*:)[ \\t]*$`, "iu");
/** Fließtext statt Liste: ein Satzende oder mehrere klein geschriebene Wörter. */
const S_SATZ = /[.!?]["“]?[ \t]*$|(?:(?<![\p{L}\d])\p{Ll}{2,}(?!\p{L})[^\p{L}]+){3}/u;
// ── 2.28.148 (Funde aus PseudoDoc, Calculate, BookLedgerPro): Tabellen Zeile für Zeile. Leerzeilen unter der Überschrift und zwischen den Zeilen gehören zur Tabelle (so kommt Text aus PDF),
//    jede neue Überschrift beginnt eine neue Tabelle, auch mit anderem Trennzeichen und mit dem Namen in einer hinteren Spalte. Ergänzt die älteren Leser. Schalter `__tabelleZeilenAlt`. ──
const TL_TRENNER = [/\t+/, /\|/, /;/, /[ \t]+[·•∙–—/-][ \t]+/, /[ \t]+:[ \t]+/, /(?<!\d),|,(?!\d{2}(?!\d))/, /[ \t]{2,}/, /:[ \t]+/]; // das Komma in „12,00“ trennt nicht
const TL_NAME = /^(?:(?:vor|nach|familien|ruf|zu)?namen?|(?:nach|familien)?name[ ]?(?:,|\/|und)[ ]?vorname|vorname[ ]?(?:,|\/|und)[ ]?(?:nach|familien)?name|vor-?[ ]?(?:und|u\.|\/|&)[ ]?(?:nach|zu)name)$/i, TL_MENSCH = /^(?:vor|nach|familien|ruf|zu)name/i;
/** Spalten neben „Vorname“/„Nachname“, die sonst auch Waren beschreiben. Nur diese Wörter: „Vorname | Jorin“ ist ein Formular, keine Überschrift. */
const TL_SACHE = /^(?:(?:konfektions|schuh|trikot|hemd|t-shirt-?)?größe|trikot(?:nummer)?|farbe|motiv|schrift(?:art)?|text|verein|essen|menü|getränk|bus|sitz(?:platz)?|tisch|platz|(?:start|rücken)nummer|disziplin|bemerkung(?:en)?|hinweis|anmerkung|sprache|hobby|fach|team|punkte|zeit|ergebnis)$/i;
const TL_ROLLE = new RegExp(`^${S_ROLLE}$`, "iu"), TL_DA = /name|mieter|patient|kund|schüler|kind|mitglied|teilnehm|bewohner|partner|person|mitarbeiter|versichert|beschäftigt|bewerber|spieler|leiter|gast|gäste|helfer|eltern|mutter|vater/i;
const tlZellen = (z: string, t: RegExp) => { const c = z.trim().replace(/^(?:>[ \t]?)+/, "").replace(/^\|[ \t]*|[ \t]*\|$/g, "").split(t).map((x) => x.replace(/^["'„*_]+|["'“”*_:]+$/g, "").trim()); while (c.length > 1 && !c[c.length - 1]) c.pop(); return c; };
/** Ist die Zeile eine Überschrift mit Namensspalte? Jede Zelle ein Spaltenwort; neben „Vorname“/„Nachname“ auch die aus `TL_SACHE` („Vorname; Größe“). */
function tlKopf(z: string, t: RegExp): Array<string | null> | null {
  if (z.length > 200 || /\d/.test(z.replace(/icd[ -]?(?:9|10|11)/gi, "ICD")) || !TL_DA.test(z)) return null; const c = tlZellen(z, t); if (c.length < 2 || c.length > 12 || c.some((x) => !x || x.length > 40)) return null;
  const mensch = c.some((x) => TL_MENSCH.test(x)); let namen = 0;
  const arten = c.map((x) => { const w = x.replace(/[ ]*\([^()]{0,40}\)$/, ""); const a = SPALTE.find(([re]) => re.test(w))?.[1]; if (TL_NAME.test(w) || TL_ROLLE.test(w) || a === "NAME") { namen++; return "NAME"; } if (a) return a; return T_ZAHL.test(w) || T_TEXT.test(w) || S_PERSOENLICH.test(w) || (mensch && TL_SACHE.test(w)) ? "" : null; });
  return namen && arten.every((a) => a !== null) && (mensch || !c.some((x) => T_WARE.test(x) || S_DING.test(x))) ? arten : null;
}
/** Je Zeile einmal gerechnet: in langen Unterlagen steht dieselbe Überschrift hundertfach. */
const tlKopfDa = new Map<string, { a: Array<string | null>; t: RegExp } | null>();
const tlKopfVon = (z: string): { a: Array<string | null>; t: RegExp } | null => {
  if (z.length > 200 || !TL_DA.test(z)) return null; let k = tlKopfDa.get(z);
  if (k === undefined) { k = null; for (const t of TL_TRENNER) if (t.test(z)) { const a = tlKopf(z, t); if (a) { k = { a, t }; break; } } if (tlKopfDa.size > 2000) tlKopfDa.clear(); tlKopfDa.set(z, k); }
  return k;
};
export function tabellenLesen(text: string): Array<{ art: string; wert: string }> { return (globalThis as { __tabelleZeilenAlt?: boolean }).__tabelleZeilenAlt || M14_AUS() ? [] : tabellenJeText(text); }
const tabellenJeText = jeText((text: string): Array<{ art: string; wert: string }> => {
  const gesehen = new Set<string>(), out = { push: (x: { art: string; wert: string }) => { const k = `${x.art}|${x.wert}`; if (!gesehen.has(k)) { gesehen.add(k); liste.push(x); } } }, liste: Array<{ art: string; wert: string }> = []; if (M14_AUS() || (globalThis as { __tabelleZeilenAlt?: boolean }).__tabelleZeilenAlt || !TL_DA.test(text)) return liste;
  const zeilen = text.split("\n"), wort = /^\p{Lu}[\p{L}\p{M}.'’-]*$/u, kopfVon = tlKopfVon;
  for (let i = 0; i + 1 < zeilen.length; i++) {
    const k = kopfVon(zeilen[i]); if (!k) continue; const roh = tlZellen(zeilen[i], k.t), sicher = roh.some((x) => TL_MENSCH.test(x) || S_PERSOENLICH.test(x)) || k.a.some((a) => a && a !== "NAME"), allein: string[] = []; let paar = 0, j = i + 1;
    for (let leer = 0, fremd = 0; j < zeilen.length; j++) {
      const z = zeilen[j]; if (!z.trim()) { if (++leer > 2) break; continue; } if (/^[\s|:+=–—-]+$/.test(z)) continue; if (z.length > 600 || kopfVon(z)) break;
      const c = tlZellen(z, k.t); if (c.length !== k.a.length && !(c.length > 1 && c.length === k.a.length - 1)) { if (++fremd > 1 || leer || S_SATZ.test(z)) break; continue; } leer = 0; fremd = 0;
      c.forEach((x, n) => { const a = k.a[n]; if (!a || !x || /⟦/.test(x)) return;
        if (a === "ICD") { for (const v of icdCodes(x)) out.push({ art: a, wert: v }); return; }
        if (a !== "NAME") { if (/\d/.test(x) || ((a === "GEBURTSORT" || a === "ORT" || a === "ADRESSE") && /\p{L}{2}/u.test(x) && !nurBeschriftung(x))) out.push({ art: a, wert: x }); return; }
        const kurz = x.replace(/^\d{1,3}[.)][ ]*/, "").replace(/^(?:Herrn?|Frau)[ ]+/, "").replace(/[ ]*\([^()]{0,40}\)$/, ""), w = kurz.split(/,?[ \t]+/).filter((y) => y && !N_PARTIKEL.test(y));
        if (!w.length || w.length > 6 || w.some((y) => !wort.test(y.replace(/,$/, ""))) || FIRMA_IN_ZEILE.test(kurz) || istFeldwort(kurz)) return;
        if (w.length > 1) { paar++; out.push({ art: "NAME", wert: kurz }); if (/,/.test(kurz)) for (const y of w) if (y.length > 1) out.push({ art: "NAME", wert: y }); } else if (kurz.length > 1) allein.push(kurz); });
    }
    if (sicher || paar >= allein.length) for (const x of allein) out.push({ art: "NAME", wert: x });
    i = j - 1;
  }
  return liste;
});
// ── 2.28.148: „Namen für den Druck:⏎- Mirela Prahoff“. Unter einer Überschrift, die Namen ankündigt, ist jede Zeile aus zwei oder drei großen Wörtern ein Name; unter jeder anderen Zeile mit
//    Doppelpunkt nur, wenn alle Zeilen so aussehen und mindestens eine einen bekannten Vornamen trägt. Dazu „Lieferung an Zoraya Prahoff, Deichstraße 2“. Gleicher Schalter. ──
const NL_KOPF = /^[ \t]*(?:[^\n:]{0,40}(?<!\p{L})(?:vor|nach)?namen?(?!\p{L})[^\n:]{0,40}:|namen|(?:(?:unser|unsere|das|die|der|im|neue[rs]?)[ ])?(?:team|mannschaft|besetzung|vorstand|gruppe|crew|belegschaft|kollegium|gäste|besatzung|kolleg(?:en|innen)[^\n:]{0,20}|mitarbeiter\p{L}*|teilnehm\p{L}*|spieler\p{L}*|kinder|helfer\p{L}*)(?:[ ]\d{4})?[ ]?:)[ \t]*$/iu;
const NL_EIGENSCHAFT = /^(?:blau|rot|grün|gelb|weiß|schwarz|grau|braun|bunt|neu|alt|klein|groß|frisch|warm|kalt|lang|kurz|gut|schön|leer|voll|hell|dunkl|sauber|trocken|rund|breit|dünn|dick|leicht|schwer|zwei|drei|erst|letzt|nächst)(?:e|er|es|en)$/i;
export function namenListen(text: string): string[] {
  const aus = new Set<string>(); if (M14_AUS() || (globalThis as { __tabelleZeilenAlt?: boolean }).__tabelleZeilenAlt) return [];
  const zeilen = text.replace(/^[ \t]*(?:>[ \t]?)+/gm, "").split("\n"), wort = /^\p{Lu}[\p{L}\p{M}.'’-]*,?$/u, kein = (x: string) => { const y = x.replace(/[.,]$/, ""); return sachwort(y) || FELD_KEIN_NAME.test(y) || HAUPTWORT_ENDE.test(y) || KZ_NICHT.has(y); };
  for (let i = 0; i + 1 < zeilen.length; i++) {
    const h = zeilen[i]; if (h.length > 80 || !h.trim()) continue; const stark = NL_KOPF.test(h) || S_TITEL.test(h); if (!stark && !/\p{L}[^:]*:[ \t]*$/u.test(h)) continue;
    const da: string[][] = [], PUNKT = /^[ \t]*(?:[-–—*•·▪☐☑✓]|\d{1,3}[.)])/u; let fremd = 0, vorname = false, punkte = false;
    for (let j = i + 1, leer = 0; j < zeilen.length && da.length < 2000; j++) {
      const z = zeilen[j]; if (!z.trim()) { if (++leer > 1) break; continue; } const punkt = PUNKT.test(z); if (da.length && !punkt && (leer || punkte)) break; leer = 0; punkte ||= punkt; // eine Liste mit Zeichen endet mit der ersten Zeile ohne
      const rein = z.trim().replace(/^(?:(?:[-–—*•·▪☐☑✓]|\d{1,3}[.)])[ \t]*)+/u, "").replace(/^(?:Herrn?|Frau)[ ]+/, "").replace(/[ \t]*\([^()]{0,40}\)$/u, "").replace(/[,;][ \t]*$/, ""), w = rein.split(/[ \t]+/), gross = w.filter((x) => !N_PARTIKEL.test(x));
      if (/[⟦\d:]/.test(rein) || gross.length < 2 || gross.length > 4 || gross.some((x) => !wort.test(x) || kein(x)) || FIRMA_IN_ZEILE.test(rein) || istFeldwort(rein)) { if (!stark || ++fremd > 1) { if (!stark) fremd++; break; } continue; }
      if (gross.some((x) => VORNAMEN.has(x.replace(/[.,]$/, "").toLocaleLowerCase("de")))) vorname = true; da.push([rein, ...gross.map((x) => x.replace(/,$/, ""))]);
    }
    if (!da.length || (!stark && (fremd || da.length < 2 || !vorname))) continue;
    for (const [ganz, ...teile] of da) { if (NL_EIGENSCHAFT.test(teile[0])) continue; /* „Mannschaft:⏎Blaue Trikots“ */ if (!vorname && teile.every((x) => alltagsFest(x) || alsHauptwort(text, x))) continue; aus.add(ganz); if (/,/.test(ganz)) for (const x of teile) if (x.length > 1) aus.add(x); }
  }
  for (const m of text.matchAll(/(?<!\p{L})(?:an|für|von|bei|Empfänger:?|c\/o|z\.[ ]?Hd\.|zu Händen)[ ]+(?:Herrn?[ ]|Frau[ ])?(\p{Lu}[\p{L}'’-]+(?:[ ](?:von|van|de|der|den|zu|ten|ter))*(?:[ ]\p{Lu}[\p{L}'’-]+){1,2}),[ ]*(?=(?:\p{Lu}|\d)[^\n,;:]{2,40}[ ]\d{1,4}[ ]?[a-z]?(?![\p{L}\d]))/gu)) if (!FIRMA_IN_ZEILE.test(m[1]) && !m[1].split(" ").some((x) => !N_PARTIKEL.test(x) && kein(x))) aus.add(m[1]);
  return [...aus];
}
/** 2.28.148: Spaltenwörter einer Überschrift („Name | Klasse“, „Name | Kunden-Nr.“) sind keine Namen. Nur Wörter der Spaltenlisten, nur wenn darunter eine Zeile mit gleich
 *  vielen Zellen steht, und nie, wenn das Wort irgendwo hinter einer Anrede steht („Herr Zimmer“). Galt „Kunden-Nr.“ als Name, blieb die Nummer darunter lesbar. */
export function spaltenWoerter(text: string): Set<string> {
  const aus = new Set<string>(); if (M14_AUS() || (globalThis as { __spalteNrAlt?: boolean }).__spalteNrAlt) return aus;
  const zeilen = text.split("\n").filter((z) => z.trim() && !/^[\s|:+=–—-]+$/.test(z)), T = [/\t+/, /\|/, /;/, /[ \t]+[·•∙–—/-][ \t]+/, /[ \t]+:[ \t]+/, /,/, /[ \t]{2,}/];
  const zellen = (z: string, t: RegExp) => z.trim().replace(/^\|[ \t]*|[ \t]*\|$/g, "").split(t).map((x) => x.trim());
  for (let i = 0; i + 1 < zeilen.length; i++) {
    if (zeilen[i].length > 200 || !/name|kind|person|mitglied|schüler|teilnehm|patient|mieter|kund/i.test(zeilen[i])) continue;
    for (const t of T) {
      const kopf = zellen(zeilen[i], t); if (kopf.length < 2 || kopf.length > 12 || !kopf.some((x) => S_NAME.test(x)) || zellen(zeilen[i + 1], t).length !== kopf.length) continue;
      for (const x of kopf) if (!S_NAME.test(x) && (S_PERSOENLICH.test(x) || SPALTE.some(([re, art]) => art !== "NAME" && re.test(x))) && !new RegExp(`(?<!\\p{L})(?:Herrn?|Frau|Familie|Eheleute)\\s+(?:\\p{Lu}[\\p{L}.-]*\\s+){0,2}${esc(x)}(?!\\p{L})`, "u").test(text)) { aus.add(x.toLowerCase()); aus.add(x.toLowerCase().replace(/\.$/, "")); }
      break;
    }
  }
  // auch jede Überschrift, die der Tabellenleser erkennt („Mieter⇥Kundennummer“)
  if (TL_DA.test(text)) for (const z of new Set(text.split("\n"))) { const k = tlKopfVon(z); if (k) for (const x of tlZellen(z, k.t)) { const w = x.toLowerCase(); if (!aus.has(w) && !new RegExp(`(?<!\\p{L})(?:Herrn?|Frau|Familie|Eheleute)\\s+(?:\\p{Lu}[\\p{L}.-]*\\s+){0,2}${esc(x)}(?!\\p{L})`, "u").test(text)) { aus.add(w); aus.add(w.replace(/\.$/, "")); } } }
  return aus;
}
export function listeMitTrenner(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __strichListeAlt?: boolean }).__strichListeAlt) return [];
  // Zitierte Mail („> Name – Klasse“): das Zitatzeichen gehört nicht zur Zelle
  const aus = new Set<string>(), zeilen = text.replace(/^[ \t]*(?:>[ \t]?)+/gm, "").split("\n"), wort = /^\p{Lu}[\p{L}\p{M}.'’-]*$/u, ZUSATZ = /[ \t]+(?:jun|sen|jr|sr)\.?$/i;
  const zellen = (z: string, t: RegExp) => { const c = z.trim().replace(/^\|[ \t]*|[ \t]*\|$/g, "").split(t).map((x) => x.replace(/^["'„*_]+|["'“”*_]+$/g, "").trim()); while (c.length > 1 && !c[c.length - 1]) c.pop(); return c; };
  const istName = (k: string) => S_NAME.test(k) || T_PERSON.test(k) || SPALTE.find(([re]) => re.test(k))?.[1] === "NAME";
  const kein = (x: string) => { const y = x.replace(/[.,]$/, ""); return sachwort(y) || FELD_KEIN_NAME.test(y) || HAUPTWORT_ENDE.test(y) || KZ_NICHT.has(y); };
  const gewoehnlich = (x: string) => alltagsFest(x) || alsHauptwort(text, x);
  /** Beginnt hier eine neue Liste mit eigener Überschrift, auch mit anderem Trennzeichen? */
  const neuerKopf = (z: string) => z.length <= 200 && !/\d/.test(z) && S_TRENNER.slice(0, 8).some((t) => { const c = zellen(z, t); return c.length > 1 && c.length < 13 && istName(c[0].replace(/[ ]?:$/, "")) && !c.slice(1).some((x) => wort.test(x.split(/[ \t]+/)[0]) && x.split(/[ \t]+/).length > 1 && !istName(x)); });
  /** Personen in einer Zelle: „1. Zoraya Quendelin“, „Frau Quendelin (Mutter)“, „Zoraya Quendelin und Tjorven Ahlquist“. `null` = hier steht kein Name. */
  const personen = (wert: string): string[][] | null => {
    const rein = wert.replace(/^(?:(?:[-*•▪☐☑✓]|\d{1,3}[.)])[ \t]*)+/u, "").replace(/[ \t]*\([^()]{0,40}\)$/u, "").trim(); if (!rein || /[⟦\d]/.test(rein)) return null;
    const alle: string[][] = [];
    for (const s of rein.split(/[ \t]+(?:und|u\.|&|\+|and)[ \t]+/u)) {
      const kurz = s.replace(/^(?:Herrn?|Frau|Mrs?\.?|Ms\.?)[ \t]+/u, "").replace(ZUSATZ, "").trim(), gross = kurz.split(/,?[ \t]+/).filter((x) => x && !N_PARTIKEL.test(x));
      if (!gross.length || gross.length > 6 || gross.some((x) => !wort.test(x)) || FIRMA_IN_ZEILE.test(kurz) || istFeldwort(kurz) || istName(kurz) || gross.some(kein)) return null;
      alle.push([kurz, ...gross]);
    }
    return alle;
  };
  const merken = ([ganz, ...teile]: string[]) => { aus.add(ganz); if (/,/.test(ganz)) for (const x of teile) if (x.length > 1) aus.add(x); };
  for (let i = 0; i + 1 < zeilen.length; i++) {
    if (zeilen[i].length > 200) continue;
    if (S_TITEL.test(zeilen[i])) { // Liste ohne Spaltenüberschrift: Zeilen mit Vor- und Nachname, dahinter höchstens kurze Angaben
      for (let j = i + 1, leer = 0, fremd = 0; j < zeilen.length && fremd < 2; j++) {
        const z = zeilen[j]; if (!z.trim()) { if (++leer > 2) break; continue; } if (z.length > 200 || S_SATZ.test(z.replace(/^[ \t]*\d{1,3}[.)]/, "").replace(ZUSATZ, ""))) break; leer = 0;
        const l = personen(z.trim().split(/\t+|[ \t]*[|;][ \t]*|[ \t]+[·•∙–—/=→-][ \t]+|[ \t]{2,}|:[ \t]+|,[ \t]*(?=[\d\p{Ll}])/u)[0]); if (!l || l.some((x) => x.length < 3 || (gewoehnlich(x[1]) && gewoehnlich(x[2])))) { fremd++; continue; }
        fremd = 0; l.forEach(merken);
      }
    }
    for (const t of S_TRENNER) {
      const eng = t === S_TRENNER[8], kopf = zellen(zeilen[i], t).map((x) => x.replace(/[ ]*\([^()]{0,40}\)$/, "").replace(/[ ]?:$/, "")); if (kopf.length < 2 || kopf.length > 12 || kopf.some((x) => /\d/.test(x) || x.length > 40)) continue;
      const namen = kopf.map(istName), andere = kopf.filter((_, k) => !namen[k]); if (!namen.some(Boolean)) continue;
      if (andere.some((x) => T_WARE.test(x) || S_DING.test(x))) continue; // „Name – Preis“ ist eine Warenliste, „Name | Wirkstoff“ keine von Personen
      const bekannt = !andere.length || andere.some((x) => T_ZAHL.test(x) || T_TEXT.test(x) || S_PERSOENLICH.test(x) || SPALTE.some(([re]) => re.test(x)));
      if (!bekannt && (S_SATZ.test(zeilen[i]) || t === S_TRENNER[5] || andere.some((x) => x.split(/[ \t]+/).length > 4))) continue; if (eng && (!bekannt || !andere.length)) continue;
      const einzeln = andere.some((x) => S_PERSOENLICH.test(x)) || (bekannt && !kopf.some((x) => /^namen?$/i.test(x)));
      const dinge = !einzeln && andere.some((x) => /^(?:zählerstand|verbrauch|kosten|preis|fällig|kategorie|typ|art)$/i.test(x)), offen: string[][] = []; // „Name – Verbrauch: Strom, Wasser“
      let treffer = 0, j = i + 1;
      for (let leer = 0, fremd = 0; j < zeilen.length; j++) {
        const z = zeilen[j]; if (z === zeilen[i] || (treffer && neuerKopf(z))) break; /* eine neue Überschrift: ab dort liest der nächste Durchgang */ if (!treffer && j - i > 500) break; /* 500 Zeilen ohne einen Namen: keine Personenliste */
        if (!z.trim()) { if (++leer > 2) break; continue; } if (/^[\s|:+=–—-]+$/.test(z)) continue; if (z.length > 400) break; leer = 0;
        let w = zellen(z, t); if (eng && w.length > kopf.length) w = [z.trim().split(t).slice(0, w.length - kopf.length + 1).join("-"), ...w.slice(w.length - kopf.length + 1)]; // „Zoraya Quendelin-Ahlquist-3a“
        if (w.length > kopf.length + 1 || (w.length < 2 && (!namen[0] || S_SATZ.test(z.replace(/^[ \t]*\d{1,3}[.)]/, "").replace(ZUSATZ, ""))))) { if (++fremd > 1 || S_SATZ.test(z)) break; continue; } // eine Zwischenüberschrift oder eine Zeile ohne Trenner beendet die Liste nicht
        fremd = 0;
        w.forEach((wert, k) => {
          const l = namen[k] ? personen(wert) : null; if (!l) return;
          for (const x of l) {
            if (x.length < 3) { // ein Wort allein
              if (x[0].length < 3 || dinge || (!bekannt && gewoehnlich(x[0])) || (w.length < 2 && !einzeln)) continue;
              if (!einzeln && gewoehnlich(x[0])) { offen.push(x); continue; } // „Sommer“: dann, wenn die Liste sonst Namen nennt
            } else if ((!bekannt || w.length < 2 || dinge) && x.slice(1).every(gewoehnlich)) continue;
            treffer++; merken(x);
          }
        });
      }
      if (treffer >= offen.length) offen.forEach(merken);
      if (treffer) { i = Math.max(i, j - 1); break; } // die gelesenen Zeilen nicht noch einmal als Überschrift ansehen
    }
  }
  return [...aus];
}
// ── 2.28.141 (HS5): zwei Rollen nebeneinander als Überschrift („Vermieterin Mieterin“, „Käufer / Verkäufer“) und darunter die Angaben beider Personen. Die Nummer mit falscher Prüfziffer
//    und der Name ohne bekannten Vornamen blieben lesbar, und die zweite Rolle galt selbst als Name. Die Überschrift ist eine Zeile nur aus Rollen (dazu Feldwörter wie „Steuer-ID“).
//    Schalter `__rollenAlt` = alter Stand. ──
const ROLLEN_ALT = () => M14_AUS() || LECK_TEILE_AUS() || !!(globalThis as { __rollenAlt?: boolean }).__rollenAlt;
const R_ROLLE = "(?:(?:Unter|Haupt|Ver|Mit)?mieter|(?:Ver)?käufer|(?:Ver)?pächter|(?:Mit|Mit-)?eigentümer|Auftrag(?:geber|nehmer)|Arbeit(?:geber|nehmer)|Darlehens(?:geber|nehmer)|Kredit(?:geber|nehmer)|Vollmacht(?:geber|nehmer)|(?:Ver|Ent)leiher|Schenker|Gläubiger|Schuldner|Bewohner|Vertragspartner|(?:Mit)?antragsteller|Halter|Erwerber|Veräußerer|Übergeber|Übernehmer|Ehe(?:mann|frau|gatte|gattin|partner)|Kunde|Kundin|Bürgen?|Bürgin|Zeugen?|Zeugin|Beschenkte[rn]?|Bevollmächtigte[rn]?)(?:[/:*]?\\(?-?in(?:nen)?\\)?)?(?:[ ]?\\(?\\d\\)?)?";
const R_FELD = "(?:Steuer-?(?:ID|Id|Nr\\.?|nummer)|Steueridentifikationsnummer|Identifikations-?(?:nummer|nr\\.?)|IdNr\\.?|Ausweis-?(?:nr\\.?|nummer)|Personalausweis|Name|Vor-[ ]und[ ]Nachname|Angaben|Daten|zum|zur|der|des)";
const R_TRENN = "[ \\t]*:?[ \\t]*(?:[/|,&]|und|–|-)?[ \\t]*", R_KOPF = new RegExp(`^[ \\t]*(?:${R_FELD}${R_TRENN})*(${R_ROLLE})(?:${R_TRENN}(?:${R_FELD}${R_TRENN})*(${R_ROLLE}))+(?:${R_TRENN}${R_FELD})*[ \\t:]*$`, "iu");
const R_NUR_ROLLE = new RegExp(`^${R_ROLLE}$`, "iu"), R_FORM = /^(?:.*?\b(?:GmbH|gGmbH|mbH|AG|KG|OHG|UG|eG|SE|e\.\s?V\.)(?![\p{L}]))[ \t]*/u;
export function rollenSpalten(text: string): { namen: string[]; nummern: string[] } {
  const namen = new Set<string>(), nummern = new Set<string>(); if (ROLLEN_ALT()) return { namen: [], nummern: [] };
  const zeilen = text.split("\n"), wort = /^\p{Lu}[\p{L}'’.-]*,?$/u;
  const kein = (x: string) => { const r = x.replace(/[.,]+$/, ""); return r.length < 2 || sachwort(r) || alltagsFest(r) || HAUPTWORT_ENDE.test(r) || KZ_NICHT.has(r) || FELD_KEIN_NAME.test(r) || Z_SACHE.test(r) || R_NUR_ROLLE.test(r); };
  for (let i = 0; i + 1 < zeilen.length; i++) {
    if (zeilen[i].length > 160) continue;
    let ab = i + 1; const nurRolle = (k: number) => k < zeilen.length && zeilen[k].length < 60 && R_NUR_ROLLE.test(zeilen[k].trim().replace(/[ ]?:$/, "")); // Rollen untereinander („Käufer⏎Verkäufer⏎…“)
    if (!R_KOPF.test(zeilen[i])) { if (!nurRolle(i) || !nurRolle(i + 1)) continue; while (nurRolle(ab)) ab++; }
    for (let j = ab, leer = 0, zeile = 0; j < zeilen.length && zeile < 8; j++) {
      const z = zeilen[j]; if (!z.trim()) { if (++leer > 1) break; continue; } leer = 0; zeile++;
      if (z.length > 300 || R_KOPF.test(z)) break;
      if ((z.match(/(?<![\p{L}⟦-])\p{Ll}{2,}(?!\p{L})/gu) || []).filter((x) => !N_PARTIKEL.test(x) && !/^(?:und|geb)$/.test(x)).length > 1) break; // Fließtext: die Angaben sind zu Ende
      // Nummern: elf Ziffern in der Schreibweise der Steuer-ID zuerst (zwei nebeneinander sind zwei), sonst sieben und mehr am Stück; kein Betrag, kein Kilometerstand
      let rest = z; const nimm = (re: RegExp) => { rest = rest.replace(re, (m) => { nummern.add(m); return " "; }); };
      nimm(/(?<![\p{L}\d.,/⟦-])[1-9]\d(?:[ ./]?\d{3}){3}(?![\p{L}\d]|[.,/-]\d|[ ]?(?:€|EUR|km))/gu); nimm(/(?<![\p{L}\d.,/⟦-])[A-Z]{0,3}\d{7,14}[A-Z]?(?![\p{L}\d]|[.,/-]\d|[ ]?(?:€|EUR|km))/gu);
      if (/\d/.test(rest) || zeile > 4) continue;
      for (const teil of z.trim().split(/\t+|[ ]{2,}|[ ]*[|/][ ]*|[ ]+(?:und|&|–|-)[ ]+/u)) {
        let s = teil.trim().replace(/^(?:Name|Vor- und Nachname)[ ]?:[ ]*/i, ""), firma = false;
        if (R_FORM.test(s)) { const vorn = s.split(/[ \t]+/); firma = true; if (VORNAMEN.has(vorn[0].toLocaleLowerCase("de")) && vorn.length > 3 && !kein(vorn[1])) namen.add(`${vorn[0]} ${vorn[1]}`); s = s.replace(R_FORM, "").trim(); }
        const w = s.split(/[ \t]+/).filter(Boolean).filter((x) => !/^(?:Herrn?|Frau|Dr\.|Prof\.)$/.test(x)), gross = w.filter((x) => !N_PARTIKEL.test(x));
        if (!gross.length || gross.length > 8 || gross.some((x) => !wort.test(x) || kein(x)) || FIRMA_IN_ZEILE.test(s) || (firma && gross.length < 2)) continue;
        if (gross.length < 2) { // ein Nachname allein je Zeile: nur, wenn das Wort hier nirgends wie ein gewöhnliches steht
          const x = gross[0].replace(/,$/, ""); if (x.length > 2 && !alsHauptwort(text, x) && !new RegExp(`(?<!\\p{L})${esc(x.toLocaleLowerCase("de"))}(?!\\p{L})`, "u").test(text)) namen.add(x); continue; }
        if (gross.some((x) => x.endsWith(",")) || (gross.length === 2 && !VORNAMEN.has(gross[0].toLocaleLowerCase("de")))) { for (const x of gross) namen.add(x.replace(/,$/, "")); if (!/,/.test(s)) namen.add(w.join(" ")); continue; }
        if (gross.length === w.length && w.length % 2 === 0 && w.length > 2) for (let k = 0; k < w.length; k += w.length / 2) namen.add(w.slice(k, k + w.length / 2).join(" ")); else namen.add(w.join(" "));
      }
    }
  }
  return { namen: [...namen], nummern: [...nummern] };
}
const MAIL_GANZ = "[\\p{L}\\p{N}._%+-]{1,64}@[\\p{L}\\p{N}.-]{1,255}\\.\\p{L}{2,}";
/** Regel nur außerhalb von Mail-Adressen anwenden – ein lesbarer Firmenname in „mara@stadtwerke-….de“ risse die Adresse sonst auseinander. */
const ohneMail = (regel: (t: string) => string) => (t: string): string => (M14_AUS() ? regel(t) : t.split(new RegExp(`(${MAIL_GANZ})`, "gu")).map((x, i) => (i % 2 ? x : regel(x))).join(""));
const naechsterToken = (map: Record<string, string>, art: string) => `⟦${art}-${Math.max(0, ...Object.keys(map).map((k) => (k.startsWith(`⟦${art}-`) ? Number(k.slice(art.length + 2, -1)) || 0 : 0))) + 1}⟧`;
/** Mail-Adressen und Doppelnamen als Ganzes – vor allen Regeln, die nur ein Wort daraus nehmen („⟦NAME-1⟧@…“, „⟦NAME-1⟧-Probewald“). */
// ── 2.28.138 (Funde Private Brain Pro und Datei-Organizer): zwei Personen nebeneinander, typisch zwei Unterschriften in einer Zeile („Herr Bernd Ahlrichs        Frau Okka Tiedemann“).
//    Die Namensmuster nahmen „Frau“ bzw. den zweiten Vornamen zum ersten Namen, der Rest der zweiten Person blieb lesbar. Solche Zeilen werden darum zuerst in ihre Teile zerlegt – an
//    Tabulator, mehreren Leerzeichen, Schrägstrich, „und“, einer neuen Anrede oder einem neuen Feldwort – und jeder Name für sich verdeckt. Schalter `__zweiNamenAlt` = alter Stand. ──
const Z_WORT = `(?:${V_KETTE}|${G_KETTE})`, Z_ZUSATZ = `(?:(?:${G_ZUSATZ})[ ]+)?`;
const Z_ROLLE = "Vermieter|Mieter|Verkäufer|Käufer|Auftraggeber|Auftragnehmer|Arbeitgeber|Arbeitnehmer|Pächter|Verpächter|Eigentümer|Bewohner|Kunde|Kundin|Zeuge|Zeugin|Bürge|Bürgin|Vater|Mutter|Ehemann|Ehefrau|Gläubiger|Schuldner|Darlehensgeber|Darlehensnehmer|Vollmachtgeber|Bevollmächtigter|Bevollmächtigte|Unterschrift|Name";
const Z_TRENNER = new RegExp(`(?:(?<![ ])[ ]*\\t[ \\t]*|(?<![ ])[ ]{2,}|(?<![ ])[ ]*\\|[ ]*|[ ]+[/·•–-][ ]+|[ ]+(?:und|u\\.|&)[ ]+(?=\\p{Lu})|[ ]+(?=(?:Herrn?|Frau|Fräulein|gez\\.|(?:${Z_ROLLE})(?:in)?:)[ ])|(?<!(?:Herrn?|Frau|[.:/]))[ ]+(?=(?:Dr|Prof)\\.))`, "gu");
const Z_TEIL = new RegExp(`^(?<feld>(?:${Z_ROLLE})(?:in)?(?<punkt>:)?[ ]*)?(?<gez>gez\\.[ ]*)?(?<anrede>(?:Herrn?|Frau|Fräulein|Eheleute|Ehepaar)[ ]+)?(?<titel>(?:(?:Dr|Prof|Dipl|med|Ing|jur|phil|rer|nat)\\.(?:-Ing\\.)?[ ]*)*)(?<name>${Z_WORT},[ ]${Z_WORT}(?=[ ]*$)|(?:\\p{Lu}\\.[ ]?){1,2}${Z_WORT}|${Z_WORT}(?:[ ]${Z_ZUSATZ}${Z_WORT}){0,3})(?=[ ]*(?:$|[,.;:()]|(?<=[ ])\\p{Ll}(?!GmbH)))`, "u");
const Z_NUR_ZUSATZ = new RegExp(`^(?:${G_ZUSATZ})$`, "u");
const Z_SACHE = /(?:dienst|park|ruf|büro|bezirk|sache|haus|heim|kanzlei|auftrag|leiter|leiterin|zeiten|zentrum|markt|handel|bau|service|team|hilfe|stelle|stift|verband|treff|club|gruppe|studio|center|shop|kita|garten|kinder|eltern|taufe|trauung|unterhalt|ablage|vertrag|platz|zeit|tag|jahr|raum|kosten|geld|karte|blatt|nummer|betrag|summe|buch|recht|arbeit|technik|elektro|sanitär|gas|öl|hain|dorf|stadt|burg|berg|tal|furt|kirchen|hafen)$/i;
/** Vorspann vor dem Namen: „Kiel, 03.01.2027 “, „Für den Verein: “, „Unterschrieben haben “. */
const Z_VOR = /^.{0,80}(?:[:\d]|(?<!\p{L})\p{Ll}{2,})[ ]+(?=\p{Lu})/u;
export function namenNebeneinander(text: string): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __zweiNamenAlt?: boolean }).__zweiNamenAlt) return [];
  const out = new Set<string>(), vorname = (w: string) => { const t = w.split("-"); return t.some((x) => VORNAMEN.has(x.toLocaleLowerCase("de"))) && !t.some(keinNachname); };
  const kein = (w: string) => w.split("-").some((x) => { const n = /^\p{Lu}{2,}$/u.test(x) ? x[0] + x.slice(1).toLocaleLowerCase("de") : x; return keinNachname(n) || istFormwort(n) || GEBIET_WORT.test(n) || n === "Bad" || G_ABK.has(x) || G_WORTE.has(x) || GEWERBE_WORT.test(n); });
  const zeilen = text.split("\n");
  // unter dem Gruß oder an einer Unterschriftslinie sind auch zwei seltene Vornamen Namen („Okka Tiedemann        Jorin Mooskamp“)
  const unterschrift = (i: number) => { let n = 0; for (let k = i - 1; k >= 0 && n < 2; k--) if (zeilen[k].trim()) { n++; if (/(?:grüßen?|gruß|hochachtungsvoll)[ ]*[,.]?$/iu.test(zeilen[k].trim()) || /_{5,}|\.{8,}/.test(zeilen[k])) return true; }
    const danach = zeilen.slice(i + 1, i + 3).find((z) => z.trim()) || ""; return /_{5,}/.test(danach) || new RegExp(`^[ \\t]*\\(?(?:${Z_ROLLE})(?:in)?\\)?(?:[ \\t/]+\\(?(?:${Z_ROLLE})(?:in)?\\)?)*[ \\t]*$`, "u").test(danach); };
  // Ein Name ohne bekannten Vornamen zählt nur neben einem sicheren und nur, wenn keines der Wörter hier als gewöhnliches Wort vorkommt („Pflegedienst Beispielhilfe        Mara Testfeld“)
  const ohneAdel = text.replace(/(?<!\p{L})(?:von|van) (?:der|den|dem)(?!\p{L})/giu, "von"); // „van der Tiedemann“ ist kein Artikel
  const fraglichDa = new Map<string, boolean>(), fraglich = (w: string) => { let ja = fraglichDa.get(w); if (ja === undefined) fraglichDa.set(w, ja = fraglichRoh(w)); return ja; }, fraglichRoh = (w: string) => w.length < 3 || Z_SACHE.test(w) || alsHauptwort(ohneAdel, w) || (text.includes(w.toLocaleLowerCase("de")) && new RegExp(`(?<!\\p{L})${esc(w.toLocaleLowerCase("de"))}(?!\\p{L})`, "u").test(text));
  const paar = (a: string, b: string) => vorname(a) || (!vorname(b) && !fraglich(a) && !fraglich(b)); // nicht „Taufe Johann“
  for (const [i, zeile] of zeilen.entries()) {
    if (zeile.length > 4000 || !/\p{Lu}\p{L}*[.]?.*[ \t]\p{Lu}\p{L}/u.test(zeile)) continue;
    const funde: Array<{ name: string; art: "sicher" | "hinten" | "offen" | "gross" | "komma" }> = [], einzeln: string[] = [];
    for (const teil of zeile.trim().split(Z_TRENNER)) {
      const roh = teil.trim(), ohneVor = roh.replace(Z_VOR, ""), mehrere = (x?: Record<string, string>) => !!x && /[ .]/.test(x.name);
      let g = roh.match(Z_TEIL)?.groups; const vorn = !mehrere(g); if (vorn) g = ohneVor.match(Z_TEIL)?.groups;
      if (g && !mehrere(g) && !g.anrede && vorname(g.name) && !fraglich(g.name)) { einzeln.push(g.name); continue; } // „Tim und Paul        Mara Testfeld“
      if (!g || !mehrere(g) || (vorn && /(?<!\d)\d{5}[ ]+$/.test(roh.slice(0, roh.length - ohneVor.length)))) continue; // „24103 Kiel Mitte“ ist ein Ort
      const nimm = (name: string, feld: boolean) => {
        const w = name.split(/,?[ ]/), kurz = /^\p{Lu}\./u.test(name), gross = kurz ? [w[w.length - 1].replace(/^(?:\p{Lu}\.)+/u, "")] : w.filter((x) => /^\p{Lu}/u.test(x) && !Z_NUR_ZUSATZ.test(x));
        if (!g?.anrede && !g?.titel && gross.some(kein)) return;
        const n = gross.findIndex(vorname), letzter = gross[gross.length - 1];
        if (name.includes(",")) { if (!gross.some(fraglich)) funde.push({ name, art: vorname(letzter) ? "sicher" : "komma" }); return; } // „Testfeld, Mara“
        if (n > 0 && n < gross.length - 1 && !feld) { funde.push({ name: w.slice(w.indexOf(gross[n])).join(" "), art: "sicher" }); return; } // „Abteilungsleiter Mara Testfeld“
        if (feld || (n === 0 && !kurz)) funde.push({ name, art: "sicher" });
        else if (n > 0) funde.push({ name, art: "hinten" }); // „Testfeld Mara“ – oder „Unterhalt Mara“
        else if (!gross.some(fraglich) && !(vorn && !/(?::|\d{4})[ ]+$/.test(roh.slice(0, roh.length - ohneVor.length)))) funde.push({ name, art: gross.some((x) => /^\p{Lu}{2,}$/u.test(x)) ? "gross" : "offen" });
      };
      const mit = !!(g.anrede || g.titel || g.gez || g.punkt), w = g.name.split(" ");
      if (w.length === 4 && w.every((x) => /^\p{Lu}\p{L}/u.test(x)) && !w.some(kein) && paar(w[0], w[1]) && paar(w[2], w[3]) && (vorname(w[0]) || vorname(w[2]) || g.anrede || unterschrift(i))) { // vier Namenswörter am Stück sind zwei Personen
        funde.push({ name: `${w[0]} ${w[1]}`, art: "sicher" }, { name: `${w[2]} ${w[3]}`, art: "sicher" }); continue; }
      nimm(g.name, mit);
    }
    const hinten = funde.filter((f) => f.art === "hinten").length, fest = funde.some((f) => f.art === "sicher") || hinten > 1 || unterschrift(i);
    const gleich = (art: string) => funde.some((f) => f.art === "sicher" && (art === "komma" ? f.name.includes(",") : !/\p{Ll}{2}/u.test(f.name))); // „BERND AHLRICHS        OKKA TIEDEMANN“, „Ahlrichs, Bernd        Tiedemann, Okka“
    if (funde.length < 2 || !fest) continue;
    for (const f of funde) if (f.art === "hinten" ? hinten > 1 || unterschrift(i) : f.art === "gross" || f.art === "komma" ? gleich(f.art) : true) out.add(f.name);
    for (const n of einzeln) out.add(n);
  }
  return [...out];
}
function ganzesZuerst(text: string, map: Record<string, string>, namen: string[], teile: string[], eigene: Set<string>, bleibt: (w: string) => boolean): { text: string; map: Record<string, string> } {
  if (M14_AUS()) return { text, map };
  const nimm = (wert: string, art: string) => { const da = Object.keys(map).find((k) => k.startsWith(`⟦${art}-`) && map[k].toLocaleLowerCase("de") === wert.toLocaleLowerCase("de")); if (da) return da; const tok = naechsterToken(map, art); map = { ...map, [tok]: wert }; return tok; };
  text = text.replace(new RegExp(MAIL_GANZ, "gu"), (m) => (eigene.has(m.toLowerCase()) ? m : nimm(m, "MAIL")));
  const doppel = new Set(namen.flatMap((n) => [n, n.split(/\s+/).pop()!]).filter((n) => n.includes("-")));
  // Doppelname um einen Namen der Akte: „Testfeld“ → „Testfeld-Probewald“, „Müller-Lüdtke“
  for (const t of new Set(teile)) for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}@._/-])(?:${V_WORT}-)*${esc(t)}(?:-${V_WORT})*(?![\\p{L}\\p{N}@_/-]|\\.[\\p{L}\\p{N}])`, "gu"))) if (m[0].includes("-") && !m[0].split("-").some((x) => x !== t && sachwort(x))) doppel.add(m[0]);
  for (const d of [...doppel].filter((x) => !bleibt(x)).sort((a, b) => b.length - a.length)) text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}@._/-])${esc(d)}(?=s?(?![\\p{L}\\p{N}@_/-]))(?![^⟦⟧]{0,40}⟧)`, "gu"), () => nimm(d, "NAME"));
  return { text, map };
}

/** Pseudonymisiert einen Text (ein Klick „Pseudo“). Daten und Beträge bleiben stehen (Sortieren, Fristen), Firmen mit
 *  großer Rechtsform und Stellen aus der Akte bleiben, alles Persönliche wird ⟦TYP-n⟧. Schon Pseudonymisiertes bleibt
 *  byte-gleich – nur, wenn der Aufrufer es als eigenen Durchlauf angibt (`wahl.eigenerDurchlauf`); sonst wird immer ganz verdeckt.
 *  `map` setzt Platzhalter aus früheren Texten fort. */
/** 2.28.139 (Fund Private Akte): hinter einem verdeckten Vornamen blieb der Nachname stehen – mit „von der …“ („⟦NAME-1⟧ von der Heide“) oder anders geschrieben als an der Stelle, die ihn
 *  verriet („Olha YILDIZ“, dann „⟦NAME-2⟧ Yıldız“). Zurück kommen diese Nachnamen; die Maske läuft dann noch einmal mit ihnen. Schalter `__nachnameAlt` = alter Stand. */
const NACHNAME_REST = /(⟦(?:NAME|PERSON)-\d+⟧)[ \t]+((?:(?:von|van|de|del|di|da|la|le|el|al|bin|ben|ten|ter)[ \t]+(?:(?:der|den|dem|la|las|los)[ \t]+)?)?)(\p{Lu}[\p{L}'’]+(?:-\p{Lu}[\p{L}'’]+)*)(?![\p{L}\p{N}⟧@_-]|\.\p{L})/gu;
const ohneAkzent = (x: string) => falten(x.normalize("NFD").replace(/\p{M}/gu, "").replace(/[ıİ]/g, "i").toLocaleLowerCase("en"));
export function nachnamenRest(text: string, map: Record<string, string>): string[] {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __nachnameAlt?: boolean }).__nachnameAlt) return [];
  const aus = new Set<string>(), voll = Object.values(map).map((w) => w.trim().split(/\s+/)).filter((x) => x.length > 1).map((x) => `${ohneAkzent(x[0])} ${ohneAkzent(x[x.length - 1])}`);
  for (const m of text.matchAll(NACHNAME_REST)) {
    const w = (map[m[1]] || "").trim(), nach = m[3], letzter = w.split(/\s+/).pop()!; if (!w) continue;
    const gleich = !/\s/.test(w) && voll.includes(`${ohneAkzent(w)} ${ohneAkzent(nach)}`);
    if (!gleich && !(m[2] && letzter.split("-").some((x) => VORNAMEN.has(x.toLocaleLowerCase("de"))) && !sachwort(nach) && !istStopp(nach))) continue;
    if (!gleich && /(?:Frau|Herrn?|Fr\.|Hr\.|Familie)[ \t]+$/.test(text.slice(Math.max(0, m.index! - 10), m.index!))) continue; // „Herr ⟦…⟧ von der Telekom“: dort steht schon der Nachname
    aus.add(m[2].replace(/[ \t]+/g, " ") + nach);
  }
  return [...aus];
}
export const maskieren = (p: Pseudonymisierer, text: string, profil: MaskeProfil, map: Record<string, string> = {}, wahl: MaskeWahl = {}): MaskeErgebnis => ohneKlartext(() => {
  const r = maskierenKern(p, text, profil, map, wahl), rest = r.schonPseudonymisiert ? [] : nachnamenRest(r.text, r.map);
  return rest.length ? maskierenKern(p, text, { ...profil, zusatz: [...(profil.zusatz || []), ...rest] }, map, wahl) : r;
});
function maskierenKern(p: Pseudonymisierer, text: string, profil: MaskeProfil, map: Record<string, string>, wahl: MaskeWahl): MaskeErgebnis {
  if (!M15_AUS() && !(wahl.eigenerDurchlauf && istPseudonymisiert(text))) { // überlange gespeicherte Werte vorab genau so ersetzen, danach nicht mehr in Muster geben
    const alle = [...profil.personen, ...(profil.zusatz || []), ...(profil.feste || []).flatMap((f) => f.werte)], lang = alle.filter((w) => w.length > LANGER_WERT);
    if (lang.length) {
      for (const w of lang) if (text.includes(w)) { const tok = Object.keys(map).find((k) => map[k] === w) || naechsterToken(map, "NUMMER"); map = { ...map, [tok]: w }; text = text.split(w).join(tok); }
      const kurz = (l?: string[]) => (l || []).filter((w) => w.length <= LANGER_WERT);
      profil = { ...profil, personen: kurz(profil.personen), zusatz: kurz(profil.zusatz), ...(profil.feste ? { feste: profil.feste.map((f) => ({ ...f, werte: kurz(f.werte) })).filter((f) => f.werte.length) } : {}) };
    }
  }
  const e = (l?: string[]) => (l || []).map(ebnen), fr = wahl.firmenRegel;
  const urtext = text; text = namenTrennen(text, [...profil.personen, ...namenAusMap(map)]);
  const mitSs = (l: string[]) => (LECK_TEILE_AUS() ? l : [...new Set([...l, ...l.filter((x) => x.includes("ß")).map((x) => x.replace(/ß/g, "ss"))])]); // „WEISS“ zu „Weiß“
  const r = geebnetMaskieren(p, text, { ...profil, personen: mitSs(e(profil.personen)), stellen: e(profil.stellen), nieVerdecken: e(profil.nieVerdecken), zusatz: e(profil.zusatz), ...(profil.feste ? { feste: profil.feste.map((f) => ({ ...f, werte: e(f.werte) })) } : {}) }, werteEbnen(map), fr ? { ...wahl, firmen: false } : wahl);
  if (r.schonPseudonymisiert) return { ...r, map };
  const o = wieImOriginal(text, fr ? fr.zurueck(r.text) : r.text, r.map, map, urtext);
  const wie = new Map(Object.entries(r.map).map(([k, v]) => [v, o.map[k]]));
  return { ...r, ...o, funde: r.funde.map((f) => ({ ...f, value: wie.get(f.value) ?? f.value })) };
}
// ── 2.28.139 (Funde Private Akte, Private Brain Pro, Workflow PDF Pro): in Dateinamen beginnt an „_“, „-“ und „.“ für die Muster kein neues Wort, und eine Endung direkt hinter der Nummer
//    verhindert das Erkennen („Brief_Mara_Testfeld_2026.pdf“, „Tel 04321 987654.txt“, „DE02_1203_….pdf“). Gelesen wird der Name darum als Satz – ohne Endung, Trenner als Leerzeichen –,
//    mit derselben Maske; verdeckt wird die Stelle, wie sie dasteht, damit der Rückweg genau stimmt. Schalter `__dateiNamenAlt` = alter Stand. ──
const DATEI_ENDUNG = "pdf|docx?|odt|rtf|txt|xlsx?|ods|csv|pptx?|jpe?g|png|webp|tiff?|heic|eml|msg|html?|zip";
const DATEI_WORT = /^(?:\p{L}*(?:vertrag|rechnung|bescheid|schreiben|antrag|auszug|zeugnis|nachweis|mahnung|kündigung|quittung|beleg|vollmacht|attest|befund|rezept|angebot|police|ausweis|urkunde|formular|abrechnung|pass|schein|karte|liste|plan|akte|unterlagen?|untersuchung|versicherung|steuer|kosten|kauf|reise|urlaub|ticket|zeit|brille|medikament|labor|röntgen|bilder?|fotos?)|brief|kopie|scan|original|entwurf|fassung|seite|anlage|foto|bild|lohn|gehalt|miete|post|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|jan|feb|mrz|apr|jun|jul|aug|sep|okt|nov|dez|neu|alt|final|fertig|unterschrieben|an|von|für|und|mit|der|die|das|vom|zum|zur|nr|tel|telefon|mobil|handy|fax)$/iu;
const DATEI_RE = new RegExp(`(?<![\\p{L}\\p{N}\\p{M}_.@⟦-])(?:(?:[\\p{L}\\p{N}][\\p{L}\\p{N}\\p{M}'’+()/-]{0,40},?[ ]){0,6}[\\p{L}\\p{N}][\\p{L}\\p{N}\\p{M}_.()+'’-]{0,250}\\.(?:${DATEI_ENDUNG})(?![\\p{L}\\p{N}_@]|\\.\\p{L})|[\\p{L}\\p{N}][\\p{L}\\p{N}\\p{M}.()+'’-]{0,80}_[\\p{L}\\p{N}\\p{M}_.()+'’-]{1,250}|[\\p{L}\\p{N}]{2,40}(?:-[\\p{L}\\p{N}]{1,40}){2,8}(?![\\p{L}\\p{N}_@-]))`, "giu");
const DATEI_ARTEN = /^⟦(?:RECHNUNG|BETRAG|DATUM|ORT)-/;
/** Ein Datum im Dateinamen („Konto_2026_12_23.pdf“) ist keine Kontonummer und verdeckt nicht die Nummer dahinter („Konto_2026_12_23_1234567890“): es bleibt beim Lesen weg.
 *  Nicht beim Geburtsdatum und nicht, wenn es mit demselben Trenner an Ziffern hängt („04321_2026_12_23“ kann eine Rufnummer sein). Acht Ziffern am Stück gelten nur vor einer
 *  weiteren Nummer als Datum. */
const DD_J = "(?:19|20)\\d{2}", DD_M = "(?:0?[1-9]|1[0-2])", DD_T = "(?:0?[1-9]|[12]\\d|3[01])";
const DATEI_DATUM = new RegExp(`(?<geb>geb(?:oren|urt\\p{L}*)?[_. -]+(?:am[_. -]+)?)?(?<!\\p{N})(?:(?:${DD_J}(?<a>[_.-])${DD_M}\\k<a>${DD_T}|${DD_T}(?<b>[_.-])${DD_M}\\k<b>${DD_J})(?!\\p{N})|(?<!\\p{N}[_. -])(?:${DD_J}[_.-](?:${DD_M}|${DD_J})|${DD_M}[_.-]${DD_J})(?![_. -]?\\p{N})|${DD_J}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])(?=[_. -]+\\p{N}{5}))`, "giu");
function ohneDatum(stamm: string): string {
  const strich = stamm.includes("_") ? "_" : "-";
  return stamm.replace(DATEI_DATUM, (...a) => {
    const m = String(a[0]), stelle = Number(a[a.length - 3]), trenner = m.match(/[_.-]/)?.[0], danach = stamm.slice(stelle + m.length);
    if ((a[a.length - 1] as { geb?: string }).geb || (trenner && stelle > 1 && stamm[stelle - 1] === trenner && /\p{N}/u.test(stamm[stelle - 2]))) return m;
    return /^[_. -]*\p{L}/u.test(danach) ? `${strich}und${strich}` : strich;
  });
}
function dateiSatz(roh: string): string | null {
  const ende = new RegExp(`\\.(?:${DATEI_ENDUNG})$`, "i"), datei = ende.test(roh), voll = roh.replace(ende, ""), stamm = ohneDatum(voll);
  if (!datei && /^(?:MAX|MIN)_|_(?:MAX|MIN)$|^[A-Z]+(?:_[A-Z0-9]+)*_(?:MAX|MIN)_/.test(voll)) return null; // „MAX_BILDER“
  const teile = (stamm.includes("_") ? stamm.replace(/[_.()+]+/g, " ") : datei ? stamm.replace(/(?<=\d{4})-(?=\d{2}-\d{2}(?!\d))|(?<=\d{4}-\d{2})-(?=\d{2}(?!\d))/g, "\u0000").replace(/[_.()+-]+/g, " ").replace(/\u0000/g, "-") : stamm.replace(/-+/g, " ")).split(/[ ]+/).filter(Boolean);
  if (!datei && !stamm.includes("_") && !teile.some((x) => DATEI_WORT.test(x) && x.length > 3)) return null; // „Rhein-Main-Verkehrsverbund“, „Karl-Marx-Straße“ sind keine Dateinamen
  return teile.flatMap((w) => w.replace(/(?<=\p{Ll}{2})(?=\p{Lu}\p{Ll}{2})/gu, " ").split(" ")).map((w) => {
    if (/^(?:fr|hr|fam)$/i.test(w)) return ({ f: "Frau", h: "Herr" } as Record<string, string>)[w.length === 2 ? w[0].toLowerCase() : ""] || "Familie";
    if (/^(?:dr|prof)$/i.test(w)) return `${w[0].toUpperCase()}${w.slice(1).toLowerCase()}.`;
    if (/^\p{Lu}{4,}$/u.test(w) || (/^\p{Lu}{3}$/u.test(w) && VORNAMEN.has(w.toLocaleLowerCase("de")))) return w[0] + w.slice(1).toLocaleLowerCase("de");
    return /^\p{Ll}/u.test(w) && !/^(?:an|von|vom|für|und|mit|der|die|das|den|dem|de|van|zu|zum|zur)$/.test(w) ? w[0].toLocaleUpperCase("de") + w.slice(1) : w;
  }).join(" ");
}
/** Namen und Nummern in Dateinamen, wie sie dastehen; `namen` = die Personen darin in gewöhnlicher Schreibweise (gelten auch im übrigen Text). */
function dateiNamenVerdecken(p: Pseudonymisierer, text: string, map: Record<string, string>, profil: MaskeProfil, wahl: MaskeWahl, bleibt: (w: string) => boolean): { text: string; map: Record<string, string>; namen: string[] } {
  if (M14_AUS() || LECK_TEILE_AUS() || (globalThis as { __dateiNamenAlt?: boolean }).__dateiNamenAlt) return { text, map, namen: [] };
  const saetze = new Map<string, string>(); for (const m of text.matchAll(DATEI_RE)) if (!saetze.has(m[0])) { const s = dateiSatz(m[0]); if (s) saetze.set(m[0], s); }
  if (!saetze.size) return { text, map, namen: [] };
  // Alle Dateinamen in einem Durchgang; die Zwischenzeile hält sie auseinander
  const funde = new Map<string, string>(), r = geebnetMaskieren(p, [...saetze.values()].join("\n\n-----\n\n"), { personen: [], stellen: profil.stellen, nieVerdecken: profil.nieVerdecken }, {}, { ...wahl, firmenRegel: undefined, ohneDateinamen: true });
  for (const [k, v] of Object.entries(r.map)) if (!DATEI_ARTEN.test(k) && !(k.startsWith("⟦NUMMER-") && /\p{L}{4}/u.test(v))) funde.set(k.startsWith("⟦ADRESSE-") ? v.replace(/^\p{L}+(?=[ ])/u, (x) => (DATEI_WORT.test(x) ? "" : x)).trim() : v, k.slice(1, k.lastIndexOf("-")).replace(/^PERSON$/, "NAME"));
  const stark = new Set(funde.keys()); // nur diese gelten auch im übrigen Text; das bloße Wortpaar mit Vorname („Impfpass Ella“) nur im Dateinamen
  const kein = (x: string) => x.length < 3 || !/^\p{Lu}\p{Ll}/u.test(x) || DATEI_WORT.test(x) || sachwort(x) || istFormwort(x) || istFeldwort(x) || HAUPTWORT_ENDE.test(x) || GEBIET_WORT.test(x);
  for (const s of saetze.values()) { const w = s.replace(/,/g, "").split(" "); for (let i = 0; i + 1 < w.length; i++) if (!kein(w[i]) && !kein(w[i + 1]) && [w[i], w[i + 1]].some((x) => x.split("-").some((y) => VORNAMEN.has(y.toLocaleLowerCase("de"))))) funde.set(`${w[i]} ${w[i + 1]}`, "NAME"); } // auch Nachname zuerst
  const liste = [...funde].filter(([v]) => v.length >= 3 && !bleibt(v)).sort((a, b) => b[0].length - a[0].length); if (!liste.length && ![...saetze.keys()].some((x) => /geb/i.test(x))) return { text, map, namen: [] };
  const namen = new Set<string>();
  text = text.replace(DATEI_RE, (roh) => {
    const satz = saetze.get(roh); if (!satz) return roh;
    const platz = (art: string, x: string) => { const da = Object.keys(map).find((k) => k.startsWith(`⟦${art}-`) && map[k] === x); if (da) return da; const tok = naechsterToken(map, art); map = { ...map, [tok]: x }; return tok; };
    let aus = roh.replace(DATEI_DATUM, (...a) => { const m = String(a[0]), geb = (a[a.length - 1] as { geb?: string }).geb; return geb ? geb + platz("GEBURTSDATUM", m.slice(geb.length)) : m; });
    for (const [v, art] of liste) { if (!satz.includes(v) && !satz.replace(/,/g, "").includes(v)) continue;
      aus = aus.replace(new RegExp(`(?<![\\p{L}\\p{N}⟦])(?<!⟦[A-Z]{1,14}-)${v.split(/[\s,]+/).map(esc).join("[\\s_.,()+-]*")}(?![\\p{L}\\p{N}⟧])`, "iu"), (x) => { if (art === "NAME" && x.includes("-") && !/\p{Ll}/u.test(x) && !v.split(/[\s,-]+/).some((y) => VORNAMEN.has(y.toLocaleLowerCase("de")))) return x; // „BRIEF_PRIVATE-KRANKENKASSE“ ist kein Doppelname
        if (art === "NAME" && stark.has(v)) namen.add(v); return platz(art, x); }); }
    return aus.replace(/(?<=⟦(?:KONTO|NUMMER|TELEFON|IBAN|AKTENZEICHEN)-\d+⟧[_. -])(?!(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?!\d))\d{5,}(?![\d⟧])/g, (x) => platz("NUMMER", x)); }); // Rest einer Nummer, die mit einem Datum zu beginnen schien
  return { text, map, namen: [...namen] };
}
function geebnetMaskieren(p: Pseudonymisierer, text: string, profil: MaskeProfil, map: Record<string, string>, wahl: MaskeWahl): MaskeErgebnis {
  if ((wahl.eigenerDurchlauf || FREMD_AUS()) && istPseudonymisiert(text)) return { text, map, funde: [], leck: null, unsicher: [], moeglich: [], schonPseudonymisiert: true, eigene: 0, fremd: 0 };
  const rein = fremdeEntschaerfen(text, map, wahl.firmen); text = wahl.firmenRegel ? ohneMail(wahl.firmenRegel.schuetzen)(rein.text) : rein.text;
  const stellen = stellenOhnePersonen(text, profil.stellen);
  const nie = new Set([...(profil.nieVerdecken || []).filter((x) => !profil.stellen.includes(x) || stellen.includes(x)), ...stellen].map((w) => w.trim().toLowerCase()).filter(Boolean));
  // Teil einer „darf bleiben“-Wendung („Frau Sonnig“ → auch „Sonnig“ allein, wie das Namensmuster es findet).
  // 2.28.148: „Otto GmbH“ bleibt lesbar – „Frau Otto“ im selben Text ist trotzdem ein Mensch. Gilt nur für Firmen; ein freigegebener Name („Zoraya Quendelin“) bleibt auch als „Frau Quendelin“ frei.
  const firmaNie = new Set([...stellen, ...(profil.nieVerdecken || []).filter((x) => FIRMA_IN_ZEILE.test(x))].map((x) => x.trim().toLowerCase())), hinterAnrede = (x: string) => !(globalThis as { __stelleWortAlt?: boolean }).__stelleWortAlt && new RegExp(`(?<!\\p{L})(?:Herrn?|Frau|Fräulein|Familie|Eheleute)\\s+(?:(?:Dr|Prof|Dipl|med|Ing|jur)\\.(?:-Ing\\.)?\\s*)*${esc(x)}(?!\\p{L})`, "iu").test(text);
  const nieWoerter = new Set([...nie].filter((n) => n.includes(" ")).flatMap((n) => { const w = n.split(/\s+/).filter((x) => x.length >= 3); return firmaNie.has(n) ? w.filter((x) => !hinterAnrede(x)) : w; }));
  // „darf bleiben“ gilt für jede Namensquelle (Runde 3: „Zahnarztpraxis Kiesel“ als Stelle der Akte – „Kiesel“ bleibt lesbar).
  const spalten = spaltenWoerter(text), ausTabellen = tabellenLesen(text).filter((x) => x.art !== "NAME"); // gelesen, solange die Überschriften noch dastehen
  const bleibtLesbar = (w: string) => { const k = w.trim().toLowerCase(); return nie.has(k) || spalten.has(k) || (!H3_AUS() && (nieWoerter.has(k) || k.split(/[\s,]+/).every((x) => nie.has(x) || nieWoerter.has(x)))); };
  // 2.28.138 (Fund Datei-Organizer): ein „Wort“ ab 300 Zeichen ist kein lesbarer Text – als Ganzes verdeckt (als NUMMER, nie als Name), bevor es in Muster eingesetzt wird („Ab-Ab-…“,
  // 21 000 Zeichen, sprengte sie: „Stack overflow“). Der längste Doppelname und die längste Anschrift bleiben weit darunter.
  if (!(globalThis as { __langesWortAlt?: boolean }).__langesWortAlt) text = text.replace(/[\p{L}\p{M}'’.-]{300,}/gu, (lang) => lang.split(/((?:-{20,}|\.{20,}))/).map((m) => { // Füllstriche („Betrag-----… 12 EUR“) sind kein Wort: sie trennen
    if (m.length < 300 || !/\p{L}{2}/u.test(m)) return m; const tok = Object.keys(map).find((k) => k.startsWith("⟦NUMMER-") && map[k] === m) || naechsterToken(map, "NUMMER"); map = { ...map, [tok]: m }; return tok; }).join(""));
  text = ocrUmlauteZusammen(text);
  const feste = festeSchuetzen(text, profil.nieVerdecken); text = feste.text;
  if (!M13_AUS()) text = gewoehnlicheFelder(text);
  const inFeldern = M13_AUS() ? [] : persoenlicheFelder(text);
  if (!H2_AUS()) {
    const bekannt = new Set([...profil.personen, ...namenAusMap(map)].flatMap((n) => n.split(/[\s,-]+/)).filter((x) => x.length >= 4 && /^\p{Lu}/u.test(x)).map(falten));
    if (bekannt.size) text = text.replace(/(?<!\p{L})(\p{L}+)-[ \t]*\n[ \t]*(\p{Ll}+)/gu, (m, a, b) => bekannt.has(falten(a + b)) ? a + b : m)
      .replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L}){3,}(?![\p{L}\p{N}])/gu, (m) => bekannt.has(falten(m.replace(/ /g, ""))) ? m.replace(/ /g, "") : m);
  }
  for (const n of namenNebeneinander(text).filter((x) => !bleibtLesbar(x) && !x.split(/\s+/).some((y) => nie.has(y.toLowerCase()))).sort((a, b) => b.length - a.length)) text = text.replace(new RegExp(`(?<![\\p{L}\\p{N}@._/⟦-])${esc(n)}(?![\\p{L}\\p{N}@_⟧]|-\\p{L})`, "gu"), (x) => {
    const da = Object.keys(map).find((k) => /^⟦(?:NAME|PERSON)-/.test(k) && map[k] === x); if (da) return da; const tok = naechsterToken(map, "NAME"); map = { ...map, [tok]: x }; return tok; });
  const rollen = rollenSpalten(text);
  const ohneAnrede = [...new Set([...rollen.namen, ...tabelleOhneTrenner(text).filter((x) => x.art === "NAME").map((x) => x.wert), ...namenAusFeldern(text), ...namenInListen(text), ...listeMitTrenner(text), ...tabellenLesen(text).filter((x) => x.art === "NAME").map((x) => x.wert), ...namenListen(text), ...namenHinterAnrede(text), ...((globalThis as { __ortAlt?: boolean }).__ortAlt ? [] : namenUeberAnschrift(text)), ...grossNamen(text), ...namenOhneAnrede(text)])].filter((w) => !bleibtLesbar(w) && !w.split(/\s+/).some((x) => nie.has(x.toLowerCase())));
  const ganzes = ganzesZuerst(text, map, ohneAnrede, profil.personen.filter((x) => !/[@\d]/.test(x)).flatMap((x) => [...x.split(/[\s,-]+/), x.trim().split(/\s+/).pop()!]).filter((x) => x.length >= 3 && /^\p{Lu}/u.test(x) && !istStopp(x) && !KEIN_NAMENSTEIL.has(x.toLowerCase()) && !nie.has(x.toLowerCase())),
    new Set((profil.feste || []).flatMap((f) => f.werte).map((w) => w.trim().toLowerCase())), bleibtLesbar);
  text = ganzes.text; map = ganzes.map;
  const dateien = wahl.ohneDateinamen ? null : dateiNamenVerdecken(p, text, map, profil, wahl, bleibtLesbar); if (dateien) { text = dateien.text; map = dateien.map; }
  const fest = festeEinsetzen(text, profil.feste || [], map);
  text = fest.text; map = fest.map;
  const muster = namenImText(text);
  const unsicher: string[] = [], moeglich: string[] = [];
  const namen: Array<{ value: string; type: string }> = [];
  const sicher: string[] = []; // Namen mit Anrede oder Feldwort („Herrn …“, „z. Hd. …“) – nur deren Teile werden einzeln verdeckt
  for (const t of muster) {
    let w = t.wert.trim();
    if (t.grund === "kontext" && !LECK_TEILE_AUS()) { const x = w.split(/\s+/); let n = x.length; while (n > 2 && sachwort(x[n - 1])) n--; if (n < x.length) w = x.slice(0, n).join(" "); } // „Ansprechpartner: Jorin Mooskamp Rechnung vom …“
    if (!ROLLEN_ALT()) { let x = w; for (;;) { const letzt = x.split(/\s+/).pop()!; if (!letzt || (letzt !== "Steuer" && !R_NUR_ROLLE.test(letzt))) break; x = x.slice(0, x.length - letzt.length).trimEnd(); } if (!x) continue; w = x; } // „Vermieterin Mieterin“: die zweite Rolle ist kein Name
    if (w.length < 3 || /^⟦/.test(w) || nie.has(w.toLowerCase()) || w.split(/\s+/).some((x) => nie.has(x.toLowerCase())) || nieWoerter.has(w.toLowerCase())) continue;
    // Enge Maske: Firmen bleiben lesbar, zwei großgeschriebene Wörter allein sind kein Name (nur noch als „möglich“ gemeldet).
    if (t.grund === "firma") continue;
    if (!H2_AUS() && w.split(/\s+/).every((x) => AMT_TITEL.test(x) || stelleWort(x))) continue; // „Herrn Amtsrat“, „Lohnbuchhaltung“, „Gemeinschaftspraxis Dres“
    if (t.grund === "zweiWoerter") { moeglich.push(w); continue; }
    sicher.push(w);
    namen.push({ value: w, type: "NAME" });
  }
  // F3 (Runde 7): „Familie/Fam./Eheleute/Ehepaar <Name>“ überall in der Zeile („Sehr geehrte Familie Krähenwinkel,“, „Mietvertrag mit Familie …“),
  // außer Stopp-/Formwort („Familie und Beruf“, „Familie & Personen“)
  if (!H8_AUS()) for (const m of text.matchAll(/(?<![\p{L}])(?:Familie|Fam\.|Eheleute[n]?|Ehepaar|Geschwister)[ \t]+(?:(?:\p{Lu}\p{Ll}+[ \t]+(?:und|u\.|&)[ \t]+)?\p{Lu}\p{Ll}+[ \t]+)?(\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?)(?![\p{L}])/gu)) {
    const w = m[1]; if (nie.has(w.toLowerCase()) || istStopp(w) || istFormwort(w) || KEIN_NAMENSTEIL.has(w.toLowerCase()) || /^(?:Personen|Beruf|Kinder|Angehörige)$/.test(w)) continue;
    sicher.push(w); namen.push({ value: w, type: "NAME" });
    const ganz = m[0].replace(/^(?:Familie|Fam\.|Eheleute[n]?|Ehepaar|Geschwister)[ \t]+/u, "").trim(); if (ganz !== w) { sicher.push(ganz); namen.push({ value: ganz, type: "NAME" }); }
  }
  // Runde 6 (H3): nach Herr/Frau/Familie ist auch ein Feld- oder Stellenwort ein Familienname („Herr Bank“, „Familie Ort“, „Frau Titel“)
  if (!H7B_AUS()) for (const m of text.matchAll(/(?<![\p{L}])(?:Herrn?|Frau|Familie)[ \t]+(\p{Lu}\p{Ll}{1,})(?=[ \t]*(?:[,.;:!?)\n]|$|[ \t]+\p{Ll}))/gu)) {
    const w = m[1]; if (nie.has(w.toLowerCase()) || AMT_TITEL.test(w) || /^(?:Doktor|Professor|Pfarrer|Direktor|Präsident|Minister|Kollege|Kollegin|Nachbar|Nachbarin)$/.test(w)) continue;
    const danach = text.slice((m.index || 0) + m[0].length);
    if ((istFeldwort(w) || stelleWort(w) || nurBeschriftung(w) || istStopp(w)) && !/^[ \t]+(?:AG|GmbH|eG|KG|SE|OHG|UG|e\.\s?V\.|&)(?![\p{L}])/u.test(danach)) { sicher.push(w); namen.push({ value: w, type: "NAME" }); }
  }
  for (const w of ohneAnrede) { sicher.push(w); namen.push({ value: w, type: "NAME" }); }
  for (const w of namenNachStelle(text)) {
    if (w.length < 3 || nie.has(w.toLowerCase()) || w.split(/\s+/).some((x) => nie.has(x.toLowerCase())) || nieWoerter.has(w.toLowerCase())) continue;
    sicher.push(w);
    namen.push({ value: w, type: "NAME" });
  }
  // 2.28.123: Namen aus Formularfeldern („Name:“, „01: Name“ + nächste Zeile) und „NACHNAME, Vorname“ in GROSS.
  if (!HAERTUNG_AUS()) {
    for (const f of feldWerte(text)) if (f.art === "NAME" && !bleibtLesbar(f.wert)) { sicher.push(f.wert); namen.push({ value: f.wert, type: "NAME" }); for (const t of f.wert.split(/[\s,]+/)) if (t.length >= 3 && (H2_AUS() || (/^\p{Lu}/u.test(t) && !AMT_TITEL.test(t))) && !istStopp(t) && !KEIN_NAMENSTEIL.has(t.toLowerCase()) && !nie.has(t.toLowerCase())) namen.push({ value: t, type: "NAME" }); }
    for (const w of namenGross(text)) if (!bleibtLesbar(w)) { namen.push({ value: w, type: "NAME" }); if (/\s/.test(w)) sicher.push(w); }
  }
  if (!H2_AUS()) for (const w of namenNachAnrede(text)) if (!bleibtLesbar(w)) { sicher.push(w); namen.push({ value: w, type: "NAME" }); for (const t of w.split(/[\s,-]+/)) if (t.length >= 3 && !KEIN_NAMENSTEIL.has(t.toLowerCase())) namen.push({ value: t, type: "NAME" }); }
  // Teil 3: Name in einem Dateinamen („Brief_Frau_Jana_Distelkamp.pdf“) gilt auch für den übrigen Text.
  if (!M13_AUS()) for (const m of text.matchAll(DATEINAME_RE)) { const teile = m[0].split(/[_-]/).filter((t) => t.length >= 3); const w = teile.join(" "); if (!w || bleibtLesbar(w) || teile.some((t) => istStopp(t) || istFormwort(t) || stelleWort(t))) continue; sicher.push(w); namen.push({ value: m[0], type: "NAME" }, { value: w, type: "NAME" }); for (const t of teile) namen.push({ value: t, type: "NAME" }); }
  for (const w of dateien?.namen || []) { sicher.push(w); namen.push({ value: w, type: "NAME" }); }
  for (const n of [...profil.personen, ...(profil.zusatz || [])]) {
    const w = n.trim();
    if (w.length >= 3 && !nie.has(w.toLowerCase())) { namen.push({ value: w, type: "PERSON" }); sicher.push(w); }
    // Teil 3 (Fund Datei-Organizer): jeder Teil eines Doppelnamens der Akte auch allein („Lüdtke zahlt“ zu „Mara Müller-Lüdtke“)
    if (!M13_AUS() && !/[@\d]/.test(w)) for (const t of w.split(/\s+/).filter((x) => x.includes("-")).flatMap((x) => x.split("-"))) if (t.length >= 4 && /^\p{Lu}/u.test(t) && !istStopp(t) && !KEIN_NAMENSTEIL.has(t.toLowerCase()) && !nie.has(t.toLowerCase())) namen.push({ value: t, type: "PERSON" });
    // Nachname allein (letztes Wort ab 4 Zeichen) gehört zur Person aus der Akte.
    const teile = w.split(/\s+/);
    const nach = teile[teile.length - 1];
    if (teile.length > 1 && nach.length >= 4 && (!H4_AUS() || ((H3_AUS() || !alsHauptwort(text, nach)) && (H2_AUS() || !new RegExp(`(?<![\\p{L}])${nach.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(text))))) namen.push({ value: nach, type: "PERSON" });
  }
  // Namensteile einzeln (Klaus 29.11.2026, Gerätetest: „Herrn Klaus ⟦NAME-11⟧“ – der Vorname stand allein noch da):
  // jedes Wort eines verdeckten Namens aus mehreren Teilen wird überall im Text verdeckt, auch wo es allein steht. Nur Namen, die
  // sicher Namen sind: mit Anrede/Feldwort, aus dem Profil, oder ein früher verdeckter Name, der hier ganz wieder vorkommt. Bloße
  // „zwei großgeschriebene Wörter“ („Zahnarzt Termin“) nicht – sonst würde „Zahnarzt“ überall verdeckt (Probe der Privaten Akte).
  // 2.28.123 (HS4): jeder Teil eines im selben Auftrag schon verdeckten Namens gilt überall – nicht nur, wenn der ganze Name wiederkommt.
  const ausMap = HAERTUNG_AUS() ? namenAusMap(map).filter((v) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(v)}(?![\\p{L}\\p{N}])`, "u").test(text)) : namenAusMap(map);
  for (const teil of namensTeile([...sicher, ...ausMap], nie, nieWoerter, text)) {
    namen.push({ value: teil, type: "NAME" });
  }
  // 2.28.123: Lesefehler-Nähe zu bekannten Namensteilen („Mustermarn“) – nur Teile, die sicher Namen sind (Profil, Anrede, Feld).
  if (!HAERTUNG_AUS()) {
    const bekannt = [...sicher, ...ausMap, ...profil.personen].flatMap((n) => n.split(/[\s,-]+/)).filter((t) => /^\p{Lu}/u.test(t) && !/\d/.test(t) && !istStopp(t) && !KEIN_NAMENSTEIL.has(t.toLowerCase()));
    for (const w of namenNah(text, bekannt)) if (!nie.has(w.toLowerCase())) namen.push({ value: w, type: "NAME" });
  }
  if (!H2_AUS()) {
    const nachnamen = [...new Set([...sicher, ...ausMap, ...profil.personen].map((n) => n.replace(/,.*$/, "").trim().split(/\s+/)).filter((t) => t.length > 1).map((t) => t[t.length - 1]).filter((n) => n.length >= 4 && /^\p{Lu}\p{Ll}/u.test(n)))];
    const nachWort = new Set([...text.matchAll(/(?<![\p{L}])\p{Lu}\p{Ll}{2,}\s+(?=(\p{L}+))/gu)].map((m) => m[1]));
    for (const n of nachnamen) if (!/^\p{L}+$/u.test(n) || nachWort.has(n)) for (const m of text.matchAll(new RegExp(`(?<![\\p{L}])(\\p{Lu}\\p{Ll}{2,})\\s+${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "gu"))) {
      const v = m[1]; if (istStopp(v) || stelleWort(v) || KEIN_NAMENSTEIL.has(v.toLowerCase()) || AMT_TITEL.test(v) || nie.has(v.toLowerCase())) continue;
      // nur das Paar an dieser Stelle („Tjark Wolkenstein“), nie das Wort allein überall; Formwörter nie („Hausarzt Wolkenstein“)
      if (H3_AUS()) namen.push({ value: v, type: "NAME" }); else if (!istFormwort(v) && !alsHauptwort(text, v)) namen.push({ value: `${v} ${n}`, type: "NAME" });
    }
  }
  // Runde 3 H1: ein Allerweltswort als Name (Formwort, Hauptwort, kommt auch klein oder mit Artikel vor) nur an der Stelle verdecken, wo es
  // als Name steht – groß, ohne Artikel davor – nie überall („Name: Winter“ verdeckt, „im Winter“ bleibt). Auch Werte früherer Texte.
  // N2 (Runde 4): Namen aus dem Profil auch klein in Mail-Adresse, Dateiname, Webadresse („scan_sandmoor_2026.pdf“, „…/tore-sandmoor“)
  if (!H6_AUS()) {
    const naechster = () => `⟦NAME-${Math.max(0, ...Object.keys(map).map((k) => Number(k.match(/^⟦NAME-(\d+)⟧$/)?.[1] || 0))) + 1}⟧`;
    const teileProfil = [...new Set([...profil.personen, ...(profil.zusatz || [])].filter((x) => !/[@\d]/.test(x)).flatMap((x) => x.split(/[\s,-]+/))
      .filter((t) => t.length >= 4 && /^\p{Lu}/u.test(t) && !istStopp(t) && !KEIN_NAMENSTEIL.has(t.toLowerCase()) && !nie.has(t.toLowerCase())))];
    for (const t of teileProfil.sort((a, b) => b.length - a.length)) {
      const e = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // ein Punkt zählt nur zwischen Zeichen („ilka.wolkenstein“, „x.pdf“), nicht am Satzende („… ist klein.“)
      const re = new RegExp(`(?<=[_/@-]|[\\p{L}\\p{N}⟧]\\.)${e}(?![\\p{L}\\p{N}])(?![^⟦⟧]{0,40}⟧)|(?<![\\p{L}\\p{N}])${e}(?=[_/@-]|\\.[\\p{L}\\p{N}⟦]|\\(at\\))(?![^⟦⟧]{0,40}⟧)`, "giu");
      if (!re.test(text)) continue; re.lastIndex = 0;
      const tok = Object.keys(map).find((k) => /^⟦NAME-\d+⟧$/.test(k) && map[k].toLowerCase() === t.toLowerCase()) || naechster();
      text = text.replace(re, tok); map = { ...map, [tok]: map[tok] || t };
    }
  }
  // Teil 3: bekannte Namen auch zusammengeschrieben oder an Ziffern („BriefMaraTestfeld2026“, „TestfeldMara“, „MTestfeld.pdf“); „Testfelder“ bleibt.
  if (!M13_AUS()) {
    const ersetzen = (wort: string, re: RegExp) => { if (kleinText(text).includes(wort.toLowerCase())) text = text.replace(re, (m) => { const da = Object.keys(map).find((k) => /^⟦NAME-\d+⟧$/.test(k) && map[k] === m), tok = da || `⟦NAME-${Math.max(0, ...Object.keys(map).map((k) => Number(k.match(/^⟦NAME-(\d+)⟧$/)?.[1] || 0))) + 1}⟧`; if (!da) map = { ...map, [tok]: m }; return tok; }); };
    const FREI = "(?![^⟦⟧\\n]{0,40}⟧)";
    for (const n of [...new Set([...profil.personen, ...(profil.zusatz || []), ...sicher, ...ausMap])].filter((x) => !/[@\d]/.test(x) && !bleibtLesbar(x)).sort((a, b) => b.length - a.length)) {
      const w = n.split(/[\s,-]+/).filter((x) => x.length >= 2 && !KEIN_NAMENSTEIL.has(x.toLowerCase()) && !AMT_TITEL.test(x)); if (w.length < 2) continue;
      const nachName = w[w.length - 1];
      if (w.join("").length >= 7) for (const f of [w, [...w].reverse()]) if (ohneFuge(text).includes(f.join("").toLowerCase().replace(/[._-]/g, ""))) ersetzen(nachName, new RegExp(`${f.map(esc).join("[._-]?")}(?![\\p{L}\\p{N}._-]*@)(?!(?:-\\p{L}{1,40}){0,3}-(?:stra(?:ß|ss)e|str|weg|allee|platz|gasse|ring|damm|ufer|chaussee)(?!\\p{L})\\.?[ \\t]?\\d)${FREI}`, "giu")); // „Mara-Testfeld-Weg 7“ verdeckt die Anschrift als Ganzes
      const nach = w[w.length - 1]; if (nach.length < 4 || istStopp(nach) || nie.has(nach.toLowerCase())) continue;
      const N = esc(nach[0].toLocaleUpperCase("de") + nach.slice(1));
      if (klebend(text).includes(nach[0].toLocaleUpperCase("de") + nach.slice(1))) ersetzen(nach, new RegExp(`(?:(?<=\\p{Ll}|\\d|(?<!\\p{L})\\p{Lu})${N}(?!\\p{Ll})|(?<!\\p{L})${N}(?=\\d))${FREI}`, "gu"));
    }
  }
  // 2.28.137: jeder Namensteil direkt vor einer Zahl, auch in GROSS („Mara2024“, „TESTFELD2024“)
  if (!LECK_TEILE_AUS()) {
    const teile = [...new Set([...profil.personen, ...(profil.zusatz || []), ...sicher, ...ausMap].filter((x) => !/[@\d]/.test(x) && !bleibtLesbar(x)).flatMap((x) => x.split(/[\s,-]+/)))]
      .filter((x) => x.length >= 4 && /^\p{Lu}/u.test(x) && !istStopp(x) && !KEIN_NAMENSTEIL.has(x.toLowerCase()) && !AMT_TITEL.test(x) && !nie.has(x.toLowerCase())).sort((a, b) => b.length - a.length);
    for (const x of teile) if (klebend(text).includes(x) || klebend(text).includes(x.toLocaleUpperCase("de"))) text = text.replace(new RegExp(`(?<!\\p{L})(?:${esc(x)}|${esc(x.toLocaleUpperCase("de"))})(?=\\d)(?![^⟦⟧\\n]{0,40}⟧)`, "gu"), (m) => {
      const tok = Object.keys(map).find((k) => /^⟦NAME-\d+⟧$/.test(k) && map[k] === m) || naechsterToken(map, "NAME");
      map = { ...map, [tok]: m }; return tok;
    });
  }
  const ort = new Set<string>();
  if (!H4_AUS()) {
    // ausdrücklich zum Verdecken Nachgereichtes (`zusatz`, z. B. „gleich mit verdecken“) gilt überall
    // Teil 3: ebenso Nachnamen und Teile von Doppelnamen der Akte ab sechs Buchstaben, auch kleingeschrieben („heute zahlt lüdtke“) – außer gewöhnlichen Wörtern („Winter“)
    const ueberall = new Set([...(profil.zusatz || []), ...(M13_AUS() ? [] : profil.personen.filter((x) => /\s/.test(x.trim()) && !/[@\d]/.test(x)).flatMap((x) => x.trim().split(/\s+/).slice(1).flatMap((t) => [t, ...t.split("-")])).filter((t) => t.length >= 6 && !istFormwort(t) && !istStopp(t) && !alltagsFest(t) && !alltagsName(t)))].map((x) => x.trim().toLowerCase()));
    const hier = new Set<string>(); // aus DIESER Unterlage (Feld, Anrede …) – ohne Ausnahmen (N1); Teile von Namen ANDERER Unterlagen zählen nicht
    const vonAnderen = new Set([...Object.values(map), ...profil.personen].flatMap((x) => String(x).split(/[\s,-]+/)).map((x) => x.toLowerCase()));
    for (let i = namen.length - 1; i >= 0; i--) { const v = namen[i].value.trim(); if (!ueberall.has(v.toLowerCase()) && allerweltsName(text, v)) { ort.add(v); if (!vonAnderen.has(v.toLowerCase())) hier.add(v); namen.splice(i, 1); } }
    for (const v of Object.values(map)) if (typeof v === "string" && !ueberall.has(v.trim().toLowerCase()) && allerweltsName(text, v.trim())) ort.add(v.trim());
    for (const v of [...ort].sort((x, y) => y.length - x.length)) {
      const tok = Object.keys(map).find((k) => /^⟦NAME-\d+⟧$/.test(k) && map[k].toLowerCase() === v.toLowerCase()) || `⟦NAME-${Math.max(0, ...Object.keys(map).map((k) => Number(k.match(/^⟦NAME-(\d+)⟧$/)?.[1] || 0))) + 1}⟧`;
      const neu = ortsErsetzen(text, v, tok, !hier.has(v));
      if (neu !== text || map[tok]) { text = neu; map = { ...map, [tok]: map[tok] || v }; }
    }
  }
  // Runde 6 (H3): ein Feldwort als Familienname („Herr Bank“, „Familie Bank“, Profil) wird verdeckt – die Beschriftungs-Ausnahme gilt nur
  // für Werte der schwachen Regeln (Tabellenkopf, hinter Nummer/Datum), nie nach Herr/Frau/Familie, nie für Profilnamen
  const profilWoerter = new Set(profil.personen.flatMap((x) => x.split(/[\s,-]+/)).map((x) => x.toLowerCase()));
  const echterName = (v: string) => !H7B_AUS() && (alsNameImText(text, v) || v.split(/[\s,-]+/).some((x) => profilWoerter.has(x.toLowerCase())));
  const funde = maskeFunde(text).filter((f) => H6_AUS() || !/^(?:NAME|PERSON|GEBURTSORT|ORT)$/.test(f.type) || !nurBeschriftung(f.value) || (/^(?:NAME|PERSON)$/.test(f.type) && echterName(f.value)));
  if (!H6_AUS()) for (let i = namen.length - 1; i >= 0; i--) if (nurBeschriftung(namen[i].value) && !echterName(namen[i].value)) namen.splice(i, 1);
  // F1 (Runde 7): Plural/Genitiv eines Namens („Bei den Brinkholms“, „Sandmoors Hund“) mit verdecken
  if (!H8_AUS()) for (const n of [...namen]) { const w = n.value.trim(); if (/^\p{Lu}\p{Ll}{3,}$/u.test(w) && text.includes(`${w}s`) && new RegExp(`(?<![\\p{L}])${w}s(?![\\p{L}])`, "u").test(text)) namen.push({ value: `${w}s`, type: n.type }); }
  for (const f of inFeldern) if (!bleibtLesbar(f.value)) funde.push(f);
  for (const x of ausTabellen) if (!bleibtLesbar(x.wert)) funde.push({ type: x.art, value: x.wert });
  for (const v of rollen.nummern) if (!bleibtLesbar(v) && !funde.some((f) => f.value.includes(v))) funde.push({ type: "NUMMER", value: v });
  for (const v of nummerStellen(text, [...profil.personen, ...(profil.zusatz || []), ...Object.values(map)])) if (!bleibtLesbar(v)) funde.push({ type: "NUMMER", value: v });
  // jeden Wert nur einmal (der erste gilt, wie bisher): Modul 25 sucht jeden im ganzen Text – tausend gleiche Funde rechneten tausendmal (2.28.139)
  const einmal = new Set<string>(), werte = [...funde, ...namen].sort((a, b) => b.value.length - a.value.length).filter((x) => !einmal.has(x.value) && !!einmal.add(x.value));
  // Werte früherer Texte gleich ersetzen (nur ganze Wörter) – außer was inzwischen bleiben darf.
  let vorher = bekannteEinsetzen(text, map, (wert) => nie.has(wert.trim().toLowerCase()) || ort.has(wert.trim()) || (!H6_AUS() && nurBeschriftung(wert)));
  // 2.28.139: hängt eine Rufnummer an etwas, das selbst wie ein Zeichen aussieht („HANDY-0049 (0) 171 …“, „04321 555111/0049 …“), nahm das längere oder frühere Stück nur ihren Anfang mit – darum zuerst.
  if (!RUF_KLAR_ALT()) for (const v of [...new Set(rufNummern(vorher))].sort((a, b) => b.length - a.length)) if (!bleibtLesbar(v)) {
    let tok = Object.keys(map).find((k) => k.startsWith("⟦TELEFON-") && map[k] === v);
    vorher = vorher.replace(new RegExp(`(?<=\\p{L}|[\\p{L}\\p{N}][-/.])(?<!(?<!\\p{L})\\p{Lu}{1,3}[-/.]?)${esc(v)}(?!\\p{N})`, "gu"), (x, ...a) => { const ab = a[a.length - 2] as number;
      if (/(?:zeichen|(?<!\p{L})(?:az|gz)\.?)[ \t]*[:.]?[ \t]*[\p{L}\p{N} ./-]{0,30}$/iu.test(vorher.slice(Math.max(0, ab - 60), ab))) return x; // ein Aktenzeichen bleibt ein Stück
      if (!tok) { tok = naechsterToken(map, "TELEFON"); map = { ...map, [tok]: v }; } return tok; });
  }
  const r = p.pseudonymize(vorher, {
    values: werte.filter((x) => kleinText(vorher).includes(x.value.toLowerCase())), map, // was nicht (mehr) dasteht, muss Modul 25 nicht suchen
    types: ["SCHLUESSEL", "MAIL", "IBAN", "RECHNUNG", "TELEFON"],
    customPatterns: FAMILIEN_MUSTER,
  });
  const ganz = { ...map, ...r.map };
  // Teil 3 (HS-WPP): keine Gruppe („[Psyche]“) mehr hinter dem Platzhalter – sie verriet Gesundheitliches und stand nach dem Rückweg im Text.
  const mitGruppe = M13_AUS() ? r.text.replace(/⟦ICD-\d+⟧(?! \[)/g, (tok) => `${tok} [${icdGruppe(ganz[tok] || "Z")}]`) : r.text;
  const fertig = `${MARKE}\n${mitGruppe}`;
  return { text: feste.zurueck(fertig), map: ganz, funde: r.findings.map((f) => ({ type: f.type, value: f.value })), leck: leckSuchen(fertig, ganz) || (HAERTUNG_AUS() ? null : leckAusProfil(fertig, profil)), unsicher, moeglich: [...new Set(moeglich)].filter((w) => fertig.includes(w)), schonPseudonymisiert: false, eigene: rein.eigene, fremd: rein.fremd };
}

/** Zurückführen: Platzhalter einer KI-Antwort wieder durch die echten Angaben ersetzen (nur auf dem Gerät). */
export function zurueckfuehren(p: Pseudonymisierer, antwort: string, map: Record<string, string>): { text: string; offen: string[] } {
  const ohne = antwort.replace(/^⟦PSEUDONYMISIERT[^⟧]*⟧\n?/, "");
  const text = p.rehydrate(ohne, map);
  return { text, offen: [...new Set(text.match(TOKEN_G) || [])] };
}

/** Sieht der Name einer Stelle nach einer Privatperson aus? Zwei bis drei Namenswörter, vorn ein geläufiger Vorname, kein Wort einer Firma. */
export function istPrivatperson(name: string): boolean {
  if (M13_AUS()) return false;
  const w = ebnen(name).trim().split(/\s+/);
  return w.length >= 2 && w.length <= 3 && VORNAMEN.has(w[0].toLocaleLowerCase("de")) && w.every((x) => /^\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?$/u.test(x) && !GEWERBE.test(x) && !stelleWort(x) && !istFormwort(x)) && !FIRMA_IN_ZEILE.test(name);
}

/** Stellen, die in DIESEM Text lesbar bleiben dürfen: steht „Herr/Frau/Familie“ vor einem reinen Personennamen („Herr Peter Beispielmann“) oder ist
 *  vorn ein geläufiger Vorname, ist die Stelle (oder der erkannte Absender) ein Mensch. */
export const stellenOhnePersonen = (text: string, stellen: readonly string[]): string[] => (M13_AUS() ? [...stellen] : stellen.filter((s) => {
  if (istPrivatperson(s)) return false;
  const w = ebnen(s).trim().split(/\s+/);
  // 29.12.2026: auch ein Wort allein („Otto“) – hinter „Herr“ blieb sonst der ganze Name lesbar („Herr Otto Quendelin“)
  if (w.length < ((globalThis as { __stelleWortAlt?: boolean }).__stelleWortAlt ? 2 : 1) || w.length > 3 || FIRMA_IN_ZEILE.test(s) || !w.every((x) => /^\p{Lu}\p{Ll}+(?:-\p{Lu}\p{Ll}+)?$/u.test(x) && !GEWERBE.test(x) && !stelleWort(x))) return true;
  return !new RegExp(`(?<![\\p{L}])(?:Herrn?|Frau|Fräulein|Familie|Eheleute)\\s+(?:(?:Dr|Prof|Dipl|med|Ing|jur)\\.(?:-Ing\\.)?\\s*)*${w.map(esc).join("\\s+")}(?![\\p{L}])`, "u").test(ebnen(text));
}));

/** Profil aus der Akte: Personen werden verdeckt, Organisationen (Stellen) dürfen bleiben. */
/** Die Einträge der Akte nennen ihre Art `recordType`; ältere Aufrufer geben `type`. Beide gelten (01.12.2026: mit `type` allein
 *  fand das Profil keine einzige Person der Akte – die breite Maske hatte das überdeckt, die enge nicht mehr). */
export function profilAusAkte(records: Array<{ type?: string; recordType?: string; data?: Record<string, unknown> }>): MaskeProfil {
  const personen: string[] = [], stellen: string[] = [], feste: Array<{ token: string; werte: string[] }> = [];
  for (const roh of records) {
    const r = { type: roh.type || roh.recordType, data: roh.data };
    const d = r.data || {};
    const s = (k: string) => (typeof d[k] === "string" ? (d[k] as string).trim() : "");
    if (r.type === "person") {
      for (const k of ["displayName", "street", "email", "phone"]) if (s(k).length >= 3) personen.push(s(k));
      // 2.28.144: alle Schreibweisen einer Person verdeckt derselbe Platzhalter; zurück kommt immer der Anzeigename
      const weitere = Array.isArray(d.auchAls) ? d.auchAls.filter((x): x is string => typeof x === "string" && x.trim().length >= 3).map((x) => x.trim()) : [];
      if (weitere.length) { personen.push(...weitere); feste.push({ token: `⟦PERSON-${900 + feste.length + 1}⟧`, werte: [...new Set([s("displayName"), ...weitere].filter((x) => x.length >= 3))] }); }
    }
    // Teil 3: eine Privatperson, die als Stelle angelegt ist („Peter Beispielmann“, Vermieter), wird verdeckt wie eine Person
    else if (r.type === "organisation") { if (s("name").length >= 3) (istPrivatperson(s("name")) ? personen : stellen).push(s("name")); }
    else if (s("contractNumber").length >= 3) personen.push(s("contractNumber"));
  }
  return { personen: [...new Set(personen)], stellen: [...new Set(stellen)], ...(feste.length ? { feste } : {}) };
}

export function runMaskeSelfTests(p: Pseudonymisierer) {
  const tests: Array<{ label: string; passed: boolean; summary: string }> = [];
  const t = (label: string, passed: boolean, summary: string) => tests.push({ label, passed, summary });
  {
    const pa = profilAusAkte([{ recordType: "person", data: { displayName: "Ilva Sandmoor" } }, { recordType: "organisation", data: { name: "Hausverwaltung Pustelblume" } }, { type: "person", data: { displayName: "Tore Wiek" } }]);
    const m = maskieren(p, "Was muss Ilva Sandmoor an die Hausverwaltung Pustelblume zahlen?", pa);
    const e = maskieren(p, "Stadtwerke Beispielstadt GmbH\nAn Ole Fennbrink, Birkenstraße 3\nAn Stadtwerke Nordheim GmbH\nBitte zahlen.", { personen: [], stellen: [] });
    t("Enge Maske: Name in der Empfängerzeile („An …,“) wird verdeckt, eine Firma dort nicht", !/Ole|Fennbrink/.test(e.text) && /Stadtwerke Nordheim GmbH/.test(e.text), e.text);
    const ad = maskieren(p, "Er wohnt Lindenweg 12 in Kiel. Frau Ilva Sandmoor wohnt Am Mühlenweg 3b, Kiel.", { personen: [], stellen: [] });
    t("Adresse: nur Straße und Nummer, Satzanfang und Leerzeichen bleiben", /Er wohnt ⟦ADRESSE-\d+⟧ in Kiel\./.test(ad.text) && /wohnt ⟦ADRESSE-\d+⟧, Kiel/.test(ad.text) && !/Lindenweg|Mühlenweg/.test(ad.text), ad.text);
    t("Enge Maske: das Profil kennt die Personen der Akte (Einträge mit recordType)", pa.personen.includes("Ilva Sandmoor") && pa.personen.includes("Tore Wiek") && pa.stellen.includes("Hausverwaltung Pustelblume") && !/Ilva|Sandmoor/.test(m.text), `${pa.personen.join("|")} · ${m.text}`);
  }
  // Erfundene Nummern mit stimmender Prüfziffer (hier berechnet), dazu je eine mit falscher Prüfziffer.
  const mitPruef = (basis: string, test: (v: string) => boolean) => { for (let d = 0; d < 10; d++) if (test(basis + d)) return basis + d; return ""; };
  const stid = mitPruef("4715820369", istSteuerId);
  const kvnr = mitPruef("T52817364", istKvnr);
  const rvnr = mitPruef("12030481M00", istRvnr);
  const ausw = mitPruef("L01X00T47", istAusweisNr);
  t("Prüfziffern", Boolean(stid && kvnr && rvnr && ausw) && !istSteuerId(stid.slice(0, 10) + ((Number(stid[10]) + 1) % 10)) && !istKvnr(kvnr.slice(0, 9) + ((Number(kvnr[9]) + 1) % 10)), `${stid} ${kvnr} ${rvnr} ${ausw}`);
  const brief = `Sehr geehrte Frau Mara Testfeld,\nLindenweg 12, 12345 Musterstadt, geb. 03.04.1981\nSteuer-ID ${stid}, KVNR ${kvnr}, RV-Nr. ${rvnr}, Personalausweis ${ausw}\nKundennummer: KD-2024-118833, IBAN DE89 3704 0044 0532 0130 00, Tel. 0170 1234567\nDiagnose: I10.9, E11.9\nIhr Vertrag bei der Schirmchen Versicherung GmbH endet am 31.12.2026, offen 412,50 €. Gruß Ole Brink`;
  const profil: MaskeProfil = { personen: ["Mara Testfeld"], stellen: ["Wolkenpost"] };
  const r = maskieren(p, brief, profil);
  const draussen = ["Mara", "Testfeld", "Lindenweg 12", "12345 Musterstadt", "03.04.1981", stid, kvnr, rvnr, ausw, "KD-2024-118833", "DE89", "0170 1234567", "I10.9", "E11.9", "Ole Brink"];
  const offen = draussen.filter((x) => r.text.includes(x));
  t("Verdeckt", offen.length === 0 && r.leck === null, offen.length ? `noch im Klartext: ${offen.join(", ")}` : `${r.funde.length} Stellen verdeckt`);
  t("Bleibt stehen", r.text.includes("Schirmchen Versicherung GmbH") && r.text.includes("31.12.2026") && r.text.includes("412,50 €"), "Firma mit Rechtsform, Frist und Betrag bleiben (Sortieren)");
  t("ICD-Code verdeckt, ohne Gesundheitsgruppe dahinter", (r.text.match(/⟦ICD-\d+⟧/g) || []).length >= 2 && !/⟦ICD-\d+⟧ \[/.test(r.text), r.text.slice(0, 300));
  t("Marke", r.text.startsWith(MARKE) && istPseudonymisiert(r.text), "Kopfzeile ⟦PSEUDONYMISIERT v1⟧");
  const zweimal = maskieren(p, r.text, profil, r.map, { eigenerDurchlauf: true });
  t("Nie doppelt", zweimal.schonPseudonymisiert && zweimal.text === r.text, "eigener zweiter Durchlauf ändert kein Zeichen");
  const nochmal = maskieren(p, r.text, profil, r.map);
  t("Nie doppelt, auch ohne Angabe: mit der eigenen Zuordnung bleibt jedes Zeichen gleich", !nochmal.schonPseudonymisiert && nochmal.text === r.text && nochmal.fremd === 0 && Object.keys(nochmal.map).length === Object.keys(r.map).length, nochmal.text);
  // 2.28.136 (HS5): Versichertennummer in Gruppen, Kartennummer, Straße ohne Straßenwort mitten im Satz
  const drei = maskieren(p, "Versicherte A 123 456 780, Karte 4111 1111 1111 1111 und 4111-1111-1111-1111. Sie wohnt Am Alten Markt 7 und schreibt an In der Au 14b, danach Im Winkel 9 sind Gäste.", { personen: [], stellen: [] });
  t("Versichertennummer in Gruppen, Kartennummer, Straße ohne Straßenwort", !/123 456|4111|Alten Markt|Au 14b|Winkel 9/.test(drei.text) && /⟦KVNR-1⟧/.test(drei.text) && /⟦KARTE-1⟧/.test(drei.text) && drei.leck === null, drei.text);
  const bleibt = "Am 7. Mai steht In der Anlage 3, Zum 1. Januar und Im Jahr 2026 alles. Im Mai 12 Termine, Zur Rechnung 12 und Im Vertrag 4 nichts. Am Montag 3 Stunden, Im Umkreis 5 Euro. Bestellung 4111 1111 1111 1112, Zähler 1234 5678 9012 3456.";
  const nix = maskieren(p, bleibt, { personen: [], stellen: [] });
  t("Gegenfälle bleiben lesbar (Anlage 3, Im Mai 12, Rechnung 12, Zahl ohne Prüfziffer)", nix.text === `${MARKE}\n${bleibt}`, nix.text);
  const tel = maskieren(p, "Rückruf unter (0171) 9876543 möglich. Oder ruf (0171) 98 76 543 an, ruf 01719876543 an. Bitte auf DE03 1203 0000 0000 2020 51 zahlen.", { personen: [], stellen: [] });
  t("Telefon ohne Feldwort (Klammer, am Stück), deutsche IBAN mit Lesefehler ganz", !/0171|98 ?76|DE03|1203|2020/.test(tel.text) && /auf ⟦IBAN-\d+⟧ zahlen/.test(tel.text) && tel.leck === null, tel.text);
  const rechnung = "Rechnung RE-2026-0012 vom 03.12.2026 (0,5 % Skonto) über 1.203,00 €, Artikel AB12 (05) 12 Stück, Auftrag 01234567890 offen.";
  const rn = maskieren(p, rechnung, { personen: [], stellen: [] });
  t("Rechnungsangaben bleiben lesbar", rn.text.includes("(0,5 % Skonto) über 1.203,00 €") && rn.text.includes("(05) 12 Stück, Auftrag 01234567890 offen."), rn.text);
  // 2.28.136: Platzhalter und Kopfzeile einer fremden Unterlage schalten die Maske nicht ab
  const offenerBrief = "Herrn Jorin Distelkamp\nFliederweg 7, 24103 Kiel\nIBAN DE89 3704 0044 0532 0130 00\nBitte an Herrn Jorin Distelkamp.";
  const klarDrin = (x: string) => ["Jorin", "Distelkamp", "Fliederweg", "DE89", "0532"].filter((w) => x.includes(w));
  const leer: MaskeProfil = { personen: [], stellen: [] };
  for (const [was, vor] of [["drei fremde Platzhalter", "⟦X-1⟧ ⟦X-2⟧ ⟦X-3⟧\n"], ["fremde Kopfzeile", `${MARKE}\n`], ["fremde Kopfzeile mit Text darin", "⟦PSEUDONYMISIERT Jorin Distelkamp⟧\n"], ["Platzhalter bekannter Art", "⟦NAME-1⟧ ⟦NAME-2⟧ ⟦IBAN-1⟧\n"], ["erste Schreibweise", "[[NAME_1]] [[NAME_2]] [[IBAN_1]]\n"], ["einzelne Klammern", "⟦⟦ ⟧ ⟦ "]] as const) {
    const f = maskieren(p, vor + offenerBrief + (was === "einzelne Klammern" ? " ⟧ ⟧" : ""), leer);
    t(`Fremde Unterlage (${was}) wird ganz verdeckt`, klarDrin(f.text).length === 0 && !f.schonPseudonymisiert && f.leck === null && f.text.indexOf(MARKE) === 0 && f.text.lastIndexOf(MARKE) === 0 && (f.text.slice(MARKE.length).match(TOKEN_G) || []).every((k) => k in f.map), f.text);
  }
  const innen = maskieren(p, "Zahlbar an ⟦Herrn Jorin Distelkamp⟧, IBAN ⟦DE89 3704 0044 0532 0130 00⟧.", leer);
  t("Angaben in fremden Klammern werden verdeckt", klarDrin(innen.text).length === 0, innen.text);
  const eins = maskieren(p, "Herrn Ole Brink, Lindenweg 12, 12345 Musterstadt", leer);
  const dazu = maskieren(p, `${Object.keys(eins.map).slice(0, 3).join(" ")}\n${offenerBrief}`, leer, eins.map);
  t("Drei eigene Platzhalter und neuer Klartext: eigene bleiben, neues wird verdeckt", Object.keys(eins.map).length >= 3 && dazu.eigene === 3 && dazu.fremd === 0 && klarDrin(dazu.text).length === 0 && Object.keys(eins.map).slice(0, 3).every((k) => dazu.text.includes(k) && dazu.map[k] === eins.map[k]), dazu.text);
  const lp: MaskeProfil = { personen: ["Jorin Distelkamp"], stellen: [] };
  t("Leck-Prüfung sieht auch in fremde Klammern", leckAusProfil("An ⟦Jorin Distelkamp⟧", lp) !== null && leckAusProfil("An ⟦NAME-1⟧ ⟧", lp) === null && leckSuchen("An ⟦Jorin Distelkamp⟧", { "⟦NAME-1⟧": "Jorin Distelkamp" }) !== null && unverdecktZeichen("⟦X-1⟧") !== null && unverdecktZeichen("IBAN DE89 3704 0044 0532 0130 00") !== null && unverdecktZeichen("IBAN DE88 3704 0044 0532 0130 00, Platzhalter wie ⟦NAME-1⟧, ⟦TYP-n⟧") === null, "Klammern, unbekannte Arten, IBAN");
  const tokName = Object.keys(r.map).find((k) => r.map[k] === "Mara Testfeld") || "";
  const zur = zurueckfuehren(p, `${MARKE}\nLiebe ${tokName}, Ihre Steuer-ID ist bekannt. ⟦NAME-99⟧`, r.map);
  t("Zurückführen", zur.text.startsWith("Liebe Mara Testfeld,") && zur.offen.join() === "⟦NAME-99⟧", zur.text);
  const stelle = maskieren(p, "Schreiben der Wolkenpost an Herrn Brandt.", profil);
  t("Stelle aus der Akte bleibt", stelle.text.includes("Wolkenpost") && !stelle.text.includes("Brandt"), stelle.text);
  const klein = maskieren(p, "Rechnung von Heike Sommer e.K., Inhaberin Heike Sommer.", { personen: [], stellen: [] });
  t("Kleinunternehmen verdeckt", !klein.text.includes("Sommer"), klein.text);
  const satz = maskieren(p, "Bei Fragen erreichen Sie uns unter Telefon 0170 1234567. Fax: 030 / 123 456 78.", { personen: [], stellen: [] });
  t("Telefon am Satzende", !satz.text.includes("1234567") && !satz.text.includes("123 456 78") && satz.leck === null, satz.text);
  const ruf = maskieren(p, "Passt der 10.12.? Rückruf 0170 1234567. Oder +49 30 1234567! IBAN DE89 3704 0044 0532 0130 00. Am 01.01.2027. Rechnung 2026-0045678.", { personen: [], stellen: [] });
  t("Rufnummer ohne Stichwort am Satzende", !ruf.text.includes("1234567") && ruf.text.includes("10.12.") && ruf.text.includes("01.01.2027") && !ruf.text.includes("0532 0130") && (ruf.text.match(/⟦TELEFON-/g) || []).length === 2 && ruf.leck === null, ruf.text);
  // Ein gelernter Name gilt nur als ganzes Wort (Klaus 28.11.2026: „Stadtwerke ⟦NAME-2⟧stadt“).
  const gelernt = maskieren(p, "Stadtwerke Beispielstadt, Frau Beispiel ruft an.", { personen: [], stellen: ["Stadtwerke Beispielstadt"] }, { "⟦NAME-2⟧": "Beispiel" });
  t("Gelernter Name nur als ganzes Wort", gelernt.text.includes("Stadtwerke Beispielstadt") && gelernt.text.includes("Frau ⟦NAME-2⟧"), gelernt.text);
  // Gerätetest 29.11.2026 (erfundene Werte): Vorname allein, Straße aus der Texterkennung, Kfz-Kennzeichen.
  const ocr = "Stadtwerke Beispielstadt GmbH\nHerrn\nMara Testfeld\nÄ rmelweg 4b\n12345 Musterstadt\nKontoinhaber Mara Testfeld\nAuch Ä rmelweg14 und B ä renstraße 7 a.\nKennzeichen: XY AB 1234 XY C 1932, dazu XY-AB 77E.\nMit freundlichen Grüßen\nMara Testfeld\nMara ruft am 03.11.2026 an, offen 412,50 €.";
  const g = maskieren(p, ocr, { personen: [], stellen: [] });
  const noch = ["Mara", "Testfeld", "rmelweg", "Ärmelweg", "Bärenstraße", "XY AB 1234", "XY C 1932", "XY-AB 77E"].filter((x) => g.text.includes(x));
  t("Vorname allein, Straße aus der Texterkennung, Kennzeichen", noch.length === 0 && g.leck === null && /⟦KENNZEICHEN-\d+⟧/.test(g.text), noch.length ? `noch im Klartext: ${noch.join(", ")}` : g.text.replace(/\n/g, " / "));
  t("Firma, Datum, Betrag bleiben", g.text.includes("Stadtwerke Beispielstadt GmbH") && g.text.includes("03.11.2026") && g.text.includes("412,50 €"), "Firma mit Rechtsform, Datum, Betrag");
  // 2.28.115 (Probe „Mit KI einordnen“): Anschrift „Familie Vorname Nachname“ ging unverdeckt hinaus; „Familie & Personen“ bleibt.
  { const f = maskieren(p, "Stadtwerke Nordheim · Werkstraße 1\nFamilie Ilka Wendhaus\nBirkenweg 3\nAn Familie Sternrode\nBereich Familie & Personen, Familie gemeinsam.", { personen: [], stellen: [] });
    const noch = ["Ilka", "Wendhaus", "Sternrode"].filter((x) => f.text.includes(x));
    t("Anschrift „Familie …“", !noch.length && f.text.includes("Familie & Personen") && f.text.includes("Familie gemeinsam") && f.text.includes("Stadtwerke Nordheim"), noch.length ? `noch im Klartext: ${noch.join(", ")}` : f.text.replace(/\n/g, " / ")); }
  // Nachname aus einem früheren Text gelernt: der Vorname davor wurde nicht mehr erkannt („Herrn Klaus ⟦NAME-11⟧“).
  const frueher = maskieren(p, "Herrn Mara Testfeld\nGruß Mara", { personen: [], stellen: [] }, { "⟦NAME-11⟧": "Testfeld" });
  t("Vorname vor gelerntem Nachnamen", !frueher.text.includes("Mara") && frueher.text.includes("⟦NAME-11⟧"), frueher.text.replace(/\n/g, " / "));
  // Steuer-ID mit Feldwort, auch ohne stimmende Prüfziffer (Lesefehler, erfundene Bescheinigung) – ohne Feldwort weiter nur mit Prüfziffer
  const lst = maskieren(p, "Lohnsteuerbescheinigung 2025\nIdentifikationsnummer 12 345 678 901\nSteuer-ID: 98765432109\nAuftrag 12345678901", { personen: [], stellen: [] });
  t("Steuer-ID mit Feldwort (ohne Prüfziffer)", !lst.text.includes("12 345 678 901") && !lst.text.includes("98765432109") && lst.text.includes("Auftrag 12345678901") && /⟦STEUERID-\d+⟧/.test(lst.text), lst.text.replace(/\n/g, " / "));
  const nicht = maskieren(p, "Nach § 37 SGB V 12 Wochen, KW 12, DIN EN 1234, Kfz-Steuer 2026. Die Haus über Nacht. Frau Sonnig grüßt.", { personen: [], stellen: [], nieVerdecken: ["Frau Sonnig"] });
  t("Keine Fehlalarme", !/KENNZEICHEN|ADRESSE/.test(nicht.text) && nicht.text.includes("Haus über") && nicht.text.includes("Sonnig"), nicht.text);
  const gemein = maskieren(p, "Laborwerte vom 23.10.2026. Alle Werte im Referenzbereich, Rabatt auf alle Sofas. Post an mara.testfeld@example.org, Frau Mara Testfeld.", { personen: [], stellen: [] });
  t("Allerweltswort wird kein Namensteil", gemein.text.includes("auf alle Sofas") && !gemein.text.includes("Testfeld") && !Object.values(gemein.map).some((v) => /^(?:alle|Alle|Werte)$/.test(v)), gemein.text);
  const unsichText = "Ihr Versicherungsschein Hausrat am 03.12.2026. Anbei Ihren Versicherungsschein, Frau Lea Testfeld.";
  const unsich = maskieren(p, unsichText, { personen: [], stellen: [] });
  const unsich2 = maskieren(p, unsichText, { personen: [], stellen: [] }, unsich.map); // zweiter Durchgang mit gemerkter Zuordnung
  t("Unsichere Zwei-Wort-Namen werden nicht zerlegt", [unsich, unsich2].every((r) => r.text.includes("Ihren Versicherungsschein,") && !r.text.includes("Testfeld")), unsich2.text);
  t("Leck: nur als Wort, auch gebeugt", leckSuchen("Die Annahme liegt vor.", { "⟦NAME-1⟧": "Anna" }) === null && leckSuchen("Brief an Mara Testfelds Bank", { "⟦NAME-1⟧": "Mara Testfeld" }) === "Mara Testfeld" && leckSuchen("Gruß Anna", { "⟦NAME-1⟧": "Anna" }) === "Anna", "„Annahme“ ist kein Leck, „Testfelds“ schon");
  // Enge Maske (Klaus 01.12.2026): nur Angaben zu Personen; Bereiche, Titel, Betreff, Firmen und Behörden bleiben lesbar.
  const engText = "Bereiche: Arzt Befund / Nebenkosten Reparatur · Energie Versorgung\nTitel: Nebenkostenabrechnung Hausverwaltung 2025\nAbsender: Hausverwaltung Beispiel GmbH, Finanzamt Musterstadt\nBetreff: Termin Belegeinsicht Dezember\nMieterin: Mara Testfeld, Lindenweg 12, 12345 Musterstadt\nNachzahlung 184,20 € bis 15.12.2026, Rückruf 0170 1234567.";
  const eng = maskieren(p, engText, { personen: ["Mara Testfeld"], stellen: [] });
  const engBleibt = ["Arzt Befund", "Nebenkosten Reparatur", "Energie Versorgung", "Nebenkostenabrechnung Hausverwaltung 2025", "Hausverwaltung Beispiel GmbH", "Finanzamt Musterstadt", "Termin Belegeinsicht Dezember", "184,20 €", "15.12.2026"].filter((x) => !eng.text.includes(x));
  const engWeg = ["Mara", "Testfeld", "Lindenweg 12", "0170 1234567"].filter((x) => eng.text.includes(x));
  t("Enge Maske: Bereiche, Titel, Betreff, Firma, Behörde bleiben lesbar", engBleibt.length === 0, engBleibt.length ? `verdeckt: ${engBleibt.join(", ")}` : "neun Angaben lesbar");
  t("Enge Maske: Person, Anschrift, Telefon bleiben verdeckt", engWeg.length === 0 && eng.leck === null, engWeg.length ? `noch im Klartext: ${engWeg.join(", ")}` : eng.text.replace(/\n/g, " / "));
  const imTitel = maskieren(p, "Titel: Abrechnung Mara Testfeld 2025 · Testfeld Bau GmbH", { personen: ["Mara Testfeld"], stellen: [] });
  t("Enge Maske: im Titel und in einer Firma wird nur der bekannte Name verdeckt", !/Mara|Testfeld/.test(imTitel.text) && /Titel: Abrechnung ⟦[A-Z]+-\d+⟧ 2025/.test(imTitel.text) && imTitel.text.includes("Bau GmbH"), imTitel.text);
  const stelleName = maskieren(p, "Befund von Dr. med. Lena Vogel, Praxis am Markt.\nViele Grüße\nOle Brink\n\nGruß Tom Kiesel", { personen: [], stellen: [] });
  t("Enge Maske: Name nach Titel und unter der Grußformel wird verdeckt", !/Lena|Vogel|Ole|Brink|Tom|Kiesel/.test(stelleName.text) && stelleName.text.includes("Praxis am Markt"), stelleName.text.replace(/\n/g, " / "));
  // 2.28.136: mit gebräuchlichem Vornamen wird er verdeckt; die Grenze bleibt nur bei Vornamen, die die Liste nicht kennt.
  const fremd = maskieren(p, "Gespräch mit Jonas Kiefer am 03.11.2026 wegen der Heizung.", { personen: [], stellen: [] });
  t("Enge Maske: Name ohne Anrede mit gebräuchlichem Vornamen wird verdeckt", !/Jonas|Kiefer/.test(fremd.text) && fremd.text.includes("wegen der Heizung") && fremd.unsicher.length === 0, fremd.text);
  const selten = maskieren(p, "Gespräch mit Jorin Kiefer am 03.11.2026 wegen der Heizung.", { personen: [], stellen: [] });
  t("Enge Maske: seltener Vorname ohne Anrede bleibt lesbar und wird als „möglich“ gemeldet (benannte Grenze)", selten.text.includes("Jorin Kiefer") && selten.moeglich.includes("Jorin Kiefer") && selten.unsicher.length === 0, `möglich: ${selten.moeglich.join(", ")}`);
  // Ohne Akte-Profil (Datei-Organizer, Befund 10.12.2026): Namen nach Grußformel mit Komma, Empfängerzeile „An:“, Vertragsparteien
  // „zwischen … und …“ – vorher blieben sie lesbar (nur „möglich“). Erfundene Briefe; Firmen mit Rechtsform und Stellen bleiben lesbar.
  { const briefe = [
      "Sehr geehrte Damen und Herren,\nanbei die Abrechnung 2025, Nachzahlung 184,20 € bis 15.12.2026.\nMit freundlichen Grüßen Ole Brink, Hausverwaltung Pustelblume GmbH, Werkstraße 1",
      "An: Mara Testfeld, Lindenweg 12\nBetreff: Kündigung zum 31.01.2027\nViele Grüße Jens Holt; Stadtwerke Nordheim",
      "Mietvertrag zwischen Ole Brink und Mara Testfeld über die Wohnung im 2. OG.\nVereinbarung zwischen Herrn Jens Holt und Frau Ina Morr vom 03.11.2026.",
      "z. Hd.: Ina Morr\nGruß Tilo Saathoff.",
      "Liebe Kora Lindqvist,\nder Beitrag wird eingezogen.\nHallo Herr Bent Okafor!\nSehr geehrte Damen und Herren,",
    ];
    const namen = ["Ole", "Brink", "Mara", "Testfeld", "Jens", "Holt", "Ina", "Morr", "Tilo", "Saathoff", "Kora", "Lindqvist", "Bent", "Okafor"];
    const leer = { personen: [], stellen: [] };
    const aus = briefe.map((b) => maskieren(p, b, leer));
    const offen = namen.filter((n) => aus.some((r) => new RegExp(`(?<![\\p{L}])${n}(?![\\p{L}])`, "u").test(r.text)));
    t("Ohne Profil: Grußformel mit Komma, Anrede („Liebe …,“), „An:“, „zwischen … und …“ – kein Name bleibt lesbar", offen.length === 0 && aus.every((r) => r.leck === null), offen.length ? `noch im Klartext: ${offen.join(", ")}` : aus.map((r) => r.text.split("\n").slice(1).join(" / ")).join(" ‖ "));
    const bleib = ["Hausverwaltung Pustelblume GmbH", "Stadtwerke Nordheim", "184,20 €", "15.12.2026", "31.01.2027", "03.11.2026", "Mietvertrag zwischen", "Vereinbarung zwischen"].filter((x) => !aus.some((r) => r.text.includes(x)));
    t("Ohne Profil: Firmen, Beträge, Daten bleiben lesbar", bleib.length === 0, bleib.length ? `verdeckt: ${bleib.join(", ")}` : "Firma, Stelle, Beträge, Daten lesbar");
    const firmen = maskieren(p, "Vertrag zwischen Stadtwerke Nordheim und Mara Testfeld. Vertrag zwischen Hausverwaltung Pustelblume und Ilva Sandmoor. Vertrag zwischen Kiel Holz GmbH und Tore Wiek.\nMit freundlichen Grüßen Ole Brink GmbH, Werkstraße 1\nMit freundlichen Grüßen Ihre Stadtwerke Nordheim, Kundenservice", leer);
    const fBleibt = ["Stadtwerke Nordheim und", "Hausverwaltung Pustelblume und", "Kiel Holz GmbH", "Ole Brink GmbH", "Ihre Stadtwerke Nordheim", "Hausverwaltung"].filter((x) => !firmen.text.includes(x));
    const fWeg = ["Mara", "Testfeld", "Ilva", "Sandmoor", "Tore", "Wiek"].filter((x) => firmen.text.includes(x));
    t("Ohne Profil: Firma/Stelle als Vertragspartei oder mit Rechtsform nach dem Gruß bleibt lesbar", !fBleibt.length && !fWeg.length, fBleibt.length ? `verdeckt: ${fBleibt.join(", ")}` : fWeg.length ? `noch im Klartext: ${fWeg.join(", ")}` : firmen.text.replace(/\n/g, " / ")); }
  t("Umlaute der Texterkennung", ocrUmlauteZusammen("M ä rchenweg14, Ä rmelweg 4b, Haus über") === "Märchenweg14, Ärmelweg 4b, Haus über", ocrUmlauteZusammen("M ä rchenweg14, Ä rmelweg 4b"));
  // ── 2.28.123 Härtung (HS4/DO: Lecks aus einem echten Organizer-Auftrag) – nur erfundene Angaben; je Fall die Gegenprobe alter Stand ──
  {
    const leer: MaskeProfil = { personen: [], stellen: [] };
    const faelle: Array<{ was: string; text: string; profil: MaskeProfil; weg: string[]; map?: Record<string, string> }> = [
      { was: "NACHNAME, Vorname in GROSS", text: "Lohnsteuerbescheinigung 2025\nMUSTERMANN, Erika\nLindenweg 3\n24103 Kiel", profil: leer, weg: ["MUSTERMANN", "Erika"] },
      { was: "Formularfeld, Wert in der nächsten Zeile („01: Name“)", text: "01: Name\nWOLKENSTEIN\n02: Vorname\nIlka\n05: Geburtsort\nBeispielstadt", profil: leer, weg: ["WOLKENSTEIN", "Ilka", "Beispielstadt"] },
      { was: "Felder in einer Zeile, Geburtsdatum TT.MM.JJ und Geburtsort", text: "Name: Sandmoor  Vorname: Tore  geb. 12.03.61 in Musterdorf", profil: leer, weg: ["Sandmoor", "Tore", "12.03.61", "Musterdorf"] },
      { was: "Konto und BLZ", text: "Überweisung auf Konto-Nr. 1234567, BLZ 210 501 70, Sparkasse", profil: leer, weg: ["1234567", "210 501 70"] },
      { was: "IBAN mit Leerzeichen und Lesefehler", text: "IBAN: DE12 3456 789O 1234 5678 90", profil: leer, weg: ["DE12", "5678 90"] },
      { was: "alte Straßen (GROSS, ohne Straßenwort)", text: "früher wohnhaft Am Markt 5, 24937 Flensburg; davor HAUPTSTR. 12", profil: leer, weg: ["Am Markt 5", "HAUPTSTR. 12"] },
      { was: "nummerierte Felder ohne Feldwort („01:“ … „05:“)", text: "Mitteilung Steuer-Identifikationsnummer\n01: BRINKHOLM\n02: 15.08.1972\n05: Jesper\n06: 1234 Abschlag", profil: leer, weg: ["BRINKHOLM", "Jesper"] },
      { was: "Ort direkt hinter dem Geburtsdatum, Straße mit „E1“", text: "Geburtsdatum: 03.04.58 Musterhausen\nAnschrift Lindenweg E1, 24103 Kiel", profil: leer, weg: ["03.04.58", "Musterhausen", "Lindenweg E1"] },
      { was: "Konto/Bankleitzahl mit Leerzeichen vor dem Doppelpunkt", text: "Kontonummer : 1600123456\nBankleitzahl : 250 501 80", profil: leer, weg: ["1600123456", "250 501 80"] },
      { was: "Teil eines im selben Auftrag schon verdeckten Namens (anderer Text)", text: "Rückfrage zu BRINKHOLMS Antrag, Jesper ruft an.", profil: leer, weg: ["BRINKHOLM", "Jesper"], map: { "⟦NAME-1⟧": "Jesper Brinkholm" } },
      { was: "Versicherungsnummer mit Geburtsdatum und -ort dahinter (Lohnabrechnung)", text: "Versicherungsnummer 00 120368 M 000 08.11.68 Beispielhausen\nBrutto 3.000,00", profil: leer, weg: ["120368", "08.11.68", "Beispielhausen"] },
      { was: "Straßenname allein, nachdem die Anschrift erkannt ist", text: "Lindenweg E1\nfrüher:\nLindenweg\nWeg 30", profil: leer, weg: ["Lindenweg"] },
      { was: "Name aus der Akte in GROSS und mit Lesefehler", text: "WENDHAUS, OLE\nOle VVendhaus, Birkenweg 3", profil: { personen: ["Ole Wendhaus"], stellen: [] }, weg: ["WENDHAUS", "OLE", "VVendhaus"] },
    ];
    const alt = (globalThis as { __maskeHaertungAus?: boolean });
    for (const f of faelle) {
      const r = maskieren(p, f.text, f.profil, { ...(f.map || {}) });
      const noch = f.weg.filter((w) => r.text.toLowerCase().includes(w.toLowerCase()));
      alt.__maskeHaertungAus = true; const g = maskieren(p, f.text, f.profil, { ...(f.map || {}) }); delete alt.__maskeHaertungAus;
      const gNoch = f.weg.filter((w) => g.text.toLowerCase().includes(w.toLowerCase()));
      t(`Härtung: ${f.was}`, noch.length === 0 && r.leck === null && gNoch.length > 0, noch.length ? `noch im Klartext: ${noch.join(", ")}` : `verdeckt; Gegenprobe alter Stand: ${gNoch.join(", ")} lesbar`);
    }
    const bleibt = maskieren(p, "Name des Arbeitgebers: Stadtwerke Beispielstadt GmbH\nKiel, den 12.03.2026\nIm Jahr 2020 fällig: 412,50 € bis 30.12.2026. Kontoauszug folgt.", leer);
    t("Härtung: Firma, Ort mit Datum, Jahr, Betrag und Frist bleiben lesbar", ["Stadtwerke Beispielstadt GmbH", "Kiel, den 12.03.2026", "Im Jahr 2020", "412,50 €", "30.12.2026", "Kontoauszug"].every((w) => bleibt.text.includes(w)), bleibt.text.replace(/\n/g, " / "));
    // Wächter: ein Namensteil der Akte, den kein Muster fängt („Wendhaus-Stiftung“ in GROSS ohne Komma), blockiert das Hinausgehen.
    const w = leckAusProfil("Spende an WENDHAUSSTIFTUNG und WENDHAUS e.V.", { personen: ["Ole Wendhaus"], stellen: [] });
    t("Härtung: Leck-Wächter aus der Akte (ohne Groß-/Kleinschreibung)", w === "Wendhaus" && leckAusProfil("Spende an ⟦NAME-1⟧ e.V.", { personen: ["Ole Wendhaus"], stellen: [] }) === null, String(w));
  }
  // ── 2.28.123 zweite Härtung (unabhängige Prüfung, HS4): Rückschritte 8/9 und Lücken 7 – erfunden; Gegenprobe Stand #413 (__maske2Aus) ──
  {
    const leer: MaskeProfil = { personen: [], stellen: [] }, tore: MaskeProfil = { personen: ["Tore Sandmoor"], stellen: [] };
    const faelle: Array<{ was: string; text: string; profil: MaskeProfil; weg: string[]; bleibt: string[]; ohneGegenprobe?: boolean }> = [
      { was: "BZSt: Beschriftung hinter „0n:“ ist kein Name, Wert in der Folgezeile", text: "01: Familienname\nDISTELKAMP\n02: Frühere Namen\n\n03: Doktorgrad\n\n04: Vorname\nTore\n05: Geschlecht\nmännlich", profil: leer, weg: ["DISTELKAMP", "Tore"], bleibt: ["Frühere Namen", "Doktorgrad", "Geschlecht"] },
      { was: "Tabellenkopf: Werte der Reihe nach unter den Beschriftungen", text: "Name\nVorname\nGeburtsdatum\nGeburtsort\nSandmoor\nTore\n12.03.1961\nBeispielhausen", profil: leer, weg: ["Sandmoor", "Tore", "12.03.1961", "Beispielhausen"], bleibt: ["Name", "Vorname", "Geburtsdatum", "Geburtsort"] },
      { was: "Kleingeschriebenes ist nie ein Name („wie oben“, „ja“)", text: "Name: wie oben\nKind: ja\nWie oben beschrieben, ja.", profil: leer, weg: [], bleibt: ["wie oben", "Wie oben beschrieben, ja", "Kind: ja"] },
      { was: "Leck-Wächter: „ernst“ klein ist kein Leck zu „Ernst Lange“", text: "Ihr Anliegen ist uns ernst und wichtig.", profil: { personen: ["Ernst Lange"], stellen: [] }, weg: [], bleibt: ["ernst und wichtig"] },
      { was: "Anschriftblock: Zeile mit Hausnummer über „PLZ Ort“ ist die Straße", text: "Herrn\nTore Sandmoor\nLerchenstieg 14\n24999 Beispielhausen", profil: leer, weg: ["Tore", "Sandmoor", "Lerchenstieg 14"], bleibt: [] },
      { was: "Feld „Straße, Hausnummer“", text: "Straße, Hausnummer: Lerchenstieg 14", profil: leer, weg: ["Lerchenstieg 14"], bleibt: [], ohneGegenprobe: true },
      { was: "GROSS nach „Herrn“ und „für“", text: "Herrn TORE SANDMOOR\nAuszahlung für KALLE DISTELKAMP", profil: leer, weg: ["TORE", "SANDMOOR", "KALLE", "DISTELKAMP"], bleibt: [] },
      { was: "Feld ohne Doppelpunkt, Titel nach „Herrn“", text: "Name, Vorname Sandmoor, Tore\nArbeitnehmer Kalle Distelkamp\nHerrn Amtsrat\nWendhaus", profil: leer, weg: ["Sandmoor", "Tore", "Kalle", "Distelkamp", "Wendhaus"], bleibt: ["Name, Vorname", "Arbeitnehmer", "Amtsrat"] },
      { was: "Lesefehler, Trennstrich, gesperrte Schrift (Name aus der Akte)", text: "SANDM00R · S a n d m o o r · Sand-\nmoor · Sandrnoor", profil: tore, weg: ["SANDM00R", "S a n d m o o r", "Sand-\nmoor", "Sandrnoor"], bleibt: [] },
      { was: "Geburt: Tag und Ort, Monatsname, „*“, „Geb.Dat. 120361“, „geb. Name“", text: "Tag und Ort der Geburt\n12.03.1961 Beispielhausen\ngeboren am 3. April 1958 in Musterdorf\n*12.03.1961\nGeb.Dat. 120361\ngeb. Distelkamp", profil: leer, weg: ["12.03.1961", "Beispielhausen", "3. April 1958", "Musterdorf", "120361", "Distelkamp"], bleibt: ["Tag und Ort der Geburt"] },
      { was: "Arzt: Titel in GROSS, „Dres. A und B“, „Arzt:/Ärztin:“", text: "Überweisung von DR. MED. ENNO DISTELKAMP, Facharzt\nGemeinschaftspraxis Dres. Rabenhorst und Quittenbach\nArzt: Brinkholm\nÄrztin: Wiebke Sandmoor", profil: leer, weg: ["ENNO", "DISTELKAMP", "Rabenhorst", "Quittenbach", "Brinkholm", "Wiebke", "Sandmoor"], bleibt: ["Facharzt", "Gemeinschaftspraxis", "Arzt:", "Ärztin:"] },
      { was: "BZSt-Schreiben: „0n: Beschriftung“ mit Wert darunter, fremde Beschriftung bleibt", text: "01: Familienname\nQUITTENBAUM\n02: Frühere Namen\nDISTELKAMP\n05: Ordensname/Künstlername\n09: Zuständige Finanzbehörden\nBeispielstadt", profil: leer, weg: ["QUITTENBAUM", "DISTELKAMP"], bleibt: ["Frühere Namen", "Zuständige Finanzbehörden", "Beispielstadt"] },
      { was: "Familie im Lebenslauf: „verheiratet mit …“, „Enno, geb. 1982“; „Sachbearbeiterin Lohnbuchhaltung“ bleibt", text: "Name: Ilka Wolkenstein\nverheiratet mit Tjark Wolkenstein, zwei Kinder (Enno, geb. 1982, und Friedlinde, geb. 1985)\n1980 – 1995 Sachbearbeiterin Lohnbuchhaltung", profil: leer, weg: ["Ilka", "Tjark", "Enno", "Friedlinde"], bleibt: ["Lohnbuchhaltung"] },
      { was: "„Verordnung Physiotherapie“ ist kein Name", text: "Verordnung Physiotherapie\n6x Krankengymnastik", profil: leer, weg: [], bleibt: ["Verordnung Physiotherapie"], ohneGegenprobe: true },
      { was: "Nummern mit Feldwort trotz Prüfziffer, Konto-Tabelle, IBAN mit O, Tel. (…)", text: "ID-Nr. 12 345 678 901\nVers.-Nr. 12 120361 S 004\nBankverbindung: 1234567\nBLZ Konto\n210 501 70 7654321\nDE89 37O4 0044 0532 O130 00\nTel. (04321) 123456", profil: leer, weg: ["12 345 678 901", "120361", "1234567", "7654321", "37O4", "O130", "123456"], bleibt: ["BLZ Konto"] },
    ];
    const alt = globalThis as { __maske2Aus?: boolean };
    for (const f of faelle) {
      const r = maskieren(p, f.text, f.profil); const x = r.text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, "");
      const noch = f.weg.filter((w) => x.toLowerCase().includes(w.toLowerCase())), zuViel = f.bleibt.filter((w) => !x.includes(w));
      alt.__maske2Aus = true; const g = maskieren(p, f.text, f.profil).text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, ""); delete alt.__maske2Aus;
      const gRot = f.weg.some((w) => g.toLowerCase().includes(w.toLowerCase())) || f.bleibt.some((w) => !g.includes(w)) || (f.profil.personen[0] === "Ernst Lange");
      t(`Härtung 2: ${f.was}`, !noch.length && !zuViel.length && r.leck === null && (f.ohneGegenprobe || gRot), noch.length || zuViel.length ? `noch: ${noch.join(", ")} · zu viel: ${zuViel.join(", ")} · leck: ${r.leck}` : f.ohneGegenprobe ? "verdeckt" : "verdeckt; Gegenprobe Stand #413 rot");
    }
    alt.__maske2Aus = true; const lAlt = leckAusProfil("Ihr Anliegen ist uns ernst.", { personen: ["Ernst Lange"], stellen: [] }); delete alt.__maske2Aus;
    t("Härtung 2: Wächter ohne Fehlalarm bei Kleinschreibung, GROSS bleibt Leck", leckAusProfil("Ihr Anliegen ist uns ernst.", { personen: ["Ernst Lange"], stellen: [] }) === null && leckAusProfil("Zahlung an ERNST LANGE", { personen: ["Ernst Lange"], stellen: [] }) !== null && lAlt === "Ernst", `alt: ${lAlt}`);
  }
  // ── 2.28.123 Runde 3 (Prüfung Runde 2: die Maske verdeckte zu viel) – erfunden; Gegenprobe Stand c36510b (__maske3Aus) ──
  {
    const leer: MaskeProfil = { personen: [], stellen: [] };
    const faelle: Array<{ was: string; text: string; profil: MaskeProfil; weg: string[]; bleibt: string[]; ohneGegenprobe?: boolean }> = [
      { was: "H1 Beschriftung, Leerraum, Wert in einer Zeile", text: "Name    Sandmoor\nVorname   Tore\nGeburtsdatum  12.03.1961\nArbeitnehmer   Kalle Distelkamp\nSteuerklasse 3\nDie Steuerklasse wurde geändert.", profil: leer, weg: ["Sandmoor", "Tore", "Kalle", "Distelkamp"], bleibt: ["Geburtsdatum", "Steuerklasse 3", "Die Steuerklasse"] },
      { was: "H2 Formwörter sind keine Namen", text: "Steuerpflichtiger Arbeitslohn   48.312,40\nVersicherte Personen\nKontoinhaber\nKreditinstitut\nName\nBeruf\nArbeitgeber\nAngaben zur Person\nsteuerpflichtiger Erwerb 12.000", profil: leer, weg: [], bleibt: ["Arbeitslohn", "Personen", "Kreditinstitut", "Beruf", "Arbeitgeber", "Angaben zur Person", "Erwerb"] },
      { was: "M1 nur das Paar vor dem bekannten Nachnamen", text: "Name: Ilka Wolkenstein\nIhr Hausarzt Wolkenstein, verheiratet mit Tjark Wolkenstein.\nDer Hausarzt hat die Akte.", profil: leer, weg: ["Ilka", "Tjark"], bleibt: ["Der Hausarzt hat die Akte"] },
      { was: "M2 „für“ + GROSS, „geb.“ + Fachwort, Datum in der Zukunft", text: "Abrechnung für MONAT MÄRZ\nAnmeldung für LOHNSTEUER ANMELDUNG\nZinsbindung geb. Sollzins 3,1 %\n*01.01.2099 Änderung der Bedingungen", profil: leer, weg: [], bleibt: ["MONAT MÄRZ", "LOHNSTEUER ANMELDUNG", "Sollzins", "01.01.2099"] },
      { was: "M3 Hauptwort mit Artikel, „Kleines“ ist nicht „Klein“", text: "Kleines Blutbild unauffällig. Der Bauer liefert Milch.", profil: { personen: ["Rosa Klein", "Klaus Bauer"], stellen: [] }, weg: [], bleibt: ["Kleines Blutbild"], ohneGegenprobe: true }, // „Der Bauer liefert“: seit Runde 4 (N1) verdeckt – Familien-/Berufsname, im Zweifel verdecken
      { was: "Niedrig: Dipl.-Med., …praxis, Apotheke mit Namen", text: "Dipl.-Med. Wiebke Sandmoor\nZahnarztpraxis Rabenhorst\nApotheke Quittenbach", profil: leer, weg: ["Wiebke", "Sandmoor", "Rabenhorst", "Quittenbach"], bleibt: ["Zahnarztpraxis", "Apotheke"] },
      { was: "Übersicht (HS4): GROSS-Name unter Formularkopf, Versicherungsnehmer; Überschriften bleiben", text: "LOHNSTEUERKARTE 1988\nDISTELKAMP JOOST\nSteuerklasse III\nVersicherungsnehmer: Jonte Möwenfeld\nLETZTE MAHNUNG\nBITTE BEACHTEN\nWICHTIGE INFORMATION", profil: leer, weg: ["DISTELKAMP", "JOOST", "Jonte", "Möwenfeld"], bleibt: ["LOHNSTEUERKARTE 1988", "Steuerklasse III", "Versicherungsnehmer:", "LETZTE MAHNUNG", "BITTE BEACHTEN", "WICHTIGE INFORMATION"] },
    ];
    const alt = globalThis as { __maske3Aus?: boolean };
    for (const f of faelle) {
      const x = maskieren(p, f.text, f.profil).text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, "");
      const noch = f.weg.filter((w) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "u").test(x)), zuViel = f.bleibt.filter((w) => !x.includes(w));
      alt.__maske3Aus = true; const g = maskieren(p, f.text, f.profil).text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, ""); delete alt.__maske3Aus;
      const gRot = f.ohneGegenprobe || f.weg.some((w) => new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "u").test(g)) || f.bleibt.some((w) => !g.includes(w));
      t(`Runde 3: ${f.was}`, !noch.length && !zuViel.length && gRot, noch.length || zuViel.length ? `noch: ${noch.join(", ")} · zu viel: ${zuViel.join(", ")}` : "richtig; Gegenprobe Stand c36510b rot");
    }
    // Fachwort-Probe des Organizers (15 Prüfungen, erfunden): zwei Briefe in EINEM Auftrag (gemeinsame Zuordnung), ohne und mit Profil.
    {
      const d1 = "Ausdruck der elektronischen Lohnsteuerbescheinigung für 2023\nWerbetechnik Sonnenschein GmbH, Industriestraße 4, 12345 Beispielstadt\nHerrn Jonas Feldmark\nAhornweg 7\n54321 Probehausen\nDauer des Dienstverhältnisses 01.01.-31.12.\nSteuerklasse Faktor\nKinderfreibeträge 1,0\nKirchensteuermerkmale rk\nBruttoarbeitslohn einschl. Sachbezüge 38.400,00\nEinbehaltene Lohnsteuer 4.812,00\nEinbehaltener Solidaritätszuschlag 0,00\nEinbehaltene Kirchensteuer des Arbeitnehmers 385,00\nArbeitslohn Steuerklasse\nArbeitgeberanteil zur Rentenversicherung 3.571,20\nFinanzamt Beispielstadt Mitte\nIdentifikationsnummer 12 345 678 901";
      const d2 = "Kunstwerk Werbetechnik GmbH\nEntgeltabrechnung November 2026\nHerrn Jonas Feldmark\nPersonalnummer 0815\nGesamtbrutto 3.210,00\nSteuerrechtliche Abzüge Lohnsteuer 312,00\nSozialversicherung Arbeitnehmer 588,10\nAuszahlungsbetrag 2.309,90\nMit freundlichen Grüßen Greta Holmquist, Personalabteilung";
      const lesbarF = ["Steuerklasse", "Kinderfreibeträge", "Lohnsteuer", "Kirchensteuer", "Arbeitslohn", "Solidaritätszuschlag", "Einbehaltene Lohnsteuer", "Arbeitgeberanteil zur Rentenversicherung", "Entgeltabrechnung", "Gesamtbrutto", "Sozialversicherung", "Werbetechnik Sonnenschein GmbH", "Kunstwerk Werbetechnik GmbH"];
      const wegF = ["Jonas", "Feldmark", "Ahornweg 7", "Industriestraße 4", "12 345 678 901", "Greta Holmquist", "Holmquist"];
      const personenF = new Set(["Jonas Feldmark", "Greta Holmquist", "Feldmark", "Holmquist", "Jonas", "Greta"]);
      const wortIn = (x: string, w: string) => new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(x);
      const fehler: string[] = [];
      for (const prof of [leer, { personen: ["Jonas Feldmark"], stellen: [] }]) {
        const a1 = maskieren(p, d1, prof, {}), a2 = maskieren(p, d2, prof, a1.map), x = `${a1.text}\n${a2.text}`;
        for (const w of lesbarF) if (!wortIn(x, w)) fehler.push(`verdeckt: ${w}`);
        if (wegF.some((w) => x.includes(w))) fehler.push(`lesbar: ${wegF.filter((w) => x.includes(w)).join(", ")}`);
        const fremd = Object.entries(a2.map).filter(([k, v]) => /^⟦NAME-\d+⟧$/.test(k) && !personenF.has(v)).map(([, v]) => v);
        if (fremd.length) fehler.push(`⟦NAME⟧ für: ${fremd.join(", ")}`);
      }
      // Klassen: Eigenschaftswort + Fachwort lesbar, Name nach Rollenwort verdeckt
      const kl = maskieren(p, "Allgemeine Mietbedingungen gelten. Private Unfallversicherung kündigen. Neuer Tarifplan ab Januar.\nSteuerpflichtiger Jonte Wiekhoff\nPflegebedürftige Alma Quellmann", leer).text;
      for (const w of ["Allgemeine Mietbedingungen", "Private Unfallversicherung", "Neuer Tarifplan"]) if (!kl.includes(w)) fehler.push(`verdeckt: ${w}`);
      for (const w of ["Wiekhoff", "Alma", "Quellmann"]) if (kl.includes(w)) fehler.push(`lesbar: ${w}`);
      t("Fachwort-Probe des Organizers: 13 Fachwörter/Firmen lesbar, 7 Angaben verdeckt, ⟦NAME⟧ nur für Personen (ohne/mit Profil); Rollenwort + Name verdeckt", fehler.length === 0, fehler.length ? fehler.join(" · ") : "15 Prüfungen ×2 grün");
    }
    // Bindestrich-Wörter (HS4/Klaus 17.12.): „Frau Müller“ verdeckt, „Müller-Thurgau“/„Müller-Milch“ lesbar, auch für die Leck-Prüfung;
    // ein Doppelname „Müller-Lüdenscheidt“ bleibt im Zweifel verdeckt (benannte Grenze: nur die feste Liste FESTE_BEGRIFFE).
    {
      const mt = "Frau Müller trinkt gern Müller-Thurgau und Müller-Milch.\nAuch Frau Müller-Lüdenscheidt kommt. Gruß, Frau Müller";
      const fehler: string[] = [];
      for (const prof of [leer, { personen: ["Erika Müller"], stellen: [] }]) {
        const r = maskieren(p, mt, prof);
        if (!r.text.includes("Müller-Thurgau") || !r.text.includes("Müller-Milch")) fehler.push("Wein/Milch verdeckt");
        if (/Frau Müller(?![-\p{L}])/u.test(r.text) || /(?<![\p{L}])Müller-Lüdenscheidt/u.test(r.text)) fehler.push("Frau Müller lesbar");
        if (r.leck) fehler.push(`Leck gemeldet: ${r.leck}`);
        if (leckAusProfil(r.text, prof)) fehler.push("Leck-Prüfung vor dem Senden schlägt an");
      }
      const alt = globalThis as { __festeBegriffeAus?: boolean }; alt.__festeBegriffeAus = true;
      const g = maskieren(p, mt, leer).text; delete alt.__festeBegriffeAus;
      t("Bindestrich: „Frau Müller“ verdeckt, Müller-Thurgau und Müller-Milch lesbar (ohne/mit Profil, keine Leck-Meldung), Doppelname verdeckt", fehler.length === 0 && !g.includes("Müller-Thurgau"), fehler.length ? fehler.join(" · ") : `richtig; Gegenprobe ohne Liste: ${g.split("\n")[1]}`);
    }
    // Runde 3 der Prüfung (HS4 17.12.): nach der STELLE entscheiden. Starker Zusammenhang (Feld mit Doppelpunkt, Herr/Frau/Herrn, „, geb.“)
    // verdeckt immer, das Allerweltswort aber nur dort; Beschriftung + EIN großes Wort ohne Doppelpunkt ist ein Name (Gegenprobe Stand 65279e1).
    {
      const wort4 = (x: string, w: string) => new RegExp(`(?<![\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "u").test(x);
      const f4: Array<[string, MaskeProfil, string[], string[]]> = [
        ["Name: Neuhaus\nVorname: Tore", leer, ["Neuhaus", "Tore"], []],
        ["Kontoinhaber: Malte Hartung\nIBAN folgt", leer, ["Malte", "Hartung"], []],
        ["Versicherter: Jesper Hornung", leer, ["Jesper", "Hornung"], []],
        ["Erika Sandmoor, geb. Neuhaus\nZinsbindung geb. Sollzins 3,1 %", leer, ["Erika", "Sandmoor", "Neuhaus"], ["Sollzins"]],
        ["Herrn TORE NEUHAUS\nLindenweg 4", leer, ["TORE", "NEUHAUS"], []],
        // Runde 6 (HS4, Angriffssatz): die Artikel-Ausnahme fällt nur weg, wenn das Wort in DERSELBEN Zeile nach Herr/Frau/Familie oder im
        // Namensfeld steht (sonst war ein Sachwort, das einmal fälschlich als Name galt, überall verdeckt)
        ["Name: Winter\nWir sehen uns im Winter wieder.", leer, ["Name: Winter"], ["im Winter"]],
        // R1 (Runde 7 Ergebnis): Berufsnamen stehen nicht mehr auf der festen Alltagsliste – „der Richter“ ist hier verdeckt
        ["Sehr geehrter Herr Malte Richter,\nder Richter hat entschieden.", leer, ["Malte", "Herr Malte Richter", "der Richter"], []],
        ["Liebe Wiebke Engel,\nein Engel kam vorbei.", { personen: ["Wiebke Engel"], stellen: [] }, ["Wiebke", "Wiebke Engel", "ein Engel"], []],
        ["Name Sandmoor\nVorname Tore", leer, ["Sandmoor", "Tore"], []],
        ["Arbeitnehmer Sandmoor\nKind Enno\nHausarzt Rabenhorst", leer, ["Sandmoor", "Enno", "Rabenhorst"], ["Arbeitnehmer", "Kind", "Hausarzt"]],
        ["Name Monat\nArbeitgeber Stadtwerke", leer, [], ["Monat", "Stadtwerke"]],
      ];
      const lauf4 = () => f4.flatMap(([text, prof, weg, bleibt]) => { const r = maskieren(p, text, prof); const x = r.text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, "");
        const noch = weg.filter((w) => wort4(x, w)), zuViel = bleibt.filter((w) => !x.includes(w));
        return noch.length || zuViel.length || r.leck || leckAusProfil(r.text, prof) ? [`${text.split("\n")[0]}: noch ${noch.join(",")} zu viel ${zuViel.join(",")} leck ${r.leck || leckAusProfil(r.text, prof) || "-"}`] : []; });
      // über zwei Texte desselben Auftrags: „Name: Winter“ in T1 → in T2 bleibt „Im Winter“ (Zeitwort aus einer ANDEREN Unterlage);
      // steht in T2 „Frau Winter“, ist es dort ein Name → dann auch „Im Winter“ verdeckt (N1)
      const t1 = maskieren(p, "Name: Winter", leer), t2 = maskieren(p, "Im Winter kommt der Bus.", leer, t1.map), t3 = maskieren(p, "Im Winter kommt Frau Winter vorbei.", leer, t1.map);
      const zwei = /Im Winter kommt der Bus/.test(t2.text) && !t2.leck && /Im ⟦NAME-1⟧ kommt Frau ⟦NAME-1⟧/.test(t3.text) ? [] : [`zwei Texte: ${t2.text.split("\n")[1]} | ${t3.text.split("\n")[1]} leck ${t2.leck}`];
      const e4 = [...lauf4(), ...zwei];
      const g4 = globalThis as { __maske4Aus?: boolean }; g4.__maske4Aus = true; const rot4 = lauf4().length; delete g4.__maske4Aus;
      t("Runde 3 der Prüfung: Stelle statt Wort (Feld, Anrede, „, geb.“), Allerweltswort nur dort, Beschriftung + ein Wort, über zwei Texte", e4.length === 0 && rot4 >= 6, e4.length ? e4.join(" · ") : `11 Fälle + zwei Texte richtig; Gegenprobe Stand 65279e1: ${rot4} rot`);
    }
    // HS4/DO 17.12. nachmittags: M6 – Allerweltsnamen aus ANDEREN Unterlagen desselben Auftrags nur im Namenszusammenhang; Aktenzeichen
    // nach dem Feldwort ganz und gleich; PLZ + Ort nur in einer Zeile (Gegenproben Stand 52a7d71 bzw. `__ortZeileAlt`).
    {
      const lauf5 = () => {
        const a1 = maskieren(p, "Lohnabrechnung\nHerrn Tim Sommer\nName: Winter, Vorname: Lisa\nKontoinhaber: Rosa Kurz\nAz.: 3 C 1234/25", leer);
        const a2 = maskieren(p, "Stadtwerke Beispielstadt GmbH\nIm Sommer sinkt der Abschlag. Sommer 2026: neuer Tarif.\nKurz gesagt: weniger zahlen. Im Winter steigt er.\nIn Sachen Az. 3 C 1234/25\nAktenzeichen 12 O 345/26, Ihr Zeichen: KD 2024 118833 vom 03.11.2026", leer, a1.map);
        const a3 = maskieren(p, "Im Sommer kommt Herr Sommer vom Kundenservice vorbei.", leer, a1.map); // Runde 6: dieselbe Zeile
        const x = a2.text;
        const fehler: string[] = [];
        for (const w of ["Im Sommer sinkt", "Sommer 2026", "Kurz gesagt", "Im Winter steigt", "vom 03.11.2026"]) if (!x.includes(w)) fehler.push(`verdeckt: ${w}`);
        // N1/Runde 6: steht „Herr Sommer“ in DERSELBEN Zeile, gibt es dort keine Ausnahme
        if (/Sommer/.test(a3.text)) fehler.push(`Sommer lesbar: ${a3.text.split("\n").slice(1).join(" / ")}`);
        for (const w of ["3 C 1234/25", "12 O 345/26", "KD 2024 118833"]) if (x.includes(w)) fehler.push(`lesbar: ${w}`);
        const az1 = Object.keys(a1.map).find((k) => a1.map[k] === "3 C 1234/25");
        if (!az1 || !/^⟦AKTENZEICHEN-\d+⟧$/.test(az1) || !x.includes(`Az. ${az1}`)) fehler.push(`Aktenzeichen nicht gleich: ${az1}`);
        if (a2.leck) fehler.push(`Leck gemeldet: ${a2.leck}`);
        return fehler;
      };
      const e5 = lauf5();
      const g5 = globalThis as { __maske5Aus?: boolean; __ortZeileAlt?: boolean }; g5.__maske5Aus = true; const rot5 = lauf5().length; delete g5.__maske5Aus;
      const ort = (alt: boolean) => { if (alt) g5.__ortZeileAlt = true; const r = maskieren(p, "Postfach 10 20, 24103/12345\nMitgliedsnummer A123456789", leer).text; delete g5.__ortZeileAlt; return r; };
      const ortNeu = ort(false), ortAlt = ort(true);
      const ortOk = /Mitgliedsnummer ⟦NUMMER-\d+⟧/.test(ortNeu) && !/⟦ORT-\d+⟧ ⟦NUMMER/.test(ortNeu) && /⟦ORT-\d+⟧ ⟦NUMMER/.test(ortAlt);
      t("M6 + Aktenzeichen + PLZ/Ort: „Im Sommer“, „Sommer 2026“, „Kurz gesagt“ lesbar, „Herr Sommer“ verdeckt; Aktenzeichen als ⟦AKTENZEICHEN-n⟧ gleich über Texte; PLZ frisst keine Folgezeile",
        e5.length === 0 && rot5 >= 3 && ortOk, e5.length || !ortOk ? `${e5.join(" · ")} ${ortOk ? "" : `PLZ: ${ortNeu.replace(/\n/g, " / ")}`}` : `richtig; Gegenprobe Stand 52a7d71: ${rot5} Fehler, PLZ alt: ${ortAlt.split("\n").slice(1).join(" / ")}`);
    }
    // HS4 A1/A2: Aktenzeichen nur das Zeichen (Termin, Frist, Betrag dahinter bleiben), PLZ + Ort höchstens drei große Wörter in einer Zeile,
    // Anschriftblock über den Zeilenumbruch nur mit Zeile „nur PLZ“ (Gegenprobe Stand 52a7d71 + altes PLZ-Muster).
    {
      const fa: Array<[string, string[], string[]]> = [
        ["Az.: 3 C 1234/25 Termin am 12.01.2027 um 10 Uhr", ["3 C 1234/25"], ["Termin am 12.01.2027"]],
        ["Kassenzeichen 4711-0815-22 Betrag 125,00 €", ["4711-0815-22"], ["Betrag 125,00 €"]],
        ["Gz. II-4 512/2026 Zahlung bis 15.02.2027", ["II-4 512/2026"], ["Zahlung bis 15.02.2027"]],
        ["Ihr Zeichen\nKD 2024 118833\nAz 1 Js 445/26 Sie werden geladen", ["KD 2024 118833", "1 Js 445/26"], ["Sie werden geladen"]],
        // Fälle des Organizers (DO #181): Datum direkt dahinter bleibt, ohne Zeichen bleibt alles, Wert in der Folgezeile
        ["Az. 3 C 1234/25 15.01.2027 fällig", ["3 C 1234/25"], ["15.01.2027 fällig"]],
        ["Ihr Zeichen, Ihre Nachricht vom 03.11.2026\nUnser Zeichen der Qualität", [], ["Ihr Zeichen, Ihre Nachricht vom 03.11.2026", "Unser Zeichen der Qualität"]],
        ["Aktenzeichen: 501 Js 4455/26, Termin am 12.02.2027", ["501 Js 4455/26"], ["Termin am 12.02.2027"]],
        ["Kassenzeichen SAN-2026-0412  Betrag 45,00 EUR", ["SAN-2026-0412"], ["Betrag 45,00 EUR"]],
        ["Geschäftszeichen\nIV-2-4711/26\nSehr geehrte", ["IV-2-4711/26"], ["Sehr geehrte"]],
        ["Rechnungsnummer 24999\nZahlbar bis 15.01.2027", [], ["Zahlbar bis"]],
        ["Jahresbrutto 38400 Euro laut Bescheinigung", [], ["38400 Euro laut"]],
        ["40210 Senf mittelscharf 1,99", [], ["40210 Senf mittelscharf"]],
        ["Wir liefern in 24999 Beispielhausen und Umgebung sowie nach Kiel.", ["24999 Beispielhausen"], ["und Umgebung sowie"]],
        ["Herrn\nTore Sandmoor\nLerchenstieg 14\n24999\nBeispielhausen", ["Lerchenstieg 14", "24999", "Beispielhausen"], []],
        ["Postfach 10 20, 60311 Frankfurt am Main, Tel. 069 123456", ["60311 Frankfurt am Main"], []],
      ];
      const laufA = () => fa.flatMap(([text, weg, bleibt]) => { const x = maskieren(p, text, leer).text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, "");
        const noch = weg.filter((w) => x.includes(w)), zuViel = bleibt.filter((w) => !x.includes(w)); return noch.length || zuViel.length ? [`${text.split("\n")[0]}: noch ${noch} zu viel ${zuViel}`] : []; });
      const eA = laufA();
      const gA = globalThis as { __maske5Aus?: boolean; __ortZeileAlt?: boolean }; gA.__maske5Aus = true; gA.__ortZeileAlt = true; const rotA = laufA().length; delete gA.__maske5Aus; delete gA.__ortZeileAlt;
      t("Aktenzeichen nur das Zeichen, PLZ + Ort eng (A1/A2): Termin/Frist/Betrag, Zahlen und kleine Wörter bleiben lesbar, Anschriftblock über den Zeilenumbruch", eA.length === 0 && rotA >= 6, eA.length ? eA.join(" · ") : `${fa.length} Fälle richtig (davon 5 des Organizers); Gegenprobe: ${rotA} falsch`);
    }
    // Runde 4 der Prüfung (HS4 17.12.): im Zweifel verdecken. N1 Familien-/Berufsnamen aus anderen Unterlagen nie als gewöhnliches Wort,
    // N2 Profilnamen in Mail/Datei/Webadresse, N3 Leck-Prüfung ohne Groß/Klein für ganze Namen/Anschriften/Nummern, N4 PLZ + Ort vor „ - “,
    // „ · “, „|“, „(“ und nie Zahl + Einheit, „Datum“ nie als Wert (Gegenprobe Stand df5ce89).
    {
      const r4 = () => {
        const fehler: string[] = [];
        const a1 = maskieren(p, "Herrn Klaus Müller\nKontoinhaber: Petra Schmidt\nName: Richter\nVersicherter: Jan Koch", leer);
        const a2 = maskieren(p, "Müller erklärte die Lage. Schmidt hat gekündigt.\nRichter ist seit 1995 bei uns. Der Koch kommt.\nIm Sommer 2026 sinkt der Abschlag.", leer, a1.map);
        for (const w of ["Müller erklärte", "Schmidt hat", "Richter ist", "Der Koch"]) if (a2.text.includes(w)) fehler.push(`N1 lesbar: ${w}`);
        if (!a2.text.includes("Im Sommer 2026")) fehler.push("N1 zu viel: Im Sommer 2026");
        const prof = { personen: ["Tore Sandmoor", "Ilka Wolkenstein"], stellen: [] };
        const n2 = maskieren(p, "Mail: ilka.wolkenstein(at)example.org, Datei scan_sandmoor_2026.pdf, www.example.org/tore-sandmoor\nDas ist klein. Tore kommt.", prof).text;
        for (const w of ["wolkenstein", "sandmoor", "ilka", "tore-"]) if (n2.toLowerCase().includes(w)) fehler.push(`N2 lesbar: ${w}`);
        if (!n2.includes("ist klein.")) fehler.push("N2 zu viel: klein.");
        const p3 = { personen: ["Tore Sandmoor", "Deichweg 12", "VS-2024-AB1234"], stellen: [] };
        for (const t3 of ["tore sandmoor kommt", "im DEICHWEG 12", "Vertrag vs-2024-ab1234", "tore.sandmoor@example.org"]) if (!leckAusProfil(t3, p3)) fehler.push(`N3 kein Leck: ${t3}`);
        if (leckAusProfil("Nehmen Sie das Anliegen ernst.", { personen: ["Ernst Lange"], stellen: [] })) fehler.push("N3 Fehlalarm: ernst");
        for (const t4 of ["Stadtwerke · 24103 Kiel - Tel. 0431 1234", "Praxis | 24999 Beispielhausen | Tel.", "Sitz: 60311 Frankfurt am Main (Amtsgericht)", "24103 Kiel – Ihre Stadtwerke"]) if (/\d{5} \p{Lu}/u.test(maskieren(p, t4, leer).text)) fehler.push(`N4 lesbar: ${t4}`);
        for (const [t4, w] of [["Strecke 12500 Kilometer lang", "12500 Kilometer"], ["Auflage 25000 Exemplare", "25000 Exemplare"], ["Stadt mit 24000 Einwohner", "24000 Einwohner"]]) if (!maskieren(p, t4, leer).text.includes(w)) fehler.push(`N4 zu viel: ${w}`);
        const d1 = maskieren(p, "geboren am 12.03.1961 in Datum\nTag und Ort der Geburt\nDatum Ort\n12.03.1961 Beispielhausen", leer), d2 = maskieren(p, "Ort, Datum, Unterschrift", leer, d1.map);
        if (!d2.text.includes("Ort, Datum, Unterschrift") || d1.text.includes("Beispielhausen")) fehler.push(`Datum: ${d1.text.split("\n").slice(1).join(" / ")} ‖ ${d2.text.split("\n")[1]}`);
        return fehler;
      };
      const e6 = r4();
      const g6 = globalThis as { __maske6Aus?: boolean }; g6.__maske6Aus = true; const rot6 = r4(); delete g6.__maske6Aus;
      t("Runde 4 der Prüfung: N1 Familien-/Berufsnamen, N2 Mail/Datei/Webadresse, N3 Leck ohne Groß/Klein, N4 PLZ + Ort, „Datum“ nie als Wert", e6.length === 0 && rot6.length >= 10, e6.length ? e6.join(" · ") : `richtig; Gegenprobe Stand df5ce89: ${rot6.length} Fehler`);
    }
    // Runde 5 (Hinweise der Prüf-Sitzung zur Mechanik): Formwort-Namen (Althaus) nie als Alltagswort, Profilname nach Artikel und klein im
    // Dateinamen verdeckt, PLZ + Ort nach einer Anschrift egal welches Folgewort, Geburtsort nicht „Rentner“/„Steuerklasse“, Aktenzeichen, das
    // wie ein Datum beginnt, ganz verdeckt, Uhrzeit dahinter lesbar (Gegenprobe Stand 027b53c).
    {
      const r5 = () => {
        const fehler: string[] = [];
        const a1 = maskieren(p, "Herrn Udo Althaus", leer), a2 = maskieren(p, "1. Althaus erklärt: alles gut.\nAlthaus: Antwort folgt", leer, a1.map);
        if (/Althaus/.test(a2.text)) fehler.push("1 Althaus lesbar");
        const b = maskieren(p, "Die Brinkholms kommen. Ordner: brinkholm_fotos\nDer Brinkholm aus dem dritten Stock", { personen: ["Jesper Brinkholm"], stellen: [] }).text;
        if (/brinkholm/i.test(b)) fehler.push(`2 Brinkholm lesbar: ${b.split("\n").slice(1).join(" / ")}`);
        const c = maskieren(p, "Herrn Tore Sandmoor, Deichweg 3, 24999 Beispielhausen wegen Forderung\nLerchenstieg 14\n24103 Kiel z. Hd. Frau Muster\nwohnhaft in 60311 Frankfurt am Main seit 2001", leer).text;
        for (const w of ["Beispielhausen", "Kiel", "Frankfurt"]) if (c.includes(w)) fehler.push(`3 ${w} lesbar`);
        if (!c.includes("wegen Forderung") || !c.includes("seit 2001")) fehler.push("3 zu viel");
        const d = maskieren(p, "Versicherungsnummer 12 120361 S 513 Steuerklasse 1\ngeb. am 03.04.1950, Rentner\nVersicherungsnummer 12 120361 S 517 12.03.61 Beispielhausen", leer).text;
        for (const w of ["Steuerklasse 1", "Rentner"]) if (!d.includes(w)) fehler.push(`4 verdeckt: ${w}`);
        if (d.includes("Beispielhausen")) fehler.push("4 Geburtsort mit Datum lesbar");
        const e = maskieren(p, "Az.: 12.03.26-4471\nAz. 17.12.2026/Mü-118 Termin\nAz. 3 C 12/25 10:30 Uhr\nAz. 3 C 1234/25 15.01.2027 fällig", leer).text;
        for (const w of ["12.03.26-4471", "17.12.2026/Mü-118", "3 C 12/25", "3 C 1234/25"]) if (e.includes(w)) fehler.push(`5 lesbar: ${w}`);
        for (const w of ["10:30 Uhr", "15.01.2027 fällig", "Termin"]) if (!e.includes(w)) fehler.push(`5 verdeckt: ${w}`);
        return fehler;
      };
      const e7 = r5();
      const g7 = globalThis as { __maske7Aus?: boolean }; g7.__maske7Aus = true; const rot7 = r5(); delete g7.__maske7Aus;
      t("Runde 5: Formwort-Namen, Profilname nach Artikel/im Dateinamen, PLZ + Ort nach Anschrift, Geburtsort kein Stand/Feldwort, Aktenzeichen wie Datum", e7.length === 0 && rot7.length >= 4, e7.length ? e7.join(" · ") : `richtig; Gegenprobe Stand 027b53c: ${rot7.length} Fehler (${rot7.join(" · ").slice(0, 160)})`);
    }
    // Runde 6 (HS4): H1 Eigenschafts-/Zeitwort-Namen aus anderen Unterlagen nur in festen Fügungen/als Jahreszeit lesbar, H2 PLZ + Ort
    // (zwei Leerzeichen, „a. d.“, Fußzeile, „tel.“), H3 Feldwort als Familienname, Angriffssatz: Sachwort nach Artikel bleibt lesbar,
    // außer in derselben Zeile als Name (Gegenprobe Stand 97d399f).
    {
      const r6 = () => {
        const fehler: string[] = [];
        const a1 = maskieren(p, "Herrn Ole Lange\nKontoinhaber: Rosa Kurz\nName: Jung, Vorname: Tim\nFrau Ute Klein, Herr Kai Stark, Frau Eva Winter", leer);
        const a2 = maskieren(p, "Lange hat die Miete nicht gezahlt. Kurz zieht aus. Jung kündigt. Klein ist umgezogen. Stark erklärt alles. Winter meldet sich.\nKurz gesagt: lange Zeit. Im Winter 2026 steigt der Abschlag. Groß und Klein.", leer, a1.map);
        for (const w of ["Lange hat", "Kurz zieht", "Jung kündigt", "Klein ist", "Stark erklärt", "Winter meldet"]) if (a2.text.includes(w)) fehler.push(`H1 lesbar: ${w}`);
        for (const w of ["Kurz gesagt", "Im Winter 2026", "Groß und Klein"]) if (!a2.text.includes(w)) fehler.push(`H1 zu viel: ${w}`);
        if (a2.leck) fehler.push(`H1 Leck-Fehlalarm: ${a2.leck}`);
        for (const [t2, w] of [["06999 Bernstadt a. d. Saale", "Bernstadt"], ["Musterweg 1 24999 Beispielhausen info@example.org", "Beispielhausen"], ["24999 Beispielhausen tel. 0461 123", "Beispielhausen"], ["24999 Beispielhausen z. Hd. Frau X", "Beispielhausen"]]) if (maskieren(p, t2, leer).text.includes(w)) fehler.push(`H2 lesbar: ${t2}`);
        if (!maskieren(p, "24999 Beispielhausen\tFax 0461", leer).text.includes("Fax")) fehler.push("H2 Fax im Ort");
        const h3 = maskieren(p, "Sehr geehrter Herr Bank, Familie Bank grüßt.\nFrau Ort kommt.", leer).text;
        if (/Herr Bank|Familie Bank|Frau Ort/.test(h3)) fehler.push(`H3 lesbar: ${h3.split("\n").slice(1).join(" / ")}`);
        if (/Bank/.test(maskieren(p, "Sehr geehrter Herr Jens Bank,", { personen: ["Jens Bank"], stellen: [] }).text)) fehler.push("H3 Profil lesbar");
        const an = maskieren(p, "Name: Steuerklasse\nDie Steuerklasse wurde geändert. Der Zeitraum ist lang.\nHerr Zeitraum", leer);
        if (!an.text.includes("Die Steuerklasse wurde") || !an.text.includes("Der Zeitraum ist") || an.leck) fehler.push(`Angriff: ${an.text.split("\n").slice(1).join(" / ")} ${an.leck || ""}`);
        if (/Herr Zeitraum/.test(an.text)) fehler.push("Angriff: Herr Zeitraum lesbar");
        return fehler;
      };
      const e8 = r6();
      const g8 = globalThis as { __maske8Aus?: boolean }; g8.__maske8Aus = true; const rot8 = r6(); delete g8.__maske8Aus;
      t("Runde 6: H1 Eigenschafts-/Zeitwort-Namen, H2 PLZ + Ort, H3 Feldwort als Familienname, Sachwort nach Artikel", e8.length === 0 && rot8.length >= 8, e8.length ? e8.join(" · ") : `richtig; Gegenprobe Stand 97d399f: ${rot8.length} Fehler`);
    }
    // Runde 6 Nachtrag (HS4 H2-Rest): Straße allgemein vor PLZ (Trennzeichen, zwei Leerzeichen), Formularzeile, „aus/in … geboren“
    {
      const r7 = () => {
        const fehler: string[] = [];
        for (const [t7, weg] of [["Krähenwinkel 3  24999 Beispielhausen", ["Krähenwinkel 3", "Beispielhausen"]], ["Lerchenkoppel 12 • 24999 Beispielhausen", ["Lerchenkoppel 12", "Beispielhausen"]],
          ["24999 Beispielhausen   deutsch   ledig", ["Beispielhausen"]], ["aus 24999 Beispielhausen stammend, in 37999 Wiesenfeld geboren", ["Beispielhausen", "Wiesenfeld"]]] as Array<[string, string[]]>) {
          const x = maskieren(p, t7, leer).text; for (const w of weg) if (x.includes(w)) fehler.push(`lesbar: ${w}`);
        }
        for (const [t7, w] of [["Seite 3  24999 Beispielhausen", "Seite 3"], ["24999 Beispielhausen   deutsch   ledig", "deutsch   ledig"], ["aus 24999 Beispielhausen stammend", "stammend"]]) if (!maskieren(p, t7, leer).text.includes(w)) fehler.push(`zu viel: ${w}`);
        return fehler;
      };
      const e9 = r7();
      const g9 = globalThis as { __maske9Aus?: boolean }; g9.__maske9Aus = true; const rot9 = r7(); delete g9.__maske9Aus;
      t("Runde 6 Nachtrag: Straße allgemein vor PLZ, Formularzeile, „aus/in … geboren“", e9.length === 0 && rot9.length >= 3, e9.length ? e9.join(" · ") : `richtig; Gegenprobe Stand 566b22e: ${rot9.length} Fehler`);
    }
    // Runde 7 (letzte Bau-Runde): F1 echter Name nach Artikel, wenn eine Zeile ihn als Namen führt (auch Plural „die Brinkholms“);
    // F3 „Familie/Fam./Eheleute/Ehepaar <Name>“ überall (Gegenprobe Stand 0efcab7)
    {
      const r10 = () => {
        const fehler: string[] = [];
        for (const [t10, w] of [["Beschwerde über Herrn Sandmoor\nDer Sandmoor aus dem dritten Stock lärmt.", "Sandmoor"], ["Frau Windlicht schreibt.\nDie Windlicht will kommen.", "Windlicht"],
          ["Herr Hoffmann zahlt nicht.\nVom Hoffmann fehlt jede Spur.", "Hoffmann"], ["Familie Brinkholm, Lindenweg 3\nBei den Brinkholms ist es laut.", "Brinkholm"],
          ["Frau Erika Müller schreibt.\nDie Müller aus dem zweiten Stock beschwert sich.", "Müller"], ["Herrn Malte Richter,\nder Richter hat entschieden.", "Richter"],
          ["Sehr geehrte Familie Krähenwinkel,", "Krähenwinkel"], ["Mietvertrag mit Familie Möwenfeld über die Wohnung", "Möwenfeld"], ["Eheleute Tore und Ilka Sandmoor", "Sandmoor"], ["Ehepaar Wiekhoff zieht aus", "Wiekhoff"], ["Die Geschwister Distelkamp erben.", "Distelkamp"]] as Array<[string, string]>) {
          const r = maskieren(p, t10, leer); if (r.text.includes(w)) fehler.push(`lesbar: ${w}`);
        }
        for (const [t10, w] of [["Vereinbarkeit von Familie und Beruf", "Familie und Beruf"], ["Name: Steuerklasse\nDie Steuerklasse wurde geändert. Der Zeitraum ist lang.\nHerr Zeitraum", "Der Zeitraum ist lang"]]) {
          const r = maskieren(p, t10, leer); if (!r.text.includes(w) || r.leck) fehler.push(`zu viel/Fehlalarm: ${w} ${r.leck || ""}`);
        }
        return fehler;
      };
      const e10 = r10();
      const g10 = globalThis as { __maske10Aus?: boolean }; g10.__maske10Aus = true; const rot10 = r10(); delete g10.__maske10Aus;
      t("Runde 7: F1 Name nach Artikel (auch Plural), F3 Familie/Eheleute/Ehepaar + Name; Sachwort nach Artikel bleibt", e10.length === 0 && rot10.length >= 5, e10.length ? e10.join(" · ") : `richtig; Gegenprobe Stand 0efcab7: ${rot10.length} Fehler`);
      // R1: Berufs-/Familiennamen (Müller, Richter …) sind keine festen Wendungen mehr – „Die Müller aus dem zweiten Stock“ wird verdeckt
      const r11 = () => [["Frau Erika Müller schreibt.\nDie Müller aus dem zweiten Stock beschwert sich.", "Die Müller"], ["Herrn Malte Richter,\nder Richter hat entschieden.", "der Richter"]]
        .filter(([t11, w]) => maskieren(p, t11, leer).text.includes(w)).map(([, w]) => w);
      const e11 = r11();
      const g11 = globalThis as { __maske11Aus?: boolean }; g11.__maske11Aus = true; const rot11 = r11(); delete g11.__maske11Aus;
      t("R1: Berufsname als Familienname nach Artikel verdeckt", e11.length === 0 && rot11.length === 2, e11.length ? `lesbar: ${e11.join(" · ")}` : `richtig; Gegenprobe alte Liste: ${rot11.length} lesbar`);
    }
    // 2.28.141: zwei Rollen nebeneinander (oder untereinander) als Überschrift, darunter Nummern und Namen beider Personen
    {
      const r12 = () => {
        const fehler: string[] = [];
        for (const [t12, weg, bleibt] of [
          ["Vermieterin Mieterin\n12345678901 98765432109", ["12345678901", "98765432109"], ["Vermieterin Mieterin"]],
          ["Mietvertrag\nVermieterin Mieterin\nSteuer-ID Steuer-ID\n12 345 678 901 98 765 432 109", ["345 678", "765 432"], ["Vermieterin Mieterin"]],
          ["Vermieterin | Mieterin\n| 12345678901 | 98765432109 |", ["12345678901", "98765432109"], []],
          ["Käufer Verkäufer\nKora Lindqvist", ["Kora", "Lindqvist"], ["Käufer Verkäufer"]],
          ["Käufer Verkäufer\nLindqvist Sandmoor", ["Lindqvist", "Sandmoor"], ["Käufer Verkäufer"]],
          ["Verkäufer Käufer\nSandmoor\nLindqvist\nDer Kaufpreis beträgt 4.500 EUR", ["Sandmoor", "Lindqvist"], ["Der Kaufpreis beträgt 4.500 EUR"]],
          ["Käufer\nVerkäufer\nKora Lindqvist\nTore Sandmoor", ["Kora", "Lindqvist", "Tore", "Sandmoor"], []],
          ["Käufer Verkäufer\nAutohaus Probe GmbH Kora Lindqvist", ["Kora", "Lindqvist"], ["Autohaus Probe GmbH"]],
          ["Auftraggeber: Auftragnehmer:\nLindqvist Sandmoor", ["Lindqvist", "Sandmoor"], []],
          ["Vermieterin Mieterin Bürge\nKora Lindqvist Tore Sandmoor Ylva Ostermoor", ["Kora", "Tore", "Ylva", "Ostermoor"], ["Vermieterin Mieterin Bürge"]],
          // was keine Person ist, bleibt lesbar
          ["Mieter Vermieter\nHamburg, 12.03.2024 Hamburg, 12.03.2024", [], ["Hamburg, 12.03.2024 Hamburg, 12.03.2024"]],
          ["Käufer Verkäufer\nBarzahlung Überweisung\nKilometerstand 123456 km\nPreis 4500000 EUR", [], ["Barzahlung Überweisung", "123456 km", "4500000 EUR"]],
          ["Mieter Vermieter\nStrom Wasser\nHeizung Müll", [], ["Strom Wasser", "Heizung Müll"]],
          ["Käufer / Verkäufer\nProbewerk GmbH / Beispielhandel AG", [], ["Probewerk GmbH / Beispielhandel AG"]],
          ["Käufer und Verkäufer vereinbaren\nDie Übergabe erfolgt am Montag.", [], ["Die Übergabe erfolgt am Montag."]],
        ] as Array<[string, string[], string[]]>) {
          const r = maskieren(p, t12, leer); for (const w of weg) if (r.text.includes(w)) fehler.push(`lesbar: ${w}`);
          for (const w of bleibt) if (!r.text.includes(w)) fehler.push(`zu viel: ${w}`); if (r.leck) fehler.push(`Leck: ${r.leck}`);
        }
        return fehler;
      };
      const e12 = r12();
      const g12 = globalThis as { __rollenAlt?: boolean }; g12.__rollenAlt = true; const rot12 = r12(); delete g12.__rollenAlt;
      t("2.28.141: Nummern und Namen unter zwei Rollen („Vermieterin Mieterin“, „Käufer Verkäufer“)", e12.length === 0 && rot12.length >= 12, e12.length ? e12.join(" · ") : `richtig; Gegenprobe alter Stand: ${rot12.length} Fehler`);
    }
    // H3: 20 Allerweltsnamen im Profil, Alltagstext → kein Alltagswort verdeckt; typische Lesefehler der Namen schon
    const namen = ["Dieter Becker", "Renate Weber", "Klaus Bauer", "Rosa Klein", "Ernst Lange", "Uwe Ott", "Ole Brink", "Ina Fischer", "Jan Schmidt", "Eva Meyer", "Karl Wolf", "Lisa Kurz", "Tim Sommer", "Anna Winter", "Paul Fuchs", "Lena Hahn", "Max Koch", "Sara Richter", "Ben Schulz", "Mia Wagner"];
    const alltag = "Dieser Brief betrifft Ihren Antrag auf Rente. Der Bäcker liefert weder heute noch morgen, wir bauen aus. Die Länge ist klein. In Ihrem Schreiben steht alles; der Richter und der Koch kommen im Winter, ein Fuchs und ein Hahn im Sommer.";
    const a = maskieren(p, alltag, { personen: namen, stellen: [] }).text.replace(/^⟦PSEUDONYMISIERT[^\n]*\n/, "");
    // Runde 4 (N1): „der Richter“, „der Koch“, „ein Fuchs“, „ein Hahn“ werden bei solchen Namen im Profil jetzt verdeckt (Familien-/Berufsname,
    // im Zweifel verdecken); Zeitwörter („im Winter“, „im Sommer“) und gewöhnliche Wörter bleiben
    const alltagsWorte = ["Dieser", "Ihren", "Rente", "Bäcker", "weder", "bauen", "Länge", "klein", "Ihrem", "Winter", "Sommer"];
    const verdeckt = alltagsWorte.filter((w) => !a.includes(w));
    alt.__maske3Aus = true; const ga = maskieren(p, alltag, { personen: namen, stellen: [] }).text; delete alt.__maske3Aus;
    const ocr = maskieren(p, "Herrn Dieter Beeker und Frau Renate VVeber", { personen: namen, stellen: [] }).text;
    t("Runde 3 H3: 20 Allerweltsnamen, Alltagstext – kein Alltagswort verdeckt; Lesefehler „Beeker“, „VVeber“ schon", !verdeckt.length && !/Beeker|VVeber/.test(ocr) && alltagsWorte.some((w) => !ga.includes(w)), verdeckt.length ? `verdeckt: ${verdeckt.join(", ")}` : `0 von ${alltagsWorte.length} verdeckt; Gegenprobe c36510b verdeckt ${alltagsWorte.filter((w) => !ga.includes(w)).length}`);
    t("Runde 3 M3: Wächter ohne Fehlalarm bei „Kleines“ und „Der Bauer“", leckAusProfil("Kleines Blutbild. Der Bauer liefert.", { personen: ["Rosa Klein", "Klaus Bauer"], stellen: [] }) === null && leckAusProfil("Rechnung für Klaus BAUER", { personen: ["Rosa Klein", "Klaus Bauer"], stellen: [] }) !== null, "ohne Fehlalarm, „BAUER“ bleibt Leck");
  }
  return tests;
}
