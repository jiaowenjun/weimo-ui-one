// Vite provides a trailing slash for both the local root and the public mount.
export function sitePath(path: `/${string}`) {
  return import.meta.env.BASE_URL + path.slice(1)
}
