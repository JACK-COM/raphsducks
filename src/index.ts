import { Map } from "immutable";
import type { ListenerFn, StoreUpdaterFn, Unsubscriber } from "./types";

class ApplicationStore<T> {
  /** Immutable instance state data that gets updated. */
  private state: Map<keyof T, unknown>;

  /** Subscribers/Listeners that are called when the state changes */
  private _subscribers: Set<ListenerFn<T>> = new Set();

  /** A shallow copy of the initial state, for `reset` */
  private readonly ref: T;

  /** Number of state Subscribers/Listeners */
  get subscribers() {
    return this._subscribers.size;
  }

  constructor(initialState: T) {
    if (initialState == null || Object.keys(initialState).length < 1) {
      throw new Error("'state' needs to be an object with at least one key");
    }
    this.ref = { ...initialState };
    this.state = Map(this.ref as Record<keyof T, unknown>);

    // Turn every key in the `state` representation into a method on the instance.
    // `Store<T>` carries each updater's per-key type for consumers.
    for (const key of Object.keys(initialState) as (keyof T)[]) {
      // An updater named like a method or field (e.g. "reset") would replace it.
      if (key in this) {
        throw new Error(`"${String(key)}" is reserved and can't be a state key`);
      }
      const updater = (value: T[keyof T] | null = null): void =>
        this.updateState({ [key]: value } as Partial<T>, [key]);
      (this as any)[key] = updater;
    }
  }

  /**
   * Get the current state (or only `keys`, if supplied) as a JSON string.
   * Pair with `hydrate` to restore it.
   * @param keys Optional list of state keys to include
   * @param replacer Optional `JSON.stringify` replacer, e.g. to convert Sets or Maps
   */
  serialize(
    keys?: (keyof T)[],
    replacer?: (this: any, key: string, value: any) => any
  ): string {
    const state = keys ? this.state.filter((_, k) => keys.includes(k)) : this.state;
    return JSON.stringify(state.toJSON(), replacer);
  }

  /**
   * Restore state from `serialize` output (or a plain object). Keys this state
   * does not have are ignored; the rest update together, like `multiple`.
   * Saved data that can't be read (invalid JSON, or not an object) leaves
   * state untouched instead of throwing.
   * @param saved A JSON string, or an object of state values
   * @param reviver Optional `JSON.parse` reviver, used when `saved` is a string
   * @returns `true` if `saved` was read, `false` if it was ignored
   */
  hydrate(
    saved: string | Partial<T>,
    reviver?: (this: any, key: string, value: any) => any
  ): boolean {
    let changes: Partial<T>;
    let known: (keyof T)[];
    try {
      const parsed: unknown =
        typeof saved === "string" ? JSON.parse(saved, reviver) : saved;
      if (!isObjectLiteral(parsed)) return false;

      // Only known keys are read from `parsed`. That keeps `__proto__` out because
      // the constructor rejects it (and every other inherited name) as a state key.
      known = Object.keys(parsed).filter((k) => this.state.has(k as keyof T)) as (keyof T)[];
      const source = parsed as Record<keyof T, unknown>;
      changes = Object.fromEntries(known.map((k) => [k, source[k]])) as Partial<T>;

      // Valid JSON can still nest too deeply for `getState` to copy; finding out
      // after the update would leave the store unreadable.
      Map(changes).toJS();
    } catch {
      return false;
    }

    // Outside the try: a listener's own error still reaches the caller.
    this.updateState(changes, known);
    return true;
  }

  /** Get [a copy of] the current application state */
  getState(): T {
    return this.state.toJS() as T;
  }

  /** Update the instance with changes, then notify subscribers with a copy */
  private updateState(updates: Partial<T>, keysToUpdate: (keyof T)[]): void {
    const newState = keysToUpdate.reduce(
      (state, key) => state.set(key, updates[key]),
      this.state
    );

    if (!this.state.equals(newState)) {
      this.state = newState;
      this.notifySubscribers(keysToUpdate);
    }
  }

  /**
   * Subscribe to the state instance. Returns an `unsubscribe` function
   * @param listener Listener function
   * @returns Unsubscribe function
   */
  subscribe(listener: ListenerFn<T>): Unsubscriber {
    this._subscribers.add(listener);
    return () => {
      this._subscribers.delete(listener);
    };
  }

