const query = encodeURIComponent("воздушный фильтр opel astra h");
const endpoints = [
  `https://m.market.yandex.ru/api/search?text=${query}&page=1&numdoc=10`,
  `https://market.yandex.ru/social-api/search?text=${query}&page=1&numdoc=10`,
];

for (const endpoint of endpoints) {
  const response = await fetch(endpoint, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
    },
  });
  const text = await response.text();
  console.log(endpoint, response.status, text.slice(0, 400));
}
