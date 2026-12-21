/**
 * Generic layout types. Used by workspace and administration layout components.
 */

/** Breadcrumb item (label + path). Used by Breadcrumbs component and breadcrumb utils. */
export interface BreadcrumbItem {
    label: string;
    path: string;
    onClick?: () => void;
}
