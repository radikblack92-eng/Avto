const query = encodeURIComponent("воздушный фильтр opel astra h");
const response = await fetch(`https://market.yandex.ru/search?text=${query}&cvredirect=1`, {
  headers: {
    Accept: "text/html",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  },
});

const html = await response.text();
const match = [...html.matchAll(/"raw":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,1500}?"value":(\d{3,8})/g)][5];
if (!match) {
  console.log("no match");
  process.exit(0);
}

const chunk = match[0];
console.log(JSON.parse(`"${match[1]}"`), match[2]);
console.log(chunk.slice(0, 1500));
