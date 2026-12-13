// Self-checks: a digital listing needs no street address, any other listing still does.
//   npm run test:listing-address

import assert from "node:assert/strict";
import { parseListingEdit } from "@/lib/validations/business";

const fields = {
  categoryId: "cat", title: "חנות אונליין", cityId: "city", address: "", price: "100000",
  description: "חנות אינטרנטית רווחית עם לקוחות חוזרים", revenueRange: "UP_TO_500K",
  contactName: "ישראל ישראלי", contactEmail: "a@b.co", contactPhone: "0501234567",
};
const errors = (digital: boolean) => {
  const result = parseListingEdit("SALE", fields, false, digital);
  return result.success ? {} : result.fieldErrors;
};

assert.ok(!("address" in errors(true)), "digital: an empty address is fine");
assert.ok("address" in errors(false), "physical: the address is required");
console.log("listing-address: ok");
