/** Validate only the current mounted section; a renderer without a DOM has no controls to reject. */
export function validateFormStep(root: HTMLElement | null, step: number): boolean {
    const controls = root?.querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >(
        `[data-form-step="${step}"] input, [data-form-step="${step}"] select, [data-form-step="${step}"] textarea`,
    );
    for (const control of controls ?? []) {
        if (control.matches('[aria-invalid="true"],.is-invalid')) {
            control.focus();
            return false;
        }
        if (!control.checkValidity()) {
            control.focus();
            control.reportValidity();
            return false;
        }
    }
    return true;
}
