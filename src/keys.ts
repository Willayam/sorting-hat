/**
 * Page-wide keyboard shortcuts. Every key listener on window or document goes
 * through bindKeys, and lint rejects the rest.
 *
 * A binding never fires while focus is in a text field or while a dialog is
 * open, so a shortcut letter is typed, not obeyed. A key that a binding takes
 * has its default prevented, so a shortcut that moves focus into a field
 * cannot also type its own letter there.
 *
 * Bindings are named like "s", "Shift+s", "Mod+Shift+z", "Alt+ArrowUp",
 * "Space" or "?". Mod is Cmd or Ctrl. A letter is lower case and carries
 * Shift explicitly. A symbol is written as typed, so Shift+/ is "?".
 *
 * Shift does not change a named key, so "Escape" also takes Shift+Escape
 * unless the map binds "Shift+Escape" too. Mod and Alt must be named, so a
 * shortcut never takes a browser's Cmd, Ctrl or Alt combination by accident,
 * unless the binding is listed in anyModifiers.
 *
 * A binding can name the physical key by its KeyboardEvent.code, such as
 * "Shift+Digit1", so it holds on every keyboard layout. List the code in
 * byCode. Shift is optional on a code as on a named key.
 */

/** Return false to leave the key to the browser, whether or not it acted. */
export type KeyAction = (event: KeyboardEvent) => void | false;
export type KeyMap = Record<string, KeyAction>;

export type KeyOptions = {
  /** Listen on document to run after capturing listeners on window. */
  on?: Window | Document;
  type?: "keydown" | "keyup";
  capture?: boolean;
  /** Keys that still fire from a text field, such as Escape closing a panel. */
  inFields?: readonly string[];
  /** Keep a key this layer took from listeners after it. */
  stop?: boolean;
  /**
   * Keys that match whatever Cmd, Ctrl or Alt is held. A keyup always matches this way, and from
   * any field or dialog too, since releasing a key ends what pressing it began.
   */
  anyModifiers?: readonly string[];
  /** Codes, such as "Digit1", that bindings name by the physical key, whatever the layout types. */
  byCode?: readonly string[];
  /** With Cmd, Ctrl or Alt held, run the binding and let the browser's own shortcut run too. */
  shareModified?: boolean;
  /** Match a letter as typed, so Caps Lock "S" misses "s" and Caps Lock with Shift hits it. */
  exactKey?: boolean;
};

function keyOf(event: KeyboardEvent) {
  const key = event.key === " " ? "Space" : event.key;
  return key.length === 1 ? key.toLowerCase() : key;
}

/** The binding names that take this event, most specific first. */
function namesFor(
  event: KeyboardEvent,
  anyModifiers: readonly string[],
  byCode: readonly string[],
  exactKey: boolean,
) {
  const key = keyOf(event);
  const letter = key.length === 1 && key !== key.toUpperCase();
  const shifted = (name: string) =>
    event.shiftKey ? [`Shift+${name}`, name] : [name];
  const keys =
    exactKey && event.key.length === 1
      ? [event.key === " " ? "Space" : event.key]
      : letter
        ? [event.shiftKey ? `Shift+${key}` : key]
        : key.length > 1
          ? shifted(key)
          : [key];
  const bare = byCode.includes(event.code)
    ? shifted(event.code)
    : byCode.includes(key)
      ? []
      : keys;
  const mods = [
    (event.metaKey || event.ctrlKey) && "Mod",
    event.altKey && "Alt",
  ]
    .filter(Boolean)
    .join("+");
  if (!mods) return bare;
  return [
    ...bare.map((name) => `${mods}+${name}`),
    ...bare.filter((name) => anyModifiers.includes(name)),
  ];
}

function checkNames(map: KeyMap) {
  for (const name of Object.keys(map)) {
    const key = name.slice(name.lastIndexOf("+", name.length - 2) + 1);
    if (key === " ") throw new Error(`bindKeys: write "Space", not " "`);
    if (key.length === 1 && key !== key.toLowerCase())
      throw new Error(
        `bindKeys: write "Shift+${key.toLowerCase()}", not "${name}"`,
      );
  }
  return map;
}

function inField(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select") !== null)
  );
}

/**
 * Binds keys on window, or on document. Pass a function to choose the keys per event, for a
 * page whose shortcuts change with what is open. Returns the unbind function.
 */
export function bindKeys(
  keys: KeyMap | ((event: KeyboardEvent) => KeyMap | undefined),
  {
    on = window,
    type = "keydown",
    capture = false,
    inFields = [],
    stop = false,
    anyModifiers = [],
    byCode = [],
    shareModified = false,
    exactKey = false,
  }: KeyOptions = {},
): () => void {
  const pick =
    typeof keys === "function"
      ? (event: KeyboardEvent) => checkNames(keys(event) ?? {})
      : () => keys;
  if (typeof keys !== "function") checkNames(keys);
  const release = type === "keyup";
  const listener = (event: Event) => {
    if (!(event instanceof KeyboardEvent) || event.defaultPrevented) return;
    if (!release && document.querySelector("dialog[open]")) return;
    const map = pick(event);
    const names = release
      ? [keyOf(event)]
      : namesFor(event, anyModifiers, byCode, exactKey);
    const name = names.find((candidate) => Object.hasOwn(map, candidate));
    if (
      !name ||
      (!release && inField(event.target) && !inFields.includes(name))
    )
      return;
    if (
      map[name](event) === false ||
      (shareModified && (event.metaKey || event.ctrlKey || event.altKey))
    )
      return;
    event.preventDefault();
    if (stop) event.stopImmediatePropagation();
  };
  on.addEventListener(type, listener, capture);
  return () => on.removeEventListener(type, listener, capture);
}