  /**
   * Subscribe to changes applied to a subset of state properties. Optionally takes
   * a value-checker in case you want to subscribe to particular values.
   * @param listener Listener function
   * @param keys List of state keys to "watch" for updates
   * @param valueCheck Optional function to assert the value of `key` when it updates.
   * @returns Unsubscribe function
   */
  subscribeToKeys<K extends keyof T>(
    listener: ListenerFn<Partial<Pick<T, K>>>,
    keys: K[],
    valueCheck: (key: K, value: T[K]) => boolean = () => true
  ): Unsubscriber {
    return this.subscribe((newState, updatedKeys) => {
      // Only notify this listener for changes to specified keys
      const listenerUpdates: Partial<Pick<T, K>> = {};
      for (const key of keys) {
        if (updatedKeys.includes(key) && valueCheck(key, newState[key]))
          listenerUpdates[key] = newState[key];
      }

      const changed = Object.keys(listenerUpdates) as K[];
      if (changed.length > 0) listener(listenerUpdates, changed);
    });
  }

  /**
   * Subscribe to the next state update, then unsubscribe.
   * @param listener Listener function
   * @returns Unsubscribe function
   */
  subscribeOnce(listener: ListenerFn<T>): Unsubscriber;
  /**
   * Subscribe until `key` is updated (and, if supplied, its new value passes
   * `valueCheck`), then unsubscribe.
   * @param listener Listener function
   * @param key Key to check for updates
   * @param valueCheck Optional function to assert the value of `key` when it updates.
   * @returns Unsubscribe function
   */
  subscribeOnce<K extends keyof T>(
    listener: ListenerFn<Pick<T, K>>,
    key: K,
    valueCheck?: (value: T[K]) => boolean
  ): Unsubscriber;
  subscribeOnce<K extends keyof T>(
    listener: ListenerFn<Pick<T, K>>,
    key?: K,
    valueCheck: (value: T[K]) => boolean = () => true
  ): Unsubscriber {
    const unsubscribe = this.subscribe((next, updated) => {
      // Stop if key wasn't updated or doesn't have required value
      if (key !== undefined && (!updated.includes(key) || !valueCheck(next[key])))
        return;

      listener(next, updated as K[]);
      unsubscribe();
    });

    return unsubscribe;
  }

  /**
   * Reset the instance to its initialized state while preserving subscribers.
   * Pass `true` to also remove all state subscribers (without notifying them).
   * @param clearSubscribers When true, `reset` removes all existing subscribers.
   */
  reset(clearSubscribers?: boolean): void {
    if (clearSubscribers) {
      this.state = Map(this.ref as Record<keyof T, unknown>);
      this._subscribers.clear();
    } else this.multiple(this.ref);
  }

  /** Dispatch updates to listeners */
  private notifySubscribers(updatedKeys: (keyof T)[]): void {
    const currentState = this.getState();
    // Copy first: a listener may unsubscribe (e.g. `subscribeOnce`) mid-loop.
    for (const listener of [...this._subscribers]) {
      listener(currentState, updatedKeys);
    }
  }

  /**
   * Update multiple keys in state before notifying subscribers.
   * @param changes A key-value object that represents a subset of your state.
   */
  multiple(changes: Partial<T>): void {
    if (!isObjectLiteral(changes)) {
      throw new Error("State updates need to be a key-value object literal");
    }

    const changeKeys = Object.keys(changes) as (keyof T)[];
    for (const key of changeKeys) {
      if (!this.state.has(key)) {
        throw new Error(`There is no "${String(key)}" in this state instance.`);
      }
    }

    this.updateState(changes, changeKeys);
  }
}

function isObjectLiteral(value: unknown): value is object {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * A state instance: the methods above, plus one updater per key of your
 * initial state (e.g. `store.todos([...])` updates `state.todos`).
 */
// The mapped type copies only the class's public members: intersecting the
// class itself would carry its private fields and make Store nominal.
export type Store<S> = { [M in keyof ApplicationStore<S>]: ApplicationStore<S>[M] } & {
  [k in keyof S]: StoreUpdaterFn<S[k]>;
};

// Re-export the full public type surface from the package root so consumers can
// import every type from "@jackcom/raphsducks" directly. The "./lib/types"
// subpath stays available (see package.json "exports") for back-compat.
export type {
  ApplicationState,
  StoreUpdaterFn,
  ListenerFn,
  Unsubscriber
} from "./types";

/** Create a state instance from an object literal of initial values. */
export default function createState<T extends {}>(initialState: T): Store<T> {
  return new ApplicationStore(initialState) as unknown as Store<T>;
}
