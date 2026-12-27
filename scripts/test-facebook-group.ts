// The /group redirect: opens the group, is never cached, and logs only known places.
import assert from "node:assert/strict";
import { GET } from "../src/app/group/route";
import { facebookGroupHref, GROUP_LINK_SOURCES } from "../src/lib/facebookGroup";

const logged: unknown[][] = [];
const log = console.log;
console.log = (...args) => void logged.push(args);
const open = (path: string) => GET(new Request(`https://ownit-il.com${path}`));

for (const source of GROUP_LINK_SOURCES) {
  const res = open(facebookGroupHref(source));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "https://www.facebook.com/groups/1649346480271164");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(logged.pop(), ["[group-click]", source]);
}
for (const path of ["/group", "/group?from=https://evil.example"]) {
  assert.equal(open(path).headers.get("Location"), "https://www.facebook.com/groups/1649346480271164");
  assert.deepEqual(logged.pop(), ["[group-click]", "other"]);
}

console.log = log;
console.log("facebook group link: ok");
