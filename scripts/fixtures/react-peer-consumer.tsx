import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DepartmentForm, DepartmentSelect } from "@signalsafe/platform-react/departments";
import { ProfileFormSection } from "@signalsafe/platform-react/profiles";
import { PasswordFormSection } from "@signalsafe/platform-react/passwords";
import { MemberForm } from "@signalsafe/platform-react/members";
import ThemeProviderModule from "react-bootstrap/cjs/ThemeProvider.js";

const ThemeProvider = ThemeProviderModule.default ?? ThemeProviderModule;

afterEach(cleanup);
it("renders packed department controls and proposes edits through host callbacks", () => {
  const change = vi.fn();
  const save = vi.fn();
  const cancel = vi.fn();
  render(
    <DepartmentForm
      form={{ name: "Before", external_id: "department" }}
      busy={false}
      onChange={change}
      onSave={save}
      onCancel={cancel}
    />,
  );
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "After" } });
  expect(change).toHaveBeenCalledWith({ name: "After", external_id: "department" });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(save).toHaveBeenCalledOnce();
  expect(cancel).toHaveBeenCalledOnce();
  for (const component of [ProfileFormSection, PasswordFormSection, MemberForm, DepartmentSelect])
    expect(typeof component).toBe("function");
});
it("keeps full-width identities and disabled selection in the packed department selector", () => {
  const identity = "9223372036854775000";
  render(
    <DepartmentSelect
      value={identity}
      departments={[{ id: identity, name: "Current" }]}
      disabled
      onChange={() => {}}
    />,
  );
  const select = screen.getByRole("combobox");
  expect(select instanceof HTMLSelectElement && select.value).toBe(identity);
  expect(select instanceof HTMLSelectElement && select.disabled).toBe(true);
});

it("shares the native Node Bootstrap provider context", () => {
  render(
    <ThemeProvider
      prefixes={{ "form-label": "provider-label", "form-control": "provider-control" }}
    >
      <DepartmentForm
        form={{ name: "Synthetic", external_id: "" }}
        busy={false}
        onChange={() => {}}
        onSave={() => {}}
        onCancel={() => {}}
      />
    </ThemeProvider>,
  );
  const input = screen.getByLabelText("Name");
  expect(input.classList.contains("provider-control")).toBe(true);
  expect(document.querySelector("label.provider-label")).not.toBeNull();
});
