const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** True for a UUID such as the ids the API uses. Used to ignore junk typed into a link. */
export const isUuid = (value: string): boolean => UUID.test(value);
