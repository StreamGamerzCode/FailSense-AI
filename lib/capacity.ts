export function capacity(text: string) {
  function one(pattern: RegExp) {
    const matches = [...clean.matchAll(pattern)];
    if (matches.length !== 1) return 0;
    const n = Number(matches[0][1]);
    return Number.isInteger(n) && n > 0 && n <= 100000 ? n : 0;
  }
  const clean = text.toLowerCase().replace(/[-‑–](?=[a-z])/g, " ");
  if (/[-−]\s*\d|\d[.,]\d/.test(clean)) return;
  const workers = one(/\b(\d+)\s+(?:workers|drivers|riders)\b/g);
  const window = one(/\b(\d+)\s*min(?:ute)?s?\s+(?:delivery )?window\b/g);
  const trip = one(/\b(\d+)\s*min(?:ute)?s?\s+(?:complete )?round trip\b/g);
  const batch = one(/\b(\d+)\s+orders (?:per|each) trip\b/g);
  const demand = one(/\b(\d+)\s+expected orders\b/g);
  if (!workers || !window || !trip || !batch || !demand) return;
  const trips = Math.floor(window / trip);
  const maximum = workers * trips * batch;
  const served = Math.min(demand, maximum);
  const rows = [
    'Assume one shift, full trips in parallel and no extra loading time.',
    'Maximum deliveries = '+workers+' × floor('+window+' / '+trip+') × '+batch+' = '+maximum,
    'Unfulfilled orders = '+demand+' − '+served+' = '+(demand-served),
  ];
  const fee = one(/(?:₹|inr|rs\.?)\s*(\d+)\s+delivery fee\b/g);
  const pay = one(/(?:₹|inr|rs\.?)\s*(\d+)\s+(?:payment |pay )?per worker per shift\b/g);
  if (fee && pay && Number.isSafeInteger(served*fee)) {
    const net = served*fee-workers*pay;
    rows.push('Maximum fee revenue = '+served+' × ₹'+fee+' = ₹'+served*fee,
      'Worker expenses = '+workers+' × ₹'+pay+' = ₹'+workers*pay,
      (net < 0 ? 'Minimum loss per shift = ₹' : 'Maximum surplus per shift = ₹')+Math.abs(net)+' before other costs, assuming only delivery fees.');
  }
  return rows;
}
