import { fireEvent, render, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Rulebook } from "@/components/site/Rulebook";

const carousel = vi.hoisted(() => ({
  scrollTo: vi.fn(), scrollNext: vi.fn(), scrollPrev: vi.fn(),
  selectedScrollSnap: () => 0, on: vi.fn(), off: vi.fn(),
}));

vi.mock("embla-carousel-react", () => ({ default: () => [vi.fn(), carousel] }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) =>
    <a href={to} {...props} onClick={(event) => event.preventDefault()}>{children}</a>,
}));

afterEach(cleanup);
beforeEach(() => vi.clearAllMocks());

describe("Rule card navigation", () => {
  it("advances when the active card is clicked", () => {
    const { container } = render(<Rulebook />);
    const card = container.querySelector("#cover h2");
    if (!card) throw new Error("Cover card missing");
    fireEvent.click(card);
    expect(carousel.scrollNext).toHaveBeenCalledTimes(1);
    expect(carousel.scrollTo).not.toHaveBeenCalled();
  });

  it("jumps directly to the clicked side card", () => {
    const { container } = render(<Rulebook />);
    const card = container.querySelector("#team h2");
    if (!card) throw new Error("Team card missing");
    fireEvent.click(card);
    expect(carousel.scrollTo).toHaveBeenCalledWith(2);
    expect(carousel.scrollNext).not.toHaveBeenCalled();
  });

  it("keeps registration links from activating card navigation", () => {
    const { getByRole } = render(<Rulebook />);
    fireEvent.click(getByRole("link", { name: /Register now/ }));
    expect(carousel.scrollTo).not.toHaveBeenCalled();
    expect(carousel.scrollNext).not.toHaveBeenCalled();
  });

  it("does not slide when text is selected", () => {
    const selection = vi.spyOn(window, "getSelection").mockReturnValue({ toString: () => "Team Participation" } as Selection);
    const { container } = render(<Rulebook />);
    const card = container.querySelector("#team h2");
    if (!card) throw new Error("Team card missing");
    fireEvent.click(card);
    expect(carousel.scrollTo).not.toHaveBeenCalled();
    selection.mockRestore();
  });

  it("moves to the next rule on a horizontal trackpad swipe", () => {
    const { container } = render(<Rulebook />);
    const viewport = container.querySelector('[aria-roledescription="carousel"]');
    if (!viewport) throw new Error("Carousel viewport missing");
    fireEvent.wheel(viewport, { deltaX: 120, deltaY: 0 });
    expect(carousel.scrollNext).toHaveBeenCalledTimes(1);
    expect(carousel.scrollPrev).not.toHaveBeenCalled();
  });

  it("leaves vertical scrolling to the page", () => {
    const { container } = render(<Rulebook />);
    const viewport = container.querySelector('[aria-roledescription="carousel"]');
    if (!viewport) throw new Error("Carousel viewport missing");
    fireEvent.wheel(viewport, { deltaX: 0, deltaY: 120 });
    expect(carousel.scrollNext).not.toHaveBeenCalled();
    expect(carousel.scrollPrev).not.toHaveBeenCalled();
  });
});