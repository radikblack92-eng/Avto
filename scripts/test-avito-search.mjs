const query = encodeURIComponent("воздушный фильтр opel astra");
const url = `https://www.avito.ru/web/1/main/items?query=${query}&locationId=621540&categoryId=10&limit=10`;

const response = await fetch(url, {
  headers: {
    Accept: "application/json",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  },
});

const data = await response.json();
console.log("status", response.status, "items", data.items?.length);
console.log(JSON.stringify(data.items?.[0], null, 2).slice(0, 1200));
