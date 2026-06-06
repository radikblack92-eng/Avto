import { readFileSync } from "node:fs";

const html = readFileSync("c:/Users/HOME/Avto/tmp-yandex.html", "utf8");
const offers = [];

for (const match of html.matchAll(/"title":"((?:\\.|[^"\\]){5,200})".{0,800}?"price":\{"value":(\d+)/g)) {
  const title = JSON.parse(`"${match[1]}"`);
  offers.push({ title, price: Number(match[2]) });
}

console.log("found", offers.length);
offers.slice(0, 5).forEach((offer) => console.log(offer.price, offer.title));
