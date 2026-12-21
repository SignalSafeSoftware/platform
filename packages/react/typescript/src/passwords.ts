/** Host-owned password drafts; policy, confirmation and persistence stay in the host. */
export interface PasswordFormValues {
    current_password: string;
    new_password: string;
    confirm_password: string;
}
