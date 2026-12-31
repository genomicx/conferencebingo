// Storage can be unavailable in embedded browsers and private sessions.
const temporary = new Map<string, string>()

export function read(key: string) {
  if (temporary.has(key)) return temporary.get(key)
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
    temporary.delete(key)
    return true
  } catch {
    temporary.set(key, value)
    return false
  }
}
