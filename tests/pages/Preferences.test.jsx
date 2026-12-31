import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Preferences } from "../../src/pages/Preferences";
import React from "react";
import { setupAPIMock } from "../testutils/api-mocks";

let axiosMock;

/**
 * Setup API mocks before each test
 */
beforeEach(() => {
  axiosMock = setupAPIMock();
  // Add mock for notification profiles endpoint that NotificationEditor uses
  axiosMock.onGet("/api/v1/notificationProfiles").reply(200, []);

  render(<Preferences />);
});

/**
 * Clean up after each test
 */
afterEach(() => {
  axiosMock.reset();
});

/**
 *
 */
describe("Select the light theme", () => {
  test("Should select light theme", () => {
    userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Select theme" }),
      screen.getByRole("option", { name: "light" }),
    );

    expect(screen.getByRole("option", { name: "light" }).selected).toBe(true);
  });
});

/**
 *
 */
describe("Test number of themes", () => {
  test("Should have four themes", () => {
    let theme = screen.getByRole("combobox", { name: "Select theme" });
    expect(theme).toHaveLength(4);
  });
});

/**
 *
 */
describe("Test byte representation", () => {
  test("Should have two options", () => {
    let theme = screen.getByRole("combobox", {
      name: "Select byte representation",
    });
    expect(theme).toHaveLength(2);
  });
});

describe("Test appearance sizes", () => {
  test("Should offer a tiny appearance", () => {
    expect(screen.getByRole("option", { name: "tiny" }).value).toBe("fs-7");
  });

  test("organizes appearance settings in matching cards", () => {
    expect(document.querySelectorAll(".preferences-setting-card")).toHaveLength(3);
    expect(screen.getByRole("combobox", { name: "Select theme" }).closest(".preferences-setting-card")).toBeTruthy();
  });
});

describe("Preference category tabs", () => {
  test("uses the shared category navigation and switches panels", async () => {
    expect(screen.getByRole("heading", { level: 1, name: "Preferences" })).toBeTruthy();

    const appearanceTab = screen.getByRole("tab", { name: "Appearance" });
    const notificationsTab = screen.getByRole("tab", { name: "Notifications" });

    expect(appearanceTab.closest(".category-tabs-nav")).toBeTruthy();
    expect(appearanceTab.getAttribute("aria-selected")).toBe("true");

    await userEvent.click(notificationsTab);
    expect(notificationsTab.getAttribute("aria-selected")).toBe("true");
  });
});
