import { waitFor } from "@testing-library/dom";
import { act, cleanup, render } from "@testing-library/preact";
import { hydrate } from "preact";
import { render as renderToString } from "preact-render-to-string";
import { useEffect } from "preact/hooks";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAnimate } from "../hooks/use-animate.js";
import { resolveReducedMotion, useReducedMotion } from "../hooks/use-reduced-motion.js";
import { createNoopControls } from "../mini/noop-controls.js";
import { Motion } from "../motion/Motion.js";
import { Presence } from "../presence/Presence.js";
import { PresenceList } from "../presence/PresenceList.js";
import { slideUp } from "../presets/index.js";
import { useAnimateSvg } from "../svg/use-animate-svg.js";
import { installMatchMediaMock, type MatchMediaMockController } from "../test/match-media-mock.js";
import { useAnimateNumber } from "../value/use-animate-number.js";

const animateMock = vi.fn();

vi.mock("motion/mini", () => ({
  animate: (...args: unknown[]) => animateMock(...args),
}));

function NumberProbe({
  target,
  from,
  reducedMotion = "user",
  onRender,
}: {
  target: number;
  from?: number;
  reducedMotion?: "user" | "always" | "never";
  onRender?: (value: number) => void;
}) {
  const value = useAnimateNumber(target, {
    from,
    duration: 0.4,
    ease: (t) => t,
    reducedMotion,
  });
  onRender?.(value);
  return <span data-testid="value">{String(value)}</span>;
}

function AnimateHost() {
  const api = useAnimate({ reducedMotion: "user" });
  useEffect(() => {
    api.animate({ opacity: [0, 1] });
  }, [api]);
  return <div ref={api.ref as { current: HTMLDivElement | null }} />;
}

function SvgHost() {
  const api = useAnimateSvg({ reducedMotion: "user" });
  useEffect(() => {
    api.animate({ opacity: [0, 1] });
  }, [api]);
  return (
    <svg ref={api.ref as never}>
      <circle r="4" />
    </svg>
  );
}

function ReducedProbe({ onValue }: { onValue: (value: boolean) => void }) {
  const reduced = useReducedMotion({ policy: "user" });
  onValue(reduced);
  return <span data-testid="reduced">{String(reduced)}</span>;
}

