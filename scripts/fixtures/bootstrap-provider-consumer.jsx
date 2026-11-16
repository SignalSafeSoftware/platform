import React from "react";
import { renderToStaticMarkup } from "react-dom/server.browser";
import { Form, ThemeProvider } from "react-bootstrap";
import { DepartmentForm, DepartmentSelect } from "@signalsafe/platform-react/departments";
import { ProfileFormSection } from "@signalsafe/platform-react/profiles";
import { PasswordFormSection } from "@signalsafe/platform-react/passwords";
import { MemberForm } from "@signalsafe/platform-react/members";

const noop = () => {};
const binding = {
  errors: {},
  touched: {},
  isSubmitting: false,
  handleSubmit: (event) => event.preventDefault(),
  handleChange: noop,
  handleBlur: noop,
};
const identity = "9223372036854775000";
const departments = [{ id: identity, name: "Synthetic department" }];
document.body.innerHTML = renderToStaticMarkup(
  <ThemeProvider
    prefixes={{
      "form-label": "provider-label",
      "form-control": "provider-control",
      "form-select": "provider-select",
      btn: "provider-button",
      card: "provider-card",
      alert: "provider-alert",
    }}
  >
    <section id="reference">
      <Form.Group>
        <Form.Label>Reference</Form.Label>
        <Form.Control onChange={noop} value="" />
      </Form.Group>
    </section>
    <section id="department">
      <DepartmentForm
        form={{ name: "Synthetic", external_id: "" }}
        busy={false}
        onChange={noop}
        onSave={noop}
        onCancel={noop}
      />
    </section>
    <section id="profile">
      <ProfileFormSection
        formik={{
          ...binding,
          values: {
            username: "synthetic",
            email: "synthetic@example.invalid",
            first_name: "",
            last_name: "",
            phone_number: "",
          },
        }}
        cancelAction={<button type="button">Host cancel</button>}
      />
    </section>
    <section id="password">
      <PasswordFormSection
        formik={{
          ...binding,
          values: { current_password: "", new_password: "", confirm_password: "" },
          status: "Synthetic feedback",
        }}
      />
    </section>
    <section id="member">
      <MemberForm
        formik={{
          ...binding,
          values: {
            email: "synthetic@example.invalid",
            first_name: "",
            last_name: "",
            status: "active",
            area: ["employee"],
            department: identity,
            title: "",
          },
        }}
        mode="create"
        departments={departments}
        areaOptions={[{ value: "employee", label: "Employee" }]}
        activeStatus="active"
        inactiveStatus="inactive"
        statusMessage="Synthetic feedback"
        onAreaChange={noop}
        onCancel={noop}
      />
    </section>
    <section id="selector">
      <DepartmentSelect value={identity} departments={departments} disabled onChange={noop} />
    </section>
  </ThemeProvider>,
);
