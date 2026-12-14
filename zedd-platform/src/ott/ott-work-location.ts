export interface OttWorkLocation {
  workLocationId: number
  workPlaceId: number
}

const ID_KEY = /id$/i
const NAME_KEY = /^(name|label|displayName|displayText|description|title|text)$/i

const nonEmpty = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined

/**
 * The name of an object whose id-like property `idKey` holds the id: for `id` any name-like
 * property, for e.g. `workPlaceId` the matching `workPlaceName`, or any name-like property if the
 * object has no other id.
 */
function nameFor(object: Record<string, unknown>, idKey: string): string | undefined {
  const entries = Object.entries(object)
  const generic = () =>
    entries.map(([key, value]) => NAME_KEY.test(key) && nonEmpty(value)).find(Boolean)
  if (idKey.toLowerCase() === 'id') return generic() || undefined
  const prefix = idKey.replace(ID_KEY, '').toLowerCase()
  const specific = entries
    .map(
      ([key, value]) =>
        [prefix + 'name', prefix + 'description'].includes(key.toLowerCase()) && nonEmpty(value),
    )
    .find(Boolean)
  if (specific) return specific
  const otherIds = entries.filter(([key]) => key !== idKey && ID_KEY.test(key))
  return otherIds.length === 0 ? generic() || undefined : undefined
}

/**
 * Finds the name of the work location or place of work with the given id in the response of OTT's
 * getWorkLocations, e.g. `[{ "id": 1604387, "name": "GERMANY", "workPlaces": [...] }]`. Its
 * structure isn't documented, so this searches the whole response for an object with the id.
 */
export function findOttName(json: unknown, id: number): string | undefined {
  if (Array.isArray(json)) {
    for (const item of json) {
      const name = findOttName(item, id)
      if (name) return name
    }
    return undefined
  }
  if (!json || typeof json !== 'object') return undefined
  const object = json as Record<string, unknown>
  for (const [key, value] of Object.entries(object)) {
    if (ID_KEY.test(key) && (typeof value === 'number' || typeof value === 'string')) {
      if (Number(value) === id) {
        const name = nameFor(object, key)
        if (name) return name
      }
    }
  }
  for (const value of Object.values(object)) {
    if (value && typeof value === 'object') {
      const name = findOttName(value, id)
      if (name) return name
    }
  }
  return undefined
}
