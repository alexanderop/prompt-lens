import type { prompts } from "./examples.ts";

export const germanPrompts: typeof prompts = [
  {
    title: "Wochenende planen",
    defaults: { Stadt: "Lissabon", Budget: "250 €" },
    text: `Rolle:
Du schreibst Reiseführer und kennst dich in {{Stadt}} gut aus.

Kontext:
Wir sind zu zweit zum ersten Mal dort. Wir mögen Streetfood, Fotografie und ruhige Parks.

Aufgabe:
Plane ein langes Wochenende mit 3 Tagen in {{Stadt}} für {{Budget}} pro Person.

Regeln:
- Bleibe jeden Tag in einem Viertel.
- Empfiehl nur Orte, die wir ohne Auto erreichen.
- Plane täglich mindestens eine kostenlose Aktivität ein.

Ausgabe:
Gib jedem Tag einen kurzen Titel, beschreibe den Fußweg und schätze die Kosten. Schließe mit einer Packliste ab.`,
  },
  {
    title: "Schwierige E-Mail",
    defaults: { Name: "Sam", Termin: "Donnerstagmittag" },
    text: `Kontext:
Ich habe {{Name}} für heute einen Entwurf versprochen. Zwei Kundeninterviews haben länger gedauert. Die Gliederung kann ich sofort schicken, den Entwurf bis {{Termin}}.

Aufgabe:
Schreibe eine E-Mail, in der ich die Verantwortung für die Verzögerung übernehme und frage, ob der neue Termin passt.

Ton:
Freundlich und direkt. Wir arbeiten jede Woche zusammen.

Regeln:
- Bleibe unter 100 Wörtern.
- Gib den Kunden keine Schuld.
- Biete bei Bedarf ein Gespräch von 10 Minuten an.

Ausgabe:
Gib mir einen Betreff und eine versandfertige E-Mail.`,
  },
  {
    title: "Etwas Neues lernen",
    defaults: { Thema: "Straßenfotografie", Ausrüstung: "eine Handykamera" },
    text: `Rolle:
Du erklärst mir {{Thema}} geduldig und ohne Vorwissen vorauszusetzen.

Kontext:
Ich habe {{Ausrüstung}} und jeden Tag nach Feierabend 20 Minuten Zeit.

Aufgabe:
Erstelle einen Übungsplan für 7 Tage. Beginne mit etwas, das ich heute Abend ausprobieren kann.

Regeln:
- Zeige mir täglich nur eine neue Technik.
- Ich möchte nichts kaufen.
- Lass mich am letzten Tag die erste Übung zum Vergleich wiederholen.

Ausgabe:
Nenne für jeden Tag eine Übung und eine Möglichkeit, meinen Fortschritt zu prüfen.`,
  },
  {
    title: "Besprechung auswerten",
    defaults: { Projekt: "Buchmesse" },
    text: `Aufgabe:
Fasse die Besprechung zum Projekt „{{Projekt}}“ für die Freiwilligen zusammen.

# Notizen
Wir öffnen um 10 Uhr. Dan holt am Freitag die Tische ab. Jo hat eine ruhige Leseecke vorgeschlagen. Wir müssen noch den Platz prüfen. Jemand muss die Schilder drucken.

Regeln:
- Trenne Beschlüsse von Vorschlägen.
- Erfinde niemals Zuständigkeiten oder Termine. Schreibe bei fehlenden Angaben „offen“.

Ausgabe:
Fasse das Treffen in einem Satz zusammen. Erstelle eine Tabelle mit Aufgaben, Zuständigkeiten und Fristen. Nenne zum Schluss offene Fragen.`,
  },
  {
    title: "Abendessen planen",
    defaults: { Zutaten: "Kichererbsen, Spinat und Zitronen", Personen: "4" },
    text: `Kontext:
Ich koche für {{Personen}} Personen. Ich habe {{Zutaten}} sowie Olivenöl, Salz und Pfeffer.

Aufgabe:
Plane 3 vegetarische Abendessen und verbrauche die frischen Zutaten zuerst.

Regeln:
- Jedes Gericht muss in unter 30 Minuten fertig sein.
- Nutze nur den Herd und einen Topf.
- Kaufe insgesamt höchstens 5 Zutaten dazu.

Ausgabe:
Erstelle eine gemeinsame Einkaufsliste mit Mengen und ein kurzes Rezept pro Abend. Erkläre, welche Reste ich aufheben soll.`,
  },
  {
    title: "Code prüfen",
    defaults: { Sprache: "TypeScript" },
    text: `Rolle:
Du prüfst eine kleine Änderung in {{Sprache}} und erklärst sie einem Juniorentwickler.

Aufgabe:
Prüfe, ob die Rabattberechnung Grenzfälle korrekt behandelt.

# Code
function total(price: number, discountPercent: number) {
  return price * (1 - (discountPercent || 10) / 100)
}

Regeln:
- Bei 0 Prozent Rabatt muss der Preis gleich bleiben.
- Nur bei fehlendem Rabatt gelten 10 Prozent.
- Vermeide andere Änderungen.

Ausgabe:
Zeige einen Fehlerfall mit Soll- und Istwert. Nenne die kleinste Korrektur und 3 Regressionstests.`,
  },
  { title: "Mein Prompt", text: "", defaults: {} },
];
