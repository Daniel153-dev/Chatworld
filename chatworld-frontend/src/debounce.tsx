// src/utils/debounce.ts

type CallbackFunction = (...args: any[]) => void;

function debounce<T extends CallbackFunction>(func: T, delay: number): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout | null = null;

    return function(this: any, ...args: Parameters<T>): void {
        const context = this;
        const later = () => {
            timeout = null;
            func.apply(context, args);
        };

        if (timeout) {
            clearTimeout(timeout);
        }
        timeout = setTimeout(later, delay);
    };
}

export default debounce;