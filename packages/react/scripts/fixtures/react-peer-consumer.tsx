import { useEffect, type ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { DepartmentForm, DepartmentSelect } from "@signalsafe/platform-react/departments";
import { AccountFormFields } from "@signalsafe/platform-react/AccountFormFields";
import { MemberForm } from "@signalsafe/platform-react/members";
import ThemeProviderModule from "react-bootstrap/cjs/ThemeProvider.js";
import { DetailActionGroup, DetailActionButton } from "@signalsafe/platform-react/DetailActionGroup";
import { DialogFooter } from "@signalsafe/platform-react/DialogFooter";
import { FormSteps } from "@signalsafe/platform-react/FormSteps";
import { HistoryDetailDialog } from "@signalsafe/platform-react/HistoryDetailDialog";
import { NativePagedTable } from "@signalsafe/platform-react/NativePagedTable";
import { PropertyTable } from "@signalsafe/platform-react/PropertyTable";
import { EditorDialog } from "@signalsafe/platform-react/EditorDialog";
import { useTableContentHeight } from "@signalsafe/platform-react/useTableContentHeight";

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
  for (const component of [AccountFormFields, MemberForm, DepartmentSelect])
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


/** Compile real public JSX uses against each consumer's React type floor. */
export function PublicPresentation(props: Readonly<{
  button: ComponentProps<typeof DetailActionButton>;
  footer: ComponentProps<typeof DialogFooter>;
  steps: ComponentProps<typeof FormSteps>;
  history: ComponentProps<typeof HistoryDetailDialog>;
  table: ComponentProps<typeof NativePagedTable>;
  properties: ComponentProps<typeof PropertyTable>;
  editor: ComponentProps<typeof EditorDialog>;
}>) {
  const container = useTableContentHeight(false);
  return <DetailActionGroup label="Public presentation">
    <div ref={container}>
      <DetailActionButton {...props.button} />
      <DialogFooter {...props.footer} />
      <FormSteps {...props.steps} />
      <HistoryDetailDialog {...props.history} />
      <NativePagedTable {...props.table} />
      <PropertyTable {...props.properties} />
      <EditorDialog {...props.editor} />
    </div>
  </DetailActionGroup>;
}

function PackedActions({ onContainer }: Readonly<{
  onContainer: (node: HTMLDivElement | null) => void;
}>) {
  const container = useTableContentHeight(false);
  useEffect(() => { onContainer(container.current); }, [container, onContainer]);
  return <DetailActionGroup label="Packed actions">
    <div ref={container} data-packed-container><button type="button">Inspect</button></div>
  </DetailActionGroup>;
}

it("renders packed detail actions and exposes a DOM-compatible object ref", () => {
  const unmounted: ReturnType<typeof useTableContentHeight> = { current: null };
  expect(unmounted.current).toBeNull();
  const detached = document.createElement("div");
  unmounted.current = detached;
  expect(unmounted.current).toBe(detached);
  const onContainer = vi.fn();
  render(<PackedActions onContainer={onContainer} />);
  const group = screen.getByRole("group", { name: "Packed actions" });
  expect(group.contains(screen.getByRole("button", { name: "Inspect" }))).toBe(true);
  expect(onContainer).toHaveBeenCalledWith(group.querySelector("[data-packed-container]"));
});
