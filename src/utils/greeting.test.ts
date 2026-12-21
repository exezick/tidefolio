import {it,expect} from "vitest";
import {greeting} from "./greeting";
it("uses Manila time and Christmas day",()=>{
  expect(greeting("Maya",Date.parse("2026-12-21T22:00:00Z"))).toBe("Good morning, boss Maya!");
  expect(greeting("Maya",Date.parse("2026-12-22T04:00:00Z"))).toBe("Good afternoon, boss Maya!");
  expect(greeting("Maya",Date.parse("2026-12-22T10:00:00Z"))).toBe("Good evening, boss Maya!");
  expect(greeting("Maya",Date.parse("2026-12-24T16:00:00Z"))).toBe("Merry Christmas, boss Maya!");
  expect(greeting("",Date.parse("2026-12-25T16:00:00Z"))).toBe("Good evening, boss!");
});