describe("reduced-motion startup", () => {
  let previousMatchMedia: typeof matchMedia;
  let controller: MatchMediaMockController | undefined;
  let now = 0;
  let nextFrameId = 1;
  let queuedFrames = new Map<number, FrameRequestCallback>();
  let waitingFrameIds: number[] = [];

  const installMedia = (matches: boolean) => {
    controller = installMatchMediaMock(matches);
    globalThis.matchMedia = ((query: string) => {
      if (query !== "(prefers-reduced-motion: reduce)") {
        throw new Error(`Unexpected media query: ${query}`);
      }
      return controller!.mediaQuery;
    }) as typeof matchMedia;
  };

  const flushWaitingFrames = (timestamp: number) => {
    now = timestamp;
    const frameIds = waitingFrameIds;
    waitingFrameIds = [];

    for (const frameId of frameIds) {
      const callback = queuedFrames.get(frameId);
      if (!callback) {
        continue;
      }
      queuedFrames.delete(frameId);
      callback(timestamp);
    }
  };

  beforeEach(() => {
    previousMatchMedia = globalThis.matchMedia;
    now = 0;
    nextFrameId = 1;
    queuedFrames = new Map();
    waitingFrameIds = [];
    animateMock.mockReset();
    animateMock.mockImplementation(() => createNoopControls());

    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      const frameId = nextFrameId;
      nextFrameId += 1;
      queuedFrames.set(frameId, callback);
      waitingFrameIds.push(frameId);
      return frameId;
    });
    vi.stubGlobal("cancelAnimationFrame", (frameId: number) => {
      queuedFrames.delete(frameId);
      waitingFrameIds = waitingFrameIds.filter((waitingId) => waitingId !== frameId);
    });
  });

  afterEach(() => {
    cleanup();
    queuedFrames.clear();
    waitingFrameIds = [];
    controller = undefined;
    globalThis.matchMedia = previousMatchMedia;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps the first user-policy render false and applies the OS setting in the first effect", () => {
    installMedia(true);
    const hookValues: boolean[] = [];
    const numberRenders: number[] = [];

    const { getByTestId } = render(
      <>
        <ReducedProbe onValue={(value) => hookValues.push(value)} />
        <NumberProbe target={80} from={0} onRender={(value) => numberRenders.push(value)} />
      </>,
    );

    expect(hookValues[0]).toBe(false);
    expect(numberRenders[0]).toBe(0);
    expect(getByTestId("value").textContent).toBe("80");
    expect(waitingFrameIds).toEqual([]);
    expect(resolveReducedMotion("user")).toBe(true);
  });

  it("hydrates the SSR start value before the first reduced-motion effect", () => {
    installMedia(true);
    const html = renderToString(<NumberProbe target={80} from={0} />);
    expect(html).toContain(">0<");

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    const hydratedRenders: number[] = [];

    const errors: unknown[][] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args);
    };

    try {
      act(() => {
        hydrate(
          <NumberProbe target={80} from={0} onRender={(value) => hydratedRenders.push(value)} />,
          container,
        );
      });
      expect(hydratedRenders[0]).toBe(0);
      expect(errors.flat().join(" ")).not.toMatch(/hydrat/i);
      expect(container.textContent).toBe("80");
      expect(waitingFrameIds).toEqual([]);
    } finally {
      console.error = originalError;
      container.remove();
    }
  });

  it("does not start a number driver when the system already prefers reduced motion", () => {
    installMedia(true);
    const { getByTestId } = render(<NumberProbe target={40} from={10} />);

    expect(getByTestId("value").textContent).toBe("40");
    expect(waitingFrameIds).toEqual([]);
  });

  it("keeps full motion when the policy is never, even if the OS prefers reduced motion", () => {
    installMedia(true);
    const { getByTestId } = render(<NumberProbe target={40} from={10} reducedMotion="never" />);

    expect(getByTestId("value").textContent).toBe("10");
    expect(waitingFrameIds.length).toBeGreaterThan(0);
  });

  it("jumps a running tween to the target when the preference turns on", async () => {
    installMedia(false);
    const { getByTestId } = render(<NumberProbe target={100} from={0} />);

    act(() => {
      flushWaitingFrames(100);
    });
    const mid = Number(getByTestId("value").textContent);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(100);

    controller!.setMatches(true);

    await waitFor(() => {
      expect(getByTestId("value").textContent).toBe("100");
    });
    expect(waitingFrameIds).toEqual([]);
  });

  it("starts a driver when matchMedia is missing", () => {
    globalThis.matchMedia = undefined as unknown as typeof matchMedia;
    const { getByTestId } = render(<NumberProbe target={40} from={10} />);

    expect(getByTestId("value").textContent).toBe("10");
    expect(waitingFrameIds.length).toBeGreaterThan(0);
    expect(resolveReducedMotion("user")).toBe(false);
  });

  it("reads a legacy matchMedia implementation before starting motion", async () => {
    const matches = true;
    const listeners = new Set<(this: MediaQueryList, event: MediaQueryListEvent) => void>();
    globalThis.matchMedia = ((query: string) => {
      if (query !== "(prefers-reduced-motion: reduce)") {
        throw new Error(`Unexpected media query: ${query}`);
      }

      return {
        get matches() {
          return matches;
        },
        media: query,
        addListener(listener: (this: MediaQueryList, event: MediaQueryListEvent) => void) {
          listeners.add(listener);
        },
        removeListener(listener: (this: MediaQueryList, event: MediaQueryListEvent) => void) {
          listeners.delete(listener);
        },
      } as MediaQueryList;
    }) as typeof matchMedia;

    const { getByTestId, unmount } = render(<NumberProbe target={25} from={0} />);
    expect(getByTestId("value").textContent).toBe("25");
    expect(waitingFrameIds).toEqual([]);

    unmount();
    await waitFor(() => {
      expect(listeners.size).toBe(0);
    });
  });

  it("cleans listeners and frames after a fast mount and unmount", async () => {
    installMedia(false);
    const { unmount } = render(<NumberProbe target={90} from={0} />);
    expect(waitingFrameIds.length).toBeGreaterThan(0);

    unmount();
    await waitFor(() => {
      expect(controller!.listenerCount()).toBe(0);
    });
    expect(queuedFrames.size).toBe(0);
  });

  it("skips the first Motion driver when reduced motion is already preferred", () => {
    installMedia(true);
    render(<Motion preset={slideUp} reducedMotion="user" />);

    expect(animateMock).toHaveBeenCalled();
    const [, keyframes, options] = animateMock.mock.calls[0] ?? [];
    expect(keyframes).toEqual(slideUp.reduced?.animate);
    expect(options).toMatchObject({ skipAnimations: true, duration: 0, delay: 0 });
  });

  it("paints Motion initial styles on the first client render", () => {
    installMedia(true);
    const seen: string[] = [];
    animateMock.mockImplementation((element: HTMLElement) => {
      seen.push(element.style.opacity);
      return createNoopControls();
    });

    render(<Motion preset={slideUp} reducedMotion="user" />);
    expect(seen[0]).toBe("0");
  });

  it("completes Presence with several children and calls exit once after a mid-exit preference change", async () => {
    installMedia(false);
    const onExitComplete = vi.fn();
    const first = {
      stop: vi.fn(),
      cancel: vi.fn(),
      complete: vi.fn(),
      finished: new Promise<void>(() => {}),
    };
    const second = {
      stop: vi.fn(),
      cancel: vi.fn(),
      complete: vi.fn(),
      finished: new Promise<void>(() => {}),
    };
    animateMock.mockReturnValueOnce(createNoopControls());
    animateMock.mockReturnValueOnce(createNoopControls());
    animateMock.mockReturnValueOnce(first);
    animateMock.mockReturnValueOnce(second);

    const { rerender, queryByText } = render(
      <Presence show initial={false} onExitComplete={onExitComplete}>
        <Motion animate={slideUp.animate} exit={slideUp.exit}>
          Alpha
        </Motion>
        <Motion animate={slideUp.animate} exit={slideUp.exit}>
          Beta
        </Motion>
      </Presence>,
    );

    rerender(
      <Presence show={false} initial={false} onExitComplete={onExitComplete}>
        <Motion animate={slideUp.animate} exit={slideUp.exit}>
          Alpha
        </Motion>
        <Motion animate={slideUp.animate} exit={slideUp.exit}>
          Beta
        </Motion>
      </Presence>,
    );

    expect(queryByText("Alpha")).toBeTruthy();
    controller!.setMatches(true);

    await waitFor(() => {
      expect(queryByText("Alpha")).toBeNull();
      expect(queryByText("Beta")).toBeNull();
      expect(onExitComplete).toHaveBeenCalledTimes(1);
    });
  });

  it("does not hold wait-mode rows when reduced motion is already preferred", () => {
    installMedia(true);
    const { rerender, queryByText } = render(
      <PresenceList mode="wait">
        <Motion key="a" preset={slideUp}>
          Alpha
        </Motion>
      </PresenceList>,
    );

    rerender(
      <PresenceList mode="wait">
        <Motion key="b" preset={slideUp}>
          Beta
        </Motion>
      </PresenceList>,
    );

    expect(queryByText("Alpha")).toBeNull();
    expect(queryByText("Beta")).toBeTruthy();
  });

  it("resolves useAnimate and useAnimateSvg against the live preference on first start", async () => {
    installMedia(true);

    render(
      <>
        <AnimateHost />
        <SvgHost />
      </>,
    );

    await waitFor(() => {
      expect(animateMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    for (const call of animateMock.mock.calls) {
      expect(call[2]).toMatchObject({ skipAnimations: true, duration: 0, delay: 0 });
    }
  });
});
