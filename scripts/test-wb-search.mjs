const query = encodeURIComponent("воздушный фильтр opel astra");
const versions = ["v4", "v5", "v18"];
for (const version of versions) {
  const url = `https://search.wb.ru/exactmatch/ru/common/${version}/search?appType=1&curr=rub&dest=-1257786&query=${query}&resultset=catalog&sort=popular&spp=30&page=1`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    },
  });

  const data = await response.json().catch(() => null);
  const products = data?.data?.products || data?.products || [];
  console.log(version, response.status, "products", products.length);
  products.slice(0, 3).forEach((product) => {
    const size = product.sizes?.[0];
    const price = size?.price?.product ?? size?.price?.basic ?? product.salePriceU ?? product.priceU;
    const total = typeof price === "number" ? Math.round(price / 100) : "?";
    console.log(" ", total, product.name, `https://www.wildberries.ru/catalog/${product.id}/detail.aspx`);
  });
}
