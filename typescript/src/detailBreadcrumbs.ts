import {
    useLayoutEffect,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
} from 'react';
import type { BreadcrumbItem } from './LayoutTypes.js';
interface DetailCrumb {
    label: string;
    collection: string;
    onBack: () => void;
    level: number;
    path: string;
}
interface Registry {
    path: string;
    register: (id: string, crumb: DetailCrumb | undefined) => void;
}
export const DetailBreadcrumbContext = createContext<Registry | undefined>(undefined);
export function useDetailBreadcrumb(
    label: string | undefined,
    collection: string,
    onBack: () => void,
    level = 1,
): boolean {
    const registry = useContext(DetailBreadcrumbContext);
    const id = useId();
    const back = useRef(onBack);
    useLayoutEffect(() => {
        back.current = onBack;
    });
    useEffect(() => {
        if (!registry || !label) return;
        registry.register(id, {
            label,
            collection,
            level,
            path: registry.path,
            onBack: () => back.current(),
        });
        return () => registry.register(id, undefined);
    }, [registry, id, label, collection, level]);
    return registry !== undefined && Boolean(label);
}
export function useDetailBreadcrumbs(base: BreadcrumbItem[], path: string) {
    const [entries, setEntries] = useState<ReadonlyMap<string, DetailCrumb>>(() => new Map());
    const register = useCallback((id: string, crumb: DetailCrumb | undefined) => {
        setEntries((previous) => {
            const next = new Map(previous);
            if (crumb) next.set(id, crumb);
            else next.delete(id);
            return next;
        });
    }, []);
    const registry = useMemo(() => ({ path, register }), [path, register]);
    const details = [...entries.values()]
        .filter((entry) => entry.path === path)
        .sort((a, b) => a.level - b.level);
    const first = details[0];
    const root = base[0];
    const items: BreadcrumbItem[] =
        first && root
            ? [
                  root,
                  { label: first.collection, path, onClick: first.onBack },
                  ...details.map((entry, index) => {
                      const next = details[index + 1];
                      return {
                          label: entry.label,
                          path,
                          ...(next ? { onClick: next.onBack } : {}),
                      };
                  }),
              ]
            : base;
    return { registry, items };
}
