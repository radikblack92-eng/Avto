const query = encodeURIComponent("воздушный фильтр opel astra h");
const response = await fetch(`https://market.yandex.ru/search?text=${query}&cvredirect=1`, {
  headers: {
    Accept: "text/html,application/xhtml+xml",
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  },
});

const html = await response.text();
console.log("status", response.status, "len", html.length);

const keys = ["productSnippet", "searchSerp", "snippet", "finalPrice", "filters", "воздуш", "\\u0432\\u043e\\u0437\\u0434"];
for (const key of keys) {
  console.log(key, html.includes(key));
}

for (const match of html.matchAll(/"text":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,500}?"value":(\d{3,8})/g)) {
  const title = JSON.parse(`"${match[1]}"`);
  if (/фильтр|opel|astra|воздуш/i.test(title)) {
    console.log("hit", Number(match[2]), title);
  }
}

for (const match of html.matchAll(/"raw":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,800}?"value":(\d{3,8})/g)) {
  const title = JSON.parse(`"${match[1]}"`);
  if (/фильтр|воздуш/i.test(title)) {
    console.log("raw", Number(match[2]), title);
  }
}
