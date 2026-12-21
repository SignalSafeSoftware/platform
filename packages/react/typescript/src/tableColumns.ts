import { FILTER_OPERATOR } from '@signalsafe/data-table/configuration';
import type { Scalar, TableColumn } from '@signalsafe/data-table/configuration';

export function textColumn<Row>(
    id: string,
    label: string,
    value: (row: Row) => string | null,
): TableColumn<Row> {
    return {
        id,
        label,
        kind: 'text',
        value,
        sortable: true,
        operators: [
            FILTER_OPERATOR.contains,
            FILTER_OPERATOR.equals,
            FILTER_OPERATOR.notEqual,
            FILTER_OPERATOR.empty,
            FILTER_OPERATOR.notEmpty,
        ],
    };
}
export function numberColumn<Row>(
    id: string,
    label: string,
    value: (row: Row) => number | null,
): TableColumn<Row> {
    return {
        id,
        label,
        kind: 'number',
        autoSize: true,
        integer: true,
        value,
        sortable: true,
        operators: [
            FILTER_OPERATOR.equals,
            FILTER_OPERATOR.notEqual,
            FILTER_OPERATOR.lessThan,
            FILTER_OPERATOR.greaterThan,
        ],
    };
}
export function booleanColumn<Row>(
    id: string,
    label: string,
    value: (row: Row) => boolean,
): TableColumn<Row> {
    return {
        id,
        label,
        kind: 'boolean',
        autoSize: true,
        value,
        format: (entry: Scalar) => (entry ? 'Yes' : 'No'),
        sortable: true,
        operators: [FILTER_OPERATOR.equals, FILTER_OPERATOR.notEqual],
    };
}
