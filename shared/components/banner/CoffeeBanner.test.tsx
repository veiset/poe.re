import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import CoffeeBanner from "./CoffeeBanner";

describe("CoffeeBanner", () => {
  beforeEach(() => localStorage.clear());

  it("shows when banner05 isn't set, also when banner04 was closed", () => {
    localStorage.setItem("banner04", "clicked");
    render(<CoffeeBanner site="poe.re"/>);
    expect(screen.getByText(/Enjoying poe\.re\?/)).toBeInTheDocument();
    expect(screen.getByRole("link", {name: "Buy me a coffee"})).toHaveAttribute("href", "https://www.buymeacoffee.com/veiset");
  });

  it("closes and stays closed", () => {
    const {unmount} = render(<CoffeeBanner site="poe.re"/>);
    fireEvent.click(screen.getByText("<close>"));
    expect(screen.queryByRole("link", {name: "Buy me a coffee"})).not.toBeInTheDocument();
    expect(localStorage.getItem("banner05")).toBe("clicked");

    unmount();
    render(<CoffeeBanner site="poe.re"/>);
    expect(screen.queryByRole("link", {name: "Buy me a coffee"})).not.toBeInTheDocument();
  });
});
