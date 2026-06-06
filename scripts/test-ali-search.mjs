const query = encodeURIComponent("воздушный фильтр opel astra");
const url = `https://aliexpress.ru/aer-jsonapi/v1/search?query=${query}&page=1&pageSize=10`;

const response = await fetch(url, {
  headers: {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  },
});

console.log("status", response.status);
const text = await response.text();
console.log(text.slice(0, 600));
