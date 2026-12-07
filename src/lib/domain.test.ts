import { describe, expect, it } from "vitest";
import { domainRedirect, mainHomeUrl } from "./domain";

describe("home navigation", () => {
  it("recruitment Home leaves join instead of reopening recruitment", () => {
    expect(mainHomeUrl("join.themandarinleague.com")).toBe("https://themandarinleague.com/");
  });
  it("member Home leaves member instead of reopening login", () => {
    expect(mainHomeUrl("member.themandarinleague.com")).toBe("https://themandarinleague.com/");
  });
  it.each([
    "themandarinleague.com",
    "www.themandarinleague.com",
    "localhost:8080",
    "preview-deploy.test",
  ])("keeps local Home on %s", (host) => {
    expect(mainHomeUrl(host)).toBeNull();
  });
});

describe("domainRedirect", () => {
  it("join root opens the recruitment page", () =>
    expect(domainRedirect("join.themandarinleague.com", "/")).toBe(
      "https://join.themandarinleague.com/join",
    ));
  it("member root opens login", () =>
    expect(domainRedirect("member.themandarinleague.com", "/")).toBe(
      "https://member.themandarinleague.com/login",
    ));
  it("main /join moves to join portal", () =>
    expect(domainRedirect("themandarinleague.com", "/join", "?ban=x")).toBe(
      "https://join.themandarinleague.com/join?ban=x",
    ));
  it("main /login moves to member portal", () =>
    expect(domainRedirect("www.themandarinleague.com", "/login")).toBe(
      "https://member.themandarinleague.com/login",
    ));
  it("join host sends other pages to main site", () =>
    expect(domainRedirect("join.themandarinleague.com", "/courses")).toBe(
      "https://themandarinleague.com/courses",
    ));
  it("member host keeps dashboard", () =>
    expect(domainRedirect("member.themandarinleague.com", "/member/dashboard")).toBeNull());
  it("preview host never redirects", () =>
    expect(domainRedirect("preview-deploy.test", "/join")).toBeNull());
});
