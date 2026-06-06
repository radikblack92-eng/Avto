const searchPath = `/search/?text=${encodeURIComponent("воздушный фильтр opel astra h")}&from_global=true`;
const endpoints = [
  `https://api.ozon.ru/composer-api.bx/page/json/v2?url=${encodeURIComponent(searchPath)}`,
  `https://www.ozon.ru/api/composer-api.bx/page/json/v2?url=${encodeURIComponent(searchPath)}`,
];

for (const endpoint of endpoints) {
  try {
    const response = await fetch(endpoint, {
      headers: {
        Accept: "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      },
      redirect: "follow",
    });
    const text = await response.text();
    console.log(endpoint.split("/")[2], response.status, text.slice(0, 200));
    if (response.ok && text.startsWith("{")) {
      const data = JSON.parse(text);
      const blob = JSON.stringify(data);
      const prices = [...blob.matchAll(/"price":(\d+)/g)].slice(0, 5).map((match) => match[1]);
      const titles = [...blob.matchAll(/"title":"((?:\\.|[^"\\]){5,120})"/g)]
        .slice(0, 5)
        .map((match) => JSON.parse(`"${match[1]}"`));
      console.log("prices", prices);
      console.log("titles", titles);
    }
  } catch (error) {
    console.error(endpoint.split("/")[2], error.message);
  }
}
