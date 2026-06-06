const query = encodeURIComponent("воздушный фильтр opel astra h");
const html = await fetch(`https://market.yandex.ru/search?text=${query}&cvredirect=1`, {
  headers: { Accept: "text/html", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
}).then((r) => r.text());

const offers = [];
for (const match of html.matchAll(
  /"raw":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,2500}?"staticSlug":"([^"]+)"[\s\S]{0,800}?"ownSkuId":(\d+)[\s\S]{0,400}?"value":(\d{2,7})/g,
)) {
  offers.push({
    title: JSON.parse(`"${match[1]}"`),
    slug: match[2],
    sku: match[3],
    price: Number(match[4]),
    url: `https://market.yandex.ru/product--${match[2]}/${match[3]}`,
  });
}

console.log("offers", offers.length);
offers.slice(0, 5).forEach((offer) => console.log(offer.price, offer.title, offer.url));
