// Tells Bing (and other IndexNow engines such as Yandex and Seznam) that pages changed, so they
// recrawl within minutes instead of weeks. Bing's index also feeds ChatGPT search and Copilot.
// Run after a deploy that changes content:  npm run indexnow            (every sitemap URL)
//                                           npm run indexnow -- /about  (only the paths given)
// The key is public by design: IndexNow checks that https://codtk.com/<key>.txt returns it.
const SITE = "https://codtk.com";
const KEY = "8beb9e22500b447239a07f0068abdf7b";

const paths = process.argv.slice(2);
let urls;
if (paths.length) {
  urls = paths.map((p) => new URL(p, SITE).href);
} else {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
process.stdout.write(`IndexNow: sent ${urls.length} URL(s), status ${res.status}\n`);
if (!res.ok && res.status !== 202) process.exitCode = 1;
