# Abschlussbrief 22.12.2026 – Eigener Auftrag nur verdeckt

**Anlass (HS5):** `auftragText` setzte den freien „Eigenen Auftrag“ ungeprüft in den Auftrag an die KI. Die PseudoDoc-Seite hatte
denselben Weg und speicherte den Text zusätzlich unverschlüsselt.

## Kern (`lib/pseudo/auftrag.ts`, die einzige geänderte Datei des Bausteins)
- Neu `freiVerdecken(p, frei, korrektur, map)` → `{ frei, map, unsicher, leck }`: gleiche Maske, gleiche Platzhalter wie in den Dateien.
- `AuftragWahl.frei` ist jetzt `VerdeckterText | null | ""`. Alles andere (Zeichenkette, Kopie, eigenes Objekt) → Abbruch in
  `auftragText`, `allesInEinerDatei`, `kiDateien`. Die Fehlermeldung nennt den Text nicht.
- Prüfsumme (SHA-256): `8ea6f9ef7a82da7ada628c877dc6500844555910c4e135daeb087f16f9bd6095`.

## Beim Nachziehen des Pins zu tun
1. Vor `auftragText`/`kiDateien`/`allesInEinerDatei`: `const f = freiVerdecken(p, text, korrektur, map)`; bei `f.leck` nicht hinausgeben.
2. `frei: f.frei` übergeben – genau dieses Objekt, nicht kopiert, nicht aus dem Speicher geladen.
3. `f.map` statt der alten Zuordnung speichern (sonst kommen neue Angaben aus dem Auftrag nicht zurück).
4. Eine eigene Verdeckung beim Aufrufer, die eine Zeichenkette liefert, führt sonst zum Abbruch.

## Seite
Zwischenablage, Teilen, Datei und ZIP gehen über den verdeckten Text; darunter steht „So geht es hinaus: …“. Alte Klartext-Einträge
im Speicher werden beim Öffnen von „Zurück“ entfernt.

## Grenzen
Ein einzelner Name ohne Anrede, der in keiner Datei vorkommt, wird nicht erkannt. Dafür gibt es die Anzeige und „Immer verdecken“.
Pro 0.2.0 enthält die Behebung nicht, 0.2.1 (Android, Windows, veröffentlicht 22.12.2026) enthält sie. Am Gerät ungeprüft.

## Nachweis
Kern 105, Oberfläche 71, native 68, Windows-Engine 64. Gegenprobe: gegen den Stand von `main` wird die Kernprobe beim ersten neuen Punkt
rot und die Oberflächenprobe an sechs Punkten. Stunden: nicht erfasst (eine kurze Sitzung).

## Startauftrag
```
PseudoDoc: CLAUDE.md und docs/BRIEF_ABSCHLUSS_2026-12-22_EIGENER-AUFTRAG-VERDECKT.md lesen. Offen: Pin von lib/pseudo/auftrag.ts in
Datei-Organizer, Familienakte und Privatakte nachziehen (Aufrufer nach „Beim Nachziehen des Pins“), danach
„darf bleiben“ beheben (docs/PLAN.md, nächste Schritte 5).
```
