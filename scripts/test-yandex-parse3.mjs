const query = encodeURIComponent("воздушный фильтр opel astra h");
const response = await fetch(`https://market.yandex.ru/search?text=${query}&cvredirect=1`, {
  headers: {
    Accept: "text/html",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  },
});

const html = await response.text();
const offers = [];

for (const match of html.matchAll(
  /"titles":\{"raw":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,1200}?"price":\{"value":(\d+)/g,
)) {
  offers.push({
    title: JSON.parse(`"${match[1]}"`),
    price: Number(match[2]),
  });
}

console.log("offers", offers.length);
offers.slice(0, 5).forEach((offer) => {
  console.log(offer.price, offer.price / 100, offer.title);
});
