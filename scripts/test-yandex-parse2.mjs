import { readFileSync } from "node:fs";

const html = readFileSync("c:/Users/HOME/Avto/tmp-yandex.html", "utf8");

const patterns = [
  /"price":\{"value":(\d+)[^}]*\}[^}]*"title":"((?:\\.|[^"\\]){5,200})"/g,
  /"title":"((?:\\.|[^"\\]){5,200})"[^}]*"price":\{"value":(\d+)/g,
  /"prices":\{"value":"(\d+)[^"]*"[^}]*\}[^}]*"titles":\{"raw":"((?:\\.|[^"\\]){5,200})"/g,
];

for (const [index, pattern] of patterns.entries()) {
  const offers = [];
  for (const match of html.matchAll(pattern)) {
    const title = JSON.parse(`"${match[index === 1 ? 1 : 2]}"`);
    const price = Number(match[index === 1 ? 2 : 1]);
    offers.push({ title, price });
  }
  console.log("pattern", index, offers.length);
  offers.slice(0, 3).forEach((offer) => console.log(offer.price, offer.title));
}

const widgetMatches = [...html.matchAll(/data-zone-name="productSnippet"[\s\S]{0,2500}?"price":\{"value":(\d+)/g)];
console.log("widget snippets", widgetMatches.length, widgetMatches.slice(0, 3).map((m) => m[1]));
