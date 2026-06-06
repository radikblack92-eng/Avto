const query = "воздушный фильтр OPEL ASTRA H 2011";
const url = `https://search.wb.ru/exactmatch/ru/common/v4/search?appType=1&curr=rub&dest=-1257786&query=${encodeURIComponent(query)}&resultset=catalog&sort=popular&spp=30&page=1`;
const data = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" } }).then((r) =>
  r.json(),
);
const products = data?.data?.products || [];
console.log("products", products.length);
for (const product of products.slice(0, 3)) {
  const size = product.sizes?.[0];
  const priceRaw = size?.price?.product ?? size?.price?.basic ?? 0;
  console.log(Math.round(priceRaw / 100), product.name);
}
