const KEY = "77e0c7a2-e5f0-4407-9100-796a70ecb3ba";
const SOURCE = 19815;
const query = "воздушный фильтр opel astra";

async function fetchPage(marketplace, page) {
  const url = new URL("https://api.takprodam.ru/v2/publisher/product/");
  url.searchParams.set("source_id", String(SOURCE));
  url.searchParams.set("marketplace", marketplace);
  url.searchParams.set("limit", "200");
  url.searchParams.set("page", String(page));

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${KEY}`, Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`${marketplace} page ${page}: ${response.status}`);
  }

  return response.json();
}

function isMatch(title) {
  const lower = title.toLowerCase();
  return lower.includes("фильтр") && (lower.includes("воздуш") || lower.includes("air"));
}

async function scan(marketplace, maxPages) {
  const matches = [];
  for (let page = 1; page <= maxPages; page += 1) {
    const data = await fetchPage(marketplace, page);
    for (const item of data.items || []) {
      if (isMatch(item.title)) {
        matches.push({ price: item.price, title: item.title, page });
      }
    }
    console.log(marketplace, "page", page, "total", data.total_count, "matches", matches.length);
    if (!data.items?.length || matches.length >= 5) {
      break;
    }
  }
  return matches;
}

const ozon = await scan("ozon", 30);
console.log("ozon matches", ozon.length);
ozon.slice(0, 5).forEach((item) => console.log(item.price, item.title));
