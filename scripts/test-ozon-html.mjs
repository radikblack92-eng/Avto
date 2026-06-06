const query = encodeURIComponent("воздушный фильтр opel astra h");
const response = await fetch(`https://www.ozon.ru/search/?text=${query}&from_global=true`, {
  headers: {
    Accept: "text/html",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  },
});

console.log("status", response.status);
const html = await response.text();
console.log("len", html.length);

const prices = [...html.matchAll(/"finalPrice":"?(\d[\d\s]*)"?/g)].slice(0, 5).map((m) => m[1]);
const titles = [...html.matchAll(/"title":"((?:\\.|[^"\\]){5,120})"/g)]
  .slice(0, 5)
  .map((m) => JSON.parse(`"${m[1]}"`));

console.log("titles", titles);
console.log("prices", prices);
