import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isPublicNavRouteActive,
  navIdFromHash,
  resolveActivePublicSection,
  type SectionBounds,
} from "../src/lib/navigation/scroll-spy.ts";

const SAMPLE_SECTIONS: readonly SectionBounds[] = [
  { id: "features", top: 420, bottom: 860 },
  { id: "how-it-works", top: 860, bottom: 1220 },
  { id: "about", top: 1220, bottom: 1520 },
];

describe("public navbar scroll spy", () => {
  it("highlights Home at the top / hero section", () => {
    assert.equal(
      resolveActivePublicSection({
        scrollY: 0,
        viewportHeight: 800,
        documentHeight: 1520,
        headerHeight: 64,
        sections: SAMPLE_SECTIONS,
      }),
      "home",
    );
    assert.equal(
      resolveActivePublicSection({
        scrollY: 120,
        viewportHeight: 800,
        documentHeight: 1520,
        headerHeight: 64,
        sections: SAMPLE_SECTIONS,
      }),
      "home",
    );
  });

  it("highlights Explore inside Core Features (#features)", () => {
    assert.equal(
      resolveActivePublicSection({
        scrollY: 360,
        viewportHeight: 800,
        documentHeight: 1520,
        headerHeight: 64,
        sections: SAMPLE_SECTIONS,
      }),
      "explore",
    );
  });

  it("returns null inside How It Works (#how-it-works) so no wrong item highlights", () => {
    assert.equal(
      resolveActivePublicSection({
        scrollY: 740,
        viewportHeight: 400,
        documentHeight: 1520,
        headerHeight: 64,
        sections: SAMPLE_SECTIONS,
      }),
      null,
    );
  });

  it("highlights About at the footer section including compact footers at page bottom", () => {
    // At very bottom of a tall viewport where footer top cannot hit probeY
    assert.equal(
      resolveActivePublicSection({
        scrollY: 720,
        viewportHeight: 800,
        documentHeight: 1520,
        headerHeight: 64,
        sections: SAMPLE_SECTIONS,
      }),
      "about",
    );
  });

  it("maps URL hashes cleanly", () => {
    assert.equal(navIdFromHash(""), "home");
    assert.equal(navIdFromHash("#features"), "explore");
    assert.equal(navIdFromHash("#how-it-works"), null);
    assert.equal(navIdFromHash("#about"), "about");
  });

  it("preserves pathname-based active states on non-home routes", () => {
    assert.equal(
      isPublicNavRouteActive("/communities", "communities", "/communities", "explore"),
      true,
    );
    assert.equal(
      isPublicNavRouteActive("/communities", "home", "/", "home"),
      false,
    );
    assert.equal(
      isPublicNavRouteActive("/communities", "explore", "#features", "explore"),
      false,
    );
    assert.equal(
      isPublicNavRouteActive("/login", "home", "/", "home"),
      false,
    );
    assert.equal(
      isPublicNavRouteActive("/signup", "about", "#about", "about"),
      false,
    );
  });
});
