export declare const DEFAULT_ENDPOINT: string;
/** Start redirecting Custom Search JSON API requests. Returns the endpoint in use. */
export declare function install(options?: { token?: string; endpoint?: string }): { endpoint: string };
/** Where a URL would be sent, or null if it isn't a Custom Search request. */
export declare function rewrite(url: string | URL): string | null;
