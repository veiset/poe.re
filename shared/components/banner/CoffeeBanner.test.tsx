import React from "react";
import {fireEvent, render, screen} from "@testing-library/react";
import CoffeeBanner from "./CoffeeBanner";

describe("CoffeeBanner", () => {
  beforeEach(() => localStorage.clear());

  it("shows when banner05 isn't set, also when banner04 was closed", () => {
    localStorage.setItem("banner04", "clicked");
    render(<CoffeeBanner/>);
    expect(screen.getByRole("link", {name: "donate"})).toHaveAttribute("href", "https://www.buymeacoffee.com/veiset");
  });

  it("closes and stays closed", () => {
    const {unmount} = render(<CoffeeBanner/>);
    fireEvent.click(screen.getByText("<close>"));
    expect(screen.queryByRole("link", {name: "donate"})).not.toBeInTheDocument();
    expect(localStorage.getItem("banner05")).toBe("clicked");

    unmount();
    render(<CoffeeBanner/>);
    expect(screen.queryByRole("link", {name: "donate"})).not.toBeInTheDocument();
  });
});
