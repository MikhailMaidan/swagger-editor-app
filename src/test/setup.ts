import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, vi } from "vitest";

// waitFor/findBy* resolve as soon as their condition holds, so this only
// matters for slow work: studio panels run real background analyses, and under
// full-suite CPU contention those outlasted shorter budgets (which had grown
// into ad-hoc 7-15s per-test overrides that still flaked). One generous
// budget for every wait; it stays below the 30s per-test timeout.
configure({ asyncUtilTimeout: 20_000 });

// jsdom does not implement requestAnimationFrame; components that throttle
// scroll/resize handlers through it need this to run in tests at all.
if (typeof window.requestAnimationFrame === "undefined") {
  window.requestAnimationFrame = (callback: FrameRequestCallback) =>
    window.setTimeout(() => callback(Date.now()), 0);
  window.cancelAnimationFrame = (handle: number) => window.clearTimeout(handle);
}

type CookieMock = {
  get: ReturnType<typeof vi.fn>;
};

type NavigationMock = {
  pathname: string;
  push: ReturnType<typeof vi.fn>;
  refresh: ReturnType<typeof vi.fn>;
  replace: ReturnType<typeof vi.fn>;
  redirect: ReturnType<typeof vi.fn>;
};

const nextMocks = vi.hoisted(() => ({
  cookies: vi.fn(),
  navigation: {
    pathname: "/",
    push: vi.fn(),
    refresh: vi.fn(),
    replace: vi.fn(),
    redirect: vi.fn(),
  },
}));

declare global {
  var __COOKIE_MOCK__: ReturnType<typeof vi.fn>;
  var __NEXT_NAVIGATION_MOCK__: NavigationMock;
}

globalThis.__COOKIE_MOCK__ = nextMocks.cookies;
globalThis.__NEXT_NAVIGATION_MOCK__ = nextMocks.navigation;

vi.mock("next/headers", () => ({
  cookies: nextMocks.cookies,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nextMocks.navigation.pathname,
  useRouter: () => ({
    push: nextMocks.navigation.push,
    refresh: nextMocks.navigation.refresh,
    replace: nextMocks.navigation.replace,
  }),
  redirect: nextMocks.navigation.redirect,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string | { pathname?: string };
    children: React.ReactNode;
  }) =>
    React.createElement(
      "a",
      {
        href: typeof href === "string" ? href : href.pathname || "#",
        ...props,
      },
      children,
    ),
}));

vi.mock("next/font/google", () => ({
  Inter: () => ({
    className: "mock-font-inter",
    style: { fontFamily: "mock-font-inter" },
    variable: "mock-font-inter",
  }),
}));

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    priority,
    ...props
  }: {
    src: string | { src?: string };
    alt?: string;
    priority?: boolean;
  }) => {
    void priority;

    return React.createElement("img", {
      alt: alt || "",
      src: typeof src === "string" ? src : src.src || "",
      ...props,
    });
  },
}));

beforeEach(() => {
  const emptyCookieStore: CookieMock = {
    get: vi.fn(),
  };

  nextMocks.cookies.mockResolvedValue(emptyCookieStore);
  nextMocks.navigation.pathname = "/";
  nextMocks.navigation.push.mockClear();
  nextMocks.navigation.refresh.mockClear();
  nextMocks.navigation.replace.mockClear();
  nextMocks.navigation.redirect.mockClear();
  window.localStorage.clear();
  window.sessionStorage.clear();
  Object.defineProperty(window, "scrollY", {
    configurable: true,
    value: 0,
  });

  document.cookie.split(";").forEach((cookie) => {
    const cookieName = cookie.split("=")[0].trim();

    if (cookieName) {
      document.cookie = `${cookieName}=; path=/; max-age=0`;
    }
  });
});

afterEach(() => {
  vi.clearAllMocks();
});
