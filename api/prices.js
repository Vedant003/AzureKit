// Optional same-origin Vercel fallback for browsers blocking direct retail API calls.
module.exports = async function prices(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const { region, service, sku } = req.query;
  if (
    ![region, service, sku].every(
      (v) => typeof v === "string" && /^[A-Za-z0-9 ._()-]{1,100}$/.test(v),
    )
  )
    return res.status(400).end();
  const query = new URLSearchParams({
    $filter:
      "armRegionName eq '" +
      region +
      "' and serviceName eq '" +
      service +
      "' and armSkuName eq '" +
      sku +
      "' and priceType eq 'Consumption'",
  });
  try {
    const upstream = await fetch(
      "https://prices.azure.com/api/retail/prices?" + query,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!upstream.ok) return res.status(502).end();
    let { Items } = await upstream.json();
    res.setHeader("Cache-Control", "public, s-maxage=3600");
    return res.status(200).json({ Items });
  } catch {
    return res.status(502).end();
  }
};
