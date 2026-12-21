import {
    useId,
    useEffect,
    useRef,
    type ChangeEventHandler,
    type FocusEventHandler,
    type HTMLInputTypeAttribute,
} from 'react';

export type AccountField = Readonly<{
    name: string;
    label: string;
    value: string;
    type?: HTMLInputTypeAttribute;
    autoComplete?: string;
    maxLength: number;
    required?: boolean;
    error?: string;
    onChange: ChangeEventHandler<HTMLInputElement>;
    onBlur?: FocusEventHandler<HTMLInputElement>;
}>;

/** Shared account presentation; each realm retains its validation and save authority. */
export function AccountFormFields({
    fields,
    validationAttempt = 0,
    validating = false,
}: Readonly<{
    fields: readonly AccountField[];
    validationAttempt?: number;
    validating?: boolean;
}>) {
    const id = useId();
    const inputs = useRef(new Map<string, HTMLInputElement>());
    const handledAttempt = useRef(0);
    useEffect(() => {
        if (validating || validationAttempt <= handledAttempt.current) return;
        handledAttempt.current = validationAttempt;
        const invalid = fields.find((field) => field.error);
        if (invalid) inputs.current.get(invalid.name)?.focus();
    }, [fields, validationAttempt, validating]);
    return (
        <>
            {fields.map((field) => (
                <div className="mb-3" key={field.name}>
                    <label className="form-label" htmlFor={`${id}-${field.name}`}>
                        {field.label}
                    </label>
                    <input
                        ref={(element) => {
                            if (element) inputs.current.set(field.name, element);
                            else inputs.current.delete(field.name);
                        }}
                        id={`${id}-${field.name}`}
                        name={field.name}
                        className={`form-control${field.error ? ' is-invalid' : ''}`}
                        type={field.type ?? 'text'}
                        autoComplete={field.autoComplete}
                        required={field.required}
                        maxLength={field.maxLength}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        aria-invalid={field.error ? true : undefined}
                        aria-describedby={field.error ? `${id}-${field.name}-error` : undefined}
                    />
                    {field.error && (
                        <div className="invalid-feedback" id={`${id}-${field.name}-error`}>
                            {field.error}
                        </div>
                    )}
                </div>
            ))}
        </>
    );
}
