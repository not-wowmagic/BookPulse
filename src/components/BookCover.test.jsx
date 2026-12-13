import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import BookCover from "./BookCover";

describe("BookCover smoke", () => {
  it("renders the title fallback when no cover is available", () => {
    render(<BookCover cover={null} title="Trese" author="Budjette Tan" size={48} />);
    expect(screen.getByText("Trese")).toBeTruthy();
    expect(screen.getByText("MISSING DATA")).toBeTruthy();
  });
});
