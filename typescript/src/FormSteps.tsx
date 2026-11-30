import { DialogFooter } from './DialogFooter.js';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';

type Step = Readonly<{
    title: string;
    content: ReactNode;
    headerActions?: ReactNode;
    hideHeading?: boolean;
}>;
/** Keep mounted draft sections, with either staged navigation or a complete page form. */
export function FormSteps({
    steps,
    actions,
    navigationActions,
    disabled = false,
    formId,
    validationAttempt = 0,
    allVisible = false,
}: Readonly<{
    steps: readonly Step[];
    actions: ReactNode;
    navigationActions?: ReactNode;
    disabled?: boolean;
    formId?: string;
    validationAttempt?: number;
    allVisible?: boolean;
}>) {
    const [step, setStep] = useState(0);
    const root = useRef<HTMLDivElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const invalidControl = useRef<HTMLElement | null>(null);
    useEffect(() => {
        if (invalidControl.current) {
            invalidControl.current.focus();
            invalidControl.current = null;
        } else heading.current?.focus();
    }, [step]);
    useEffect(() => {
        if (!validationAttempt || disabled) return;
        const control = root.current?.querySelector<HTMLElement>(
            '[aria-invalid="true"],.is-invalid',
        );
        const page = control?.closest<HTMLElement>('[data-form-step]');
        if (!control || !page) return;
        invalidControl.current = control;
        const hidden = page.hidden;
        setStep(Number(page.dataset.formStep));
        if (hidden) return;
        queueMicrotask(() => {
            if (invalidControl.current === control) {
                control.focus();
                invalidControl.current = null;
            }
        });
    }, [validationAttempt, disabled]);
    function next() {
        if (disabled) return;
        const controls = root.current?.querySelectorAll<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >(
            `[data-form-step="${step}"] input, [data-form-step="${step}"] select, [data-form-step="${step}"] textarea`,
        );
        for (const control of controls ?? []) {
            if (control.matches('[aria-invalid="true"],.is-invalid')) {
                control.focus();
                return;
            }
            if (!control.checkValidity()) {
                control.focus();
                control.reportValidity();
                return;
            }
        }
        setStep((value) => Math.min(value + 1, steps.length - 1));
    }
    if (allVisible)
        return (
            <div ref={root} role="group" aria-label="Form sections">
                {steps.map((item, index) => (
                    <section key={item.title} className="mb-4">
                        {!item.hideHeading && (
                            <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                                <h3
                                    ref={index === 0 ? heading : undefined}
                                    tabIndex={-1}
                                    className="h5 mb-0"
                                >
                                    {item.title}
                                </h3>
                                {item.headerActions}
                            </div>
                        )}
                        {item.content}
                    </section>
                ))}
                <div className="border-top pt-3 mt-4">
                    <DialogFooter {...(formId === undefined ? {} : { formId })} disabled={disabled}>
                        {actions}
                        {navigationActions}
                    </DialogFooter>
                </div>
            </div>
        );
    return (
        <div
            ref={root}
            role="group"
            aria-label="Form steps"
            onKeyDownCapture={(event) => {
                if (
                    event.key === 'Enter' &&
                    event.target instanceof HTMLInputElement &&
                    step < steps.length - 1
                ) {
                    event.preventDefault();
                    next();
                }
            }}
            onInvalidCapture={(event) => {
                if (!(event.target instanceof HTMLElement)) return;
                const page = event.target.closest<HTMLElement>('[data-form-step]');
                if (!page || invalidControl.current) return;
                const control = event.target;
                invalidControl.current = control;
                const hidden = page.hidden;
                setStep(Number(page.dataset.formStep));
                if (hidden) return;
                // Native validation may encounter mounted controls in hidden steps.
                queueMicrotask(() => {
                    if (invalidControl.current === control) {
                        control.focus();
                        invalidControl.current = null;
                    }
                });
            }}
            onSubmitCapture={(event) => {
                if (step < steps.length - 1) {
                    event.preventDefault();
                    event.stopPropagation();
                    next();
                }
            }}
        >
            <h3 ref={heading} tabIndex={-1} className="h6">
                Step {step + 1} of {steps.length}: {steps[step]?.title}
            </h3>
            {steps.map((item, index) => (
                <div key={item.title} data-form-step={index} hidden={index !== step}>
                    {item.content}
                </div>
            ))}
            <DialogFooter
                {...(formId === undefined ? {} : { formId })}
                disabled={disabled}
                portal={formId !== undefined}
            >
                {step > 0 && (
                    <button
                        key="back"
                        type="button"
                        className="btn btn-outline-secondary"
                        disabled={disabled}
                        onClick={() => setStep((value) => value - 1)}
                    >
                        Back
                    </button>
                )}
                {step < steps.length - 1 ? (
                    <button
                        key="next"
                        type="button"
                        className="btn btn-primary"
                        disabled={disabled}
                        onClick={(event) => {
                            event.preventDefault();
                            next();
                        }}
                    >
                        Next
                    </button>
                ) : (
                    <Fragment key="final-actions">{actions}</Fragment>
                )}
                {navigationActions}
            </DialogFooter>
        </div>
    );
}
