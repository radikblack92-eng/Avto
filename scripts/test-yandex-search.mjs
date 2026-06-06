const query = encodeURIComponent("воздушный фильтр opel astra h");
const endpoints = [
  `https://market.yandex.ru/browser-api/search?text=${query}&page=1&count=10`,
  `https://market.yandex.ru/api/v1/search?text=${query}&page=1&count=10`,
  `https://market.yandex.ru/search?text=${query}&cvredirect=1&ajax=1`,
];

for (const endpoint of endpoints) {
  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json, text/plain, */*",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      },
    });
    const text = await response.text();
    console.log("\n", endpoint, response.status, text.slice(0, 300));
  } catch (error) {
    console.error(endpoint, error.message);
  }
}
